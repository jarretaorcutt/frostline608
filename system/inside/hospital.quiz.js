/* Inside the hospital: one thing to try and one question at every stop, in the card on the left, in the style of the lessons.
   The words are in hospital.world.js (asks). The card belongs to core.js, which writes it anew at every change, so this puts its part back each time. */
(function(){
'use strict';
const In=window.Inside,H=In&&In.hosp;if(!H)return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),small=matchMedia('(max-width:56.1875em)'),FS=()=>window.FrostSound;
/** What this visitor has done, by stop. A walk they left halfway comes back from their record (record.js). */
const DONE={},of=id=>DONE[id]||(DONE[id]=from(id)),gotIt=d=>String(d?.place?.right||'').split('.').filter(Boolean);
function from(id){const d=window.Record?.open('walk','hospital')?.data,i=d?.items.find(x=>x.id==='walk/hospital/'+id);return{no:new Set(i&&!i.ok?[i.pick]:[]),yes:!!i&&gotIt(d).includes(id),did:false,open:null}}
const CSS=`.hq{margin-top:12px}.hq button{font:inherit;cursor:pointer}.in-card .hq .in-do{margin-top:0;padding:9px 12px;line-height:1.3}.hq-ask{margin-top:10px;border-top:1px solid #274457}
.hq-open{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:44px;padding:4px 0;border:0;background:none;color:#bfe9f5;font-weight:700;text-align:left}.hq-open:hover{color:#fff}.hq-open i{font-style:normal;color:#ffc759;font-size:1.25rem;line-height:1}
.in-card .hq-q{margin:0 0 10px;color:#fff;font-weight:650;line-height:1.38}.hq-a{display:grid;gap:7px}.hq-a button{text-align:left;padding:9px 13px;min-height:44px;border-radius:10px;border:1px solid #3a586a;background:#122a3b;color:#edf6fb;font-weight:600;line-height:1.32}
.hq-a button:hover:not([aria-disabled=true]){background:#1a3b50;border-color:#55eafa}.hq-a .wrong{border-color:#ff8f78;color:#ffc9bd;background:#331b1c}.hq-a .right{border-color:#68edb0;background:#123b2c}.hq-a [aria-disabled=true]{cursor:default}
.hq-say:not(:empty){margin-top:10px;padding:10px 13px;border-radius:10px;border:1px solid #2c7a68;background:#0f3a35;color:#d8f3ea;line-height:1.45}.hq-say.no{border-color:#7c4640;background:#2b1a1c;color:#ffd6cc}.hq-say b{color:#8ff5c8}.hq-say.no b{color:#ffb9a8}
.hq-next{margin-top:10px;width:100%;min-height:46px;padding:8px 14px;border:0;border-radius:10px;background:#ffc759;color:#1b1405;font-weight:750}.hq-next:hover{background:#ffd57f}.hq button:focus-visible{outline:3px solid #ffb648;outline-offset:2px}
/* Once you have it, only the right answer stays, so the reason and the way on are in sight. */
.hq-a.done :not(.right){display:none}@media (min-width:1181px){.in-card.hq-tall{width:min(372px,calc(100% - 232px))}}
@media (max-width:899px){.in-card.hq-tall{max-height:58%}}@media (max-width:899px) and (max-height:520px){.in-card.hq-tall{max-height:none;width:min(360px,56%)}}`;
let card=null,watch=null,was='',top=0,held='',flat=null;   // flat: the place as text, for a browser with no 3D
const place=()=>flat&&In.now&&In.now.flat?flat:In.now&&In.now.walk?In.now.walk.place:null;

/** The stop a card belongs to: its own, or the one that asks you to try this thing. */
const home=(c,asks)=>c.stop||Object.keys(asks).find(k=>asks[k].do===c.thing)||'';
function part(id,onThing){
 const p=place(),a=p.words.asks[id],me=of(id),list=p.stops.filter(s=>p.words.asks[s.id]),n=list.findIndex(s=>s.id===id),i=p.stops.findIndex(s=>s.id===id),next=p.stops[i+1],t=a&&a.do&&p.thing[a.do],verb=t?(typeof t.verb==='function'?t.verb():t.verb):'';
 const go=(s,w)=>s&&!p.flat?`<button type="button" class="hq-next" data-visit="${esc(s.id)}">${w}: ${esc(s.name)}</button>`:'';if(!a)return onThing?'':go(next,'Next');
 const open=me.open??(me.yes?false:onThing?!small.matches:me.did||!a.do),all=list.length,got=list.filter(s=>of(s.id).yes),first=got.filter(s=>!of(s.id).no.size).length;
 return(!onThing&&t?`<button type="button" class="in-do" data-use="${esc(a.do)}">${me.did?'':'Try this: '}${esc(verb)}</button>`:'')+
  `<div class="hq-ask"><button type="button" class="hq-open" aria-expanded="${open}" aria-controls="hq-${id}"><span>${me.yes?'You got this one':`Question ${n+1} of ${all}`}</span><i aria-hidden="true">${open?'\u2212':'+'}</i></button><div class="hq-body" id="hq-${id}"${open?'':' hidden'}><p class="hq-q" id="hq-q-${id}">${esc(a.q)}</p><div class="hq-a${me.yes?' done':''}" role="group" aria-labelledby="hq-q-${id}">${a.a.map((x,j)=>`<button type="button" data-a="${j}"${mark(me,a,j)}>${esc(x)}</button>`).join('')}</div><div class="hq-say" role="status"></div></div></div>`+
  (me.yes||a.go&&!onThing?(me.yes&&got.length===all?`<p class="hq-say" style="margin-top:10px"><b>That was all ${all}.</b> You got ${first} right the first time.</p>`:go(a.go?p.stop[a.go]:next,a.go?'Go in':'Next')):'')}
const mark=(me,a,j)=>me.yes&&j===a.c?' class="right" aria-disabled="true"':me.no.has(j)?' class="wrong" aria-disabled="true"':me.yes?' aria-disabled="true"':'';
function speak(el,me,a,j){
 const ok=j===a.c;el.className='hq-say'+(ok?'':' no');el.innerHTML=ok?`<b>${me.no.size?'That is it.':'Right.'}</b> ${esc(a.why[j])}`:`<b>Not that one.</b> ${esc(a.why[j]||'Look again.')}`}

/** Core has just written the card: add our part. */
function add(){
 const N=In.now;if(!card)return;if(!N||N.kind!=='hospital')return void card.classList.remove('hq-tall');if(!N.walk||card.hidden||!N.card||card.querySelector('.hq'))return;
 const asks=N.walk.place.words.asks,id=home(N.card,asks);card.classList.remove('hq-tall');if(!id)return;const onThing=!!N.card.thing,me=of(id),key=id+(onThing?' thing':'');if(onThing)me.did=true;
 const html=part(id,onThing);if(!html)return;const d=document.createElement('div');d.className='hq';d.dataset.of=id;d.innerHTML=html;card.append(d);tall();
 if(me.last!==undefined&&asks[id]&&(me.yes||me.no.size)){const s=d.querySelector('.hq-body .hq-say');if(s&&(key===was||me.yes))speak(s,me,asks[id],me.last)}
 if(key===was)card.scrollTop=top;else top=0;was=key;if(held&&document.activeElement===document.body)card.querySelector(held)?.focus({preventScroll:true})}
/** What in the card has the keys, so it can have them back when the card is written again. */
const hold=e=>{const b=card&&card.contains(e.target)&&e.target.closest('button');held=!b?'':b.dataset.a!==undefined?`[data-a="${b.dataset.a}"]`:b.dataset.use?`[data-use="${b.dataset.use}"]`:b.dataset.visit?`[data-visit="${b.dataset.visit}"]`:b.classList.contains('hq-open')?'.hq-open':''};
const tall=()=>card&&card.classList.toggle('hq-tall',!!card.querySelector('.hq-open[aria-expanded=true]'));
/** Bring the end of the card into sight, without moving the page. */
const show=e=>{if(!card||!card.contains(e))return;const a=e.offsetTop+e.offsetHeight+12-card.clientHeight;if(a>card.scrollTop)card.scrollTop=a};

function press(e){
 const b=e.target.closest('.hq button'),N=In.now,p=place();if(!b||!p)return;const box=b.closest('.hq'),id=box.dataset.of,me=of(id),a=p.words.asks[id];
 if(b.dataset.use||b.dataset.visit){N.walk.focus();return}   // core does the walking. The keys should walk again too.
 if(b.classList.contains('hq-open')){me.open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',me.open);b.querySelector('i').textContent=me.open?'\u2212':'+';box.querySelector('.hq-body').hidden=!me.open;tall();if(me.open)show(box);return}
 if(b.dataset.a===undefined||b.getAttribute('aria-disabled')==='true')return;const j=+b.dataset.a,ok=j===a.c;me.last=j;me.open=true;if(ok)me.yes=true;else me.no.add(j);
 // The walk is finished when every stop has its right answer, not when the last one was tried.
 const R=window.Record,all=p.stops.filter(s=>p.words.asks[s.id]).map(s=>s.id),log=R&&(R.open('walk','hospital')||R.begin({kind:'walk',ref:'hospital',title:'The hospital walk',of:all.length}));let over=false;
 if(log){log.answer({id:'walk/hospital/'+id,skill:a.skill,ok,tries:me.no.size+(ok?1:0),pick:j});const got=new Set(gotIt(log.data));if(ok)got.add(id);log.place({right:[...got].join('.')});over=all.every(s=>got.has(s));if(over)log.end()}
 box.querySelectorAll('[data-a]').forEach(q=>{const k=+q.dataset.a;q.className=me.yes&&k===a.c?'right':me.no.has(k)?'wrong':'';if(me.yes||me.no.has(k))q.setAttribute('aria-disabled','true')});
 const say=box.querySelector('.hq-body .hq-say');speak(say,me,a,j);if(ok){box.querySelector('.hq-a').classList.add('done');FS()?.good?.();const t=document.createElement('div');t.innerHTML=part(id,!!(N.card&&N.card.thing));const more=t.querySelector('.hq-ask')?.nextElementSibling,old=box.querySelector('.hq-ask').nextElementSibling;old?.remove();if(more)box.append(more);if(over)R.after?.(box,{kind:'walk',ref:'hospital'})}else FS()?.tick?.();show(box)}

const dress=()=>{if(document.getElementById('hq-css'))return;const s=document.createElement('style');s.id='hq-css';s.textContent=CSS;document.head.append(s)};
/** The walk in words, for a browser with no 3D: the same questions, each under its stop. */
H.quizText=w=>{const t=document.querySelector('.inside.flat .in-text');if(!t||t.querySelector('.hq'))return;dress();flat={flat:true,words:w.words,stops:w.stops,stop:{},thing:{}};
 for(const h of t.querySelectorAll('h3')){const s=w.stops.find(q=>q.name===h.textContent),a=s&&w.words.asks[s.id];if(!a)continue;const d=document.createElement('div');d.className='hq';d.dataset.of=s.id;d.innerHTML=part(s.id,false);h.nextElementSibling.after(d)}t.addEventListener('click',press)};
/** Called when somebody walks in, and at every room. */
H.quiz=()=>{const c=document.querySelector('.inside .in-card');if(!c||c===card)return void add();card=c;dress();watch?.disconnect();watch=new MutationObserver(add);watch.observe(c,{childList:true});c.addEventListener('click',press);document.addEventListener('focusin',hold);c.addEventListener('scroll',()=>{top=c.scrollTop},{passive:true});add()};
})();
