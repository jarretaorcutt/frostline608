/* The words. Every text the site draws goes through T() on its way to the screen, so a page in another language needs a table and nothing else.

   T('Tap the compressor.')                     the same text on an English page, its translation on another
   T('That is the {part}.',{part:T('Coil')})    a {name} is filled in after the translation, so the words around it can move
   T.key('Add <b>9</b> pounds')                 what the table is looked up by: ['Add <b>{1}</b> pounds']
   T.miss                                       every text that had no entry (a Set of keys)
   T.collect()                                  from now on remember every text drawn: a Map, key to {say, at, n}. ?words in the address starts it before the first one
   T.at='cycle: Find the pump'                  where the page is now. The player sets it, and the collector writes it down for the translator
   T.whole(el), T.whole(el,true)                keeps each refrigerant's name on one line, now, or also in everything drawn in there later. Every page does it once for its main text, and the step player for all it draws

   A page is in another language when <html lang="es"> says so and window.WORDS.es holds the table, {key: translation}. No table: English.

   The key is the English text with three things taken out, and T puts them back:
     Blocks   One paragraph is one entry. <p>, <li>, <h2>, <td> and the like are cut away first, so the table never holds them.
     Numbers  become {1}, {2} in the order they stand, so "14 pounds" and "9 pounds" are one entry. A translation may put them in another order.
              A number that is part of a name stays: R-410A, A2L, 3D, CO2.
     Tags     inside a sentence stay (<b>, <small>, <a>). What a tag carries, such as a link's address, is lifted out and goes back in the same order. */
(function(root){
'use strict';
const doc=root.document,BLOCK=/(<\/?(?:p|div|ul|ol|li|dl|dt|dd|h[1-6]|table|thead|tbody|tr|td|th|section|figure|figcaption|hr|br)\b[^>]*>)/i;
const lang=()=>String(doc&&doc.documentElement&&doc.documentElement.lang||'en').slice(0,2).toLowerCase();
/** The table for the language this page is in. Null on an English page, and when there is no table to use. */
const table=()=>{const l=lang();return l==='en'?null:root.WORDS&&root.WORDS[l]||null};

/** Numbers out of one stretch of plain text. No look-behind here: an older iPhone cannot read a script that has one. */
function numbers(text,nums){
 const find=/\d+(?:,\d{3})*(?:\.\d+)?/g;let out='',at=0,m;
 while((m=find.exec(text))){
  let i=m.index;const end=i+m[0].length,before=text[i-1]||'',further=text[i-2]||'',after=text[end]||'';
  if(/[A-Za-z#_&]/.test(before)||/[A-Za-z]/.test(after)||/[-\u2010-\u2013]/.test(before)&&/[A-Za-z]/.test(further))continue;   // part of a name
  if(/[-\u2212]/.test(before)&&/^[\s(]?$/.test(further))i--;   // below zero
  nums.push(text.slice(i,end));out+=text.slice(at,i)+`{${nums.length}}`;at=end}
 return out+text.slice(at)}
/* A browser breaks R-410A at its hyphen. So a name gets a box that does not wrap. The letters stay as they are, and search, copy, print and the table of translations still know them. */
const NAME=/\b(?:R|HFO|HFC|HCFC|CFC|HC)-\d[\dA-Za-z]*(?:\([A-Z]\))?/,BOX=/<span class="whole"[^>]*>([^<]*)<\/span>/g;
function whole(el,later){
 if(!doc||!el)return el;
 const fix=t=>{if(!NAME.test(t.data)||!t.parentElement||t.parentElement.closest('.whole,svg,script,style,textarea,option'))return;let m;while((m=NAME.exec(t.data))){const a=m.index?t.splitText(m.index):t,b=doc.createElement('span');t=a.splitText(m[0].length);b.className='whole';b.style.whiteSpace='nowrap';a.replaceWith(b);b.append(a)}};
 const walk=n=>{if(n.nodeType===3)return fix(n);if(n.nodeType!==1)return;const w=doc.createTreeWalker(n,4),l=[];while(w.nextNode())if(w.currentNode.data.includes('-'))l.push(w.currentNode);l.forEach(fix)};
 walk(el);if(later&&root.MutationObserver)new root.MutationObserver(l=>{for(const m of l)m.addedNodes.forEach(walk)}).observe(el,{childList:true,subtree:true});return el}

/** Take one paragraph apart: its key, and what has to go back in. */
function lift(text){
 text=text.replace(BOX,'$1');const nums=[],holds={};
 const key=text.replace(/\s+/g,' ').trim().split(/(<[^>]*>)/).map((p,i)=>{if(!(i%2))return numbers(p,nums);const t=/^<([a-z][a-z0-9]*)(\s[^>]*?)?(\/?)>$/i.exec(p);if(!t)return p;(holds[t[1]]||(holds[t[1]]=[])).push(t[2]||'');return`<${t[1]}${t[3]}>`}).join('');
 return{key,nums,holds}}
const back=(say,l)=>{const at={};return say.replace(/\{(\d+)\}/g,(m,n)=>l.nums[n-1]??m).replace(/<([a-z][a-z0-9]*)(\/?)>/gi,(m,t,end)=>{const n=at[t]=(at[t]||0)+1;return`<${t}${(l.holds[t]||[])[n-1]||''}${end}>`})};
/** Something to translate has at least one word in it. A lone unit such as °F is the same everywhere. */
const words=key=>/[A-Za-z\u00c0-\u024f]{2}/.test(key.replace(/<[^>]*>|&#?\w+;|\{\d+\}/g,' '));

let log=null,memo=new Map,held=null;
function one(piece,tab){
 const l=lift(piece);if(!words(l.key))return piece;
 if(log){const e=log.get(l.key);if(e)e.n++;else log.set(l.key,{say:piece.replace(/\s+/g,' ').trim(),at:T.at,n:1})}
 if(!tab)return piece;
 const say=tab[l.key];if(typeof say!=='string'||!say){T.miss.add(l.key);return piece}
 return/^\s*/.exec(piece)[0]+back(say,l)+/\s*$/.exec(piece)[0]}
function T(text,slots){
 if(typeof text!=='string'||!text)return text;
 const tab=table();let out=text;
 if(tab||log){
  if(held!==tab||memo.size>3000){memo=new Map;held=tab}
  out=log?undefined:memo.get(text);if(out===undefined){out=text.split(BLOCK).map((p,i)=>i%2?p:one(p,tab)).join('');memo.set(text,out)}}
 return slots?out.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in slots?slots[k]:m):out}
T.at='';T.miss=new Set;T.whole=whole;if(doc&&doc.addEventListener)doc.addEventListener('DOMContentLoaded',()=>whole(doc.querySelector('main')));
T.key=text=>String(text).split(BLOCK).filter((p,i)=>!(i%2)).map(p=>lift(p).key).filter(words);
T.collect=()=>log||(log=new Map);
if(root.location&&/[?&]words\b/.test(root.location.search))T.collect();
if(typeof module!=='undefined'&&module.exports)module.exports=T;else root.T=T;
})(typeof window!=='undefined'?window:globalThis);
