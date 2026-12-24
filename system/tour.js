/* Design the System: a guided tour for first-time visitors, and a one-line helper beside each design choice.
   It only reads the page: every step finds a real element by its selector and is skipped when that element is missing or hidden. */
(function(){
'use strict';
const F=window.Frostline;if(!F||!document.querySelector('.stage'))return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],SEEN='frostline-tour-seen';
const calm=matchMedia('(prefers-reduced-motion:reduce)'),phone=matchMedia('(max-width:56.1875em)'),sheet=matchMedia('(max-width:37.4375em)');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shown=el=>!!el&&el.isConnected&&!el.closest('[hidden]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
const inside=()=>F.S&&!['all','park'].includes(F.S.at);
const B=k=>window.SystemContent?.B?.[k];
const score=()=>($('.score')?.textContent||'').trim();
function say(t){const p=$('#tour-say');if(!p)return;p.textContent='';setTimeout(()=>{p.textContent=t},60)}

/* ---------- the steps ---------- */
/** The first slider on the Design tab that belongs to the building, not to a power source. */
const slider=()=>$$('#p-design .picks input[type=range]').find(i=>!i.name.startsWith('os.')&&shown(i));
const labelOf=i=>{const t=(i&&$(`label[for="${i.id}"]`)?.textContent||'').trim();return/^[A-Z][a-z]/.test(t)?t[0].toLowerCase()+t.slice(1):t};
const onTab=t=>{if(F.S.tab!==t&&shown($('#tab-'+t)))$('#tab-'+t).click()};
const STEPS=[
 {id:'sites',els:()=>$$('.top .sites').filter(shown),title:'Pick a building',
  body:()=>`Start with the house. Then try the school, the data center, or a place in the industrial park${$('[data-go=mine]')?', like the gold mine':''}. Each one has its own puzzle to solve.`},
 {id:'view',els:()=>[$('#view')].filter(shown),title:'Look around in 3D',
  body:()=>$('.stage.flat')?'Your browser can’t draw 3D here, so you see a picture of the building. Everything else on the page still works.':'This is your building with the roof off. Drag to turn it. Scroll or pinch to zoom. Press a white dot to learn what that part does.'},
 {id:'layers',els:()=>[$('.layers')].filter(shown),title:'One system at a time',
  body:()=>{const n=$$('.layers [data-layer]').filter(b=>b.dataset.layer!=='all').map(b=>b.textContent.trim().toLowerCase());return`Layers show one system and hide the rest: ${n.length>1?n.slice(0,-1).join(', ')+' and '+n.at(-1):'each part'}. Press Everything to see it all again.`}},
 {id:'slide',need:()=>inside()&&shown($('#tab-design')),prep:()=>onTab('design'),els:()=>{const i=slider();return i?[i.closest('.slide')||i]:[]},title:'Every choice is yours',try:true,
  body:()=>`The buttons, switches and sliders on the Design tab are the choices an engineer makes. Try one now: move the ${esc(labelOf(slider())||'highlighted')} slider and watch the numbers change.`},
 {id:'place',need:()=>inside()&&F.S.at==='data',prep:()=>onTab('design'),els:()=>[$('#p-design .place')].filter(shown),title:'Pick a place',
  body:()=>'Search for a city, or press a quick pick. The weather, the thinner air up high, the sun and the local power grid all come from the place you choose.'},
 {id:'power',need:()=>inside()&&F.S.at==='data',prep:()=>onTab('design'),els:()=>[$('#pw-h'),$('#p-design .power .src')].filter(shown),title:'Where the power comes from',
  body:()=>'Each slider buys power from a plant far away. Some run all night. Solar and wind need a battery for the night. The bar below counts how many hours of the year run on clean power.'},
 {id:'weather',els:()=>[$('.weather')].filter(shown),title:'Change the weather',
  body:()=>`Drag Outside to try a hot day or a cold night. ${calm.matches?'Run a year jumps between summer and winter.':'Run a year plays every season in about 11 seconds.'}`},
 {id:'test',need:()=>inside()&&shown($('#tab-test')),prep:()=>onTab('test'),els:()=>[$('#tab-test'),$('#p-test .verdict')].filter(shown),title:'Test your design',
  body:()=>`${F.S.at==='data'&&$$('#p-test .checks').length>1?'A data center has two lists: Does the equipment work? and Would you live next to it?':'Each check is a rule a good design must meet.'} Green passes and red fails. Press a failed check to see the part, then fix it on the Design tab.`},
 {id:'link',need:()=>inside(),prep:()=>onTab('test'),els:()=>[$('#p-test [data-act=link]')].filter(shown),title:'Share it',
  body:()=>'Proud of your design? Copy a link to it. Anyone who opens the link sees your design, ready to test.'},
 {id:'calls',need:()=>inside(),els:()=>[$('#tab-calls')].filter(shown),title:'Fix a service call',
  body:()=>'Here a building that was built right now has a problem. Read what the customer says and the readings, then pick the cause.'}];

/* ---------- the overlay ---------- */
let T=null;   // the open tour
function list(){return STEPS.filter(s=>!s.need||s.need())}
function start(){
 if(T)return;try{localStorage.setItem(SEEN,'1')}catch{}
 hideTip();
 const root=document.createElement('div');root.className='tour'+(calm.matches?' still':'');
 root.innerHTML=`<div class="tour-hole" aria-hidden="true"></div><div class="tour-card" role="dialog" aria-labelledby="tour-t" aria-describedby="tour-b"><p class="tour-n"></p><h2 id="tour-t" tabindex="-1"></h2><p id="tour-b"></p><p class="tour-ok" hidden></p><button type="button" class="tour-try" hidden>Try it: go to the slider</button><div class="tour-bar" aria-hidden="true"><i></i></div><div class="tour-acts"><button type="button" class="tour-skip">Skip tour</button><button type="button" class="tour-back">Back</button><button type="button" class="tour-next">Next</button></div></div>`;
 document.body.append(root);
 T={root,hole:$('.tour-hole',root),card:$('.tour-card',root),at:-1,from:document.activeElement,tab:F.S.tab,rect:'',raf:0,score:''};
 $('.tour-next',root).onclick=()=>move(1);$('.tour-back',root).onclick=()=>move(-1);$('.tour-skip',root).onclick=()=>stop();
 $('.tour-try',root).onclick=()=>{const i=slider();if(i){i.focus({preventScroll:true});bring(T.els)}};
 move(1);if(T)loop()}
/** Go to the next (or last) step that has something to show. */
function move(dir){
 const L=list();let i=L.indexOf(STEPS[T.at])+dir;
 if(T.at<0)i=0;
 for(;i>=0&&i<L.length;i+=dir){const s=L[i];s.prep?.();const els=s.els();if(els.length){show(s,els,L);return}}
 if(dir>0)stop()}
function show(s,els,L){
 T.at=STEPS.indexOf(s);T.els=els;T.rect='';const i=L.indexOf(s),last=!L.slice(i+1).some(q=>q.els().length),c=T.card;
 $('.tour-n',c).textContent=`Step ${i+1} of ${L.length}`;$('#tour-t',c).textContent=s.title;$('#tour-b',c).innerHTML=s.body();
 const ok=$('.tour-ok',c);ok.hidden=true;ok.textContent='';$('#tour-b',c).hidden=false;$('.tour-bar i',c).style.width=((i+1)/L.length*100)+'%';
 $('.tour-back',c).hidden=i===0;$('.tour-skip',c).hidden=last;$('.tour-next',c).textContent=last?'Finish':'Next';$('.tour-try',c).hidden=!s.try;
 c.classList.toggle('trying',!!s.try);T.score=score();
 place();bring(els);
 $('.tour-next',c).focus({preventScroll:true});
 say(`Step ${i+1} of ${L.length}. ${s.title}.`)}
function stop(){
 if(!T)return;cancelAnimationFrame(T.raf);T.root.remove();const t=T;T=null;
 if(t.tab&&F.S.tab!==t.tab&&shown($('#tab-'+t.tab)))$('#tab-'+t.tab).click();
 const back=shown(t.from)&&t.from!==document.body?t.from:$('.tour-go');back?.focus({preventScroll:true});
 say('Tour closed. Press Take the tour to see it again.')}
const union=els=>{const r=els.map(e=>e.getBoundingClientRect());const l=Math.min(...r.map(q=>q.left)),t=Math.min(...r.map(q=>q.top));return{left:l,top:t,right:Math.max(...r.map(q=>q.right)),bottom:Math.max(...r.map(q=>q.bottom))}};
/** Keep the hole on the element as the page scrolls and the 3D view moves. */
function loop(){
 if(!T)return;const els=T.els.filter(e=>e.isConnected);
 if(els.length!==T.els.length){const s=STEPS[T.at],n=s.els();T.els=n.length?n:els}
 if(T.els.length){const r=union(T.els),key=[r.left,r.top,r.right,r.bottom].map(Math.round).join();if(key!==T.rect){T.rect=key;place()}}
 T.raf=requestAnimationFrame(loop)}
function place(){
 const r=union(T.els),P=6,W=innerWidth,H=innerHeight,h=T.hole,c=T.card;
 const x=Math.max(2,r.left-P),y=Math.max(2,r.top-P),x2=Math.min(W-2,r.right+P),y2=Math.min(H-2,r.bottom+P);
 Object.assign(h.style,{left:x+'px',top:y+'px',width:Math.max(0,x2-x)+'px',height:Math.max(0,y2-y)+'px'});h.hidden=x2<=x||y2<=y;
 if(sheet.matches){c.style.left=c.style.top='';return}   // a phone keeps the card at the bottom, in CSS
 const cw=c.offsetWidth,ch=c.offsetHeight,M=12,clampX=v=>Math.min(Math.max(M,v),W-cw-M),clampY=v=>Math.min(Math.max(M,v),H-ch-M);
 let at;
 if(T.els.every(e=>e.closest('.panel'))&&x-M-cw>=M)at=[x-M-cw,clampY(r.top)];   // beside the panel, so the numbers under it stay in view
 else if(y2+M+ch<=H-M)at=[clampX(r.left),y2+M];
 else if(y-M-ch>=M)at=[clampX(r.left),y-M-ch];
 else if(x2+M+cw<=W-M)at=[x2+M,clampY(r.top)];
 else if(x-M-cw>=M)at=[x-M-cw,clampY(r.top)];
 else at=[clampX((x+x2-cw)/2),clampY(Math.min(y2,H)-ch-24)];   // a big target: the card sits inside it, near the bottom
 c.style.left=at[0]+'px';c.style.top=at[1]+'px'}
/** Scroll the element into the part of the screen the card and the sticky 3D view leave free. */
function bring(els){
 const how=calm.matches?'auto':'smooth';
 if(phone.matches){
  const g=$('.glass'),r=union(els),inG=els.every(e=>g?.contains(e));if(inG)return;
  const top=(g&&getComputedStyle(g).position==='sticky'?g.getBoundingClientRect().bottom:0)+10,bottom=innerHeight-(sheet.matches&&T?T.card.offsetHeight+18:10),room=bottom-top,ht=r.bottom-r.top;
  if(r.top<top||r.bottom>bottom)scrollBy({top:r.top-(ht<=room?top+(room-ht)/2:top),behavior:how});return}
 const inP=els.filter(e=>e.closest('.pages'));if(!inP.length)return;
 const p=inP[0].closest('.pages'),pr=p.getBoundingClientRect(),r=union(inP);
 if(r.top<pr.top+8||r.bottom>pr.bottom-8)p.scrollBy({top:r.top-pr.top-(r.bottom-r.top<pr.height-40?Math.min(60,(pr.height-(r.bottom-r.top))/2):12),behavior:how})}

/* The slider step waits for a real move. */
document.addEventListener('input',e=>{
 if(!T||STEPS[T.at]?.id!=='slide'||e.target!==slider())return;
 setTimeout(()=>{if(!T||STEPS[T.at]?.id!=='slide')return;const was=T.score,now=score(),ok=$('.tour-ok',T.card);
  const msg=was&&now&&was!==now?`Nice! The score went from ${was} to ${now}. Every change you make shows up right away.`:`Nice! See the numbers under Right now change? The score on the Test tab moves when a check starts to pass or fail.`;
  if(ok.textContent!==msg){ok.textContent=msg;ok.hidden=false;$('#tour-b',T.card).hidden=true;$('.tour-try',T.card).hidden=true;say(msg);place();bring(T.els)}},180)},true);   // the reply takes the place of the ask, so the card does not grow
addEventListener('keydown',e=>{
 if(!T)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop();return}
 if(e.key!=='Tab')return;
 // Keyboard focus stays in the card, plus the slider while you try it.
 const f=$$('button,[tabindex="-1"]',T.card).filter(b=>shown(b)&&b.tabIndex>=0),s=STEPS[T.at],order=s?.try&&slider()?[slider(),...f]:f;
 if(!order.length)return;const i=order.indexOf(document.activeElement),j=i<0?(e.shiftKey?order.length-1:0):(i+(e.shiftKey?-1:1)+order.length)%order.length;
 e.preventDefault();order[j].focus()},true);
addEventListener('resize',()=>{if(T){T.rect='';place()}});

/* ---------- the button ---------- */
const go=document.createElement('button');go.type='button';go.className='tour-go';go.setAttribute('aria-label','Take the tour');
go.innerHTML='<i aria-hidden="true">?</i><b>Take the tour</b>';go.onclick=start;
const glass=$('.glass');glass?.append(go);
/** Sit just right of the page title, and shrink to a round ? if that would touch the camera buttons. */
function spot(){
 const h=$('#title'),app=$('.app');if(!h||!app||!glass)return;
 const rg=document.createRange();rg.selectNodeContents(h);const t=rg.getBoundingClientRect(),a=app.getBoundingClientRect(),hr=h.getBoundingClientRect();
 const put=()=>{go.style.left=Math.round(t.right-a.left+12)+'px';go.style.top=Math.round(hr.top-a.top+(hr.height-go.offsetHeight)/2)+'px'};
 const look=$('.look'),lr=shown(look)?look.getBoundingClientRect():null,room=glass.getBoundingClientRect().right-8;
 for(const size of ['','mid','tiny']){   // the full words, then just Tour, then a round ?
  go.classList.remove('mid','tiny');if(size)go.classList.add(size);put();const gr=go.getBoundingClientRect();
  if(!(gr.right>room||lr&&gr.right>lr.left-8&&gr.bottom>lr.top&&gr.top<lr.bottom))break}}
spot();addEventListener('resize',spot);document.fonts?.ready.then(spot);if(window.ResizeObserver){const ro=new ResizeObserver(spot);ro.observe($('#title'));$('.look')&&ro.observe($('.look'))}
const live=document.createElement('p');live.id='tour-say';live.className='tour-sr';live.setAttribute('aria-live','polite');document.body.append(live);

/* ---------- a one-line helper for each design choice ---------- */
/* The part each choice changes, the same as the page's own list, so the helper can borrow that part's description. */
const TOUCH={sys:'furnace',tons:'outdoor',fire:'furnace',duct:'trunk',plant:'chiller',n:'chiller',size:'chiller',tower:'tower',dt:'pumps',oa:'intake',econ:'intake',kids:'class',it:'racks',liquid:'cdu',wrap:'aisle',supply:'crah',reject:'tower',site:'chiller',quiet:'chiller',wall:'wall',rain:'tank',circuit:'power',solar:'solar',store:'battery',backup:'gen',reuse:'heatmain'};
const SAME={block:{chiller:'coolers',tower:'coolers',racks:'module',ups:'module',gen:'module',crah:'module',cdu:'module',aisle:'module'},garage:{racks:'rack',chiller:'outdoor',tower:'outdoor',crah:'outdoor',heatmain:'pipe'}};
const tip=document.createElement('div');tip.id='tour-tip';tip.className='tour-tip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);
let tipFor=null,tipWait=0,tipGone=0;
function hint(field){
 const inp=$('input',field);if(!inp)return'';const k=F.S.at,b=B(k),d=F.S.d?.[k];if(!b||!d)return'';
 const how=inp.type==='range'?'Drag it, or use the arrow keys.':inp.type==='radio'?'Pick one.':'Turn it on or off.';
 let part='';
 try{const t=TOUCH[inp.name],id=k==='data'&&SAME[d.scale]?.[t]||t,p=id&&b.parts?.[id];if(p){const o=window.SystemModel.RUN[k](d,F.S.T),n=p.name(o,d),w=p.what(o,d);if(n&&w)part=`<span class="tour-part"><b>${esc(n)}</b> ${esc(w)}</span>`}}catch{part=''}
 return`<span>${how} The numbers under Right now change as you go.</span>${part}`}
function showTip(field){
 if(T)return;const html=hint(field);if(!html)return hideTip();
 tipFor=field;tip.innerHTML=html;tip.hidden=false;const inp=$('input:checked,input',field);
 for(const i of $$('input',field))i.setAttribute('aria-describedby','tour-tip');void inp;
 const r=field.getBoundingClientRect(),pan=$('.panel')?.getBoundingClientRect();
 if(phone.matches){tip.classList.add('low');tip.style.left=tip.style.top='';clearTimeout(tipGone);tipGone=setTimeout(hideTip,7000);return}
 tip.classList.remove('low');const w=tip.offsetWidth,h=tip.offsetHeight;
 tip.style.left=Math.max(8,(pan?pan.left:r.left)-w-14)+'px';tip.style.top=Math.min(Math.max(8,r.top),innerHeight-h-8)+'px'}
function hideTip(){clearTimeout(tipWait);clearTimeout(tipGone);if(tipFor)for(const i of $$('input',tipFor))if(i.getAttribute('aria-describedby')==='tour-tip')i.removeAttribute('aria-describedby');tipFor=null;tip.hidden=true}
const fieldOf=t=>t?.closest?.('#p-design .picks :is(.slide,.pick,.flag)');
const pd=$('#p-design');
if(pd){
 pd.addEventListener('focusin',e=>{const f=fieldOf(e.target);if(f&&e.target.matches(':focus-visible,[type=range]'))showTip(f)});
 pd.addEventListener('focusout',e=>{if(tipFor&&!tipFor.contains(e.relatedTarget))hideTip()});
 pd.addEventListener('mouseover',e=>{const f=fieldOf(e.target);if(f===tipFor)return;clearTimeout(tipWait);if(!f){if(tipFor&&!tipFor.contains(document.activeElement))hideTip();return}if(!phone.matches)tipWait=setTimeout(()=>showTip(f),350)});
 pd.addEventListener('mouseleave',()=>{if(!tipFor?.contains(document.activeElement))hideTip()});
 pd.addEventListener('input',e=>{if(tipFor&&!tipFor.isConnected)hideTip()});}
$('.pages')?.addEventListener('scroll',()=>{if(!phone.matches)hideTip()},{passive:true});
addEventListener('scroll',()=>{if(tipFor&&!phone.matches)hideTip()},{passive:true});
addEventListener('keydown',e=>{if(e.key==='Escape'&&tipFor&&!T)hideTip()});

/* ---------- when to start ---------- */
/** ?tour or #house?tour=1 always starts it. A first plain visit starts it once. A lesson or a shared design opens straight to the work. */
function asked(href=location.href){try{const u=new URL(href),q=u.hash.split('?')[1]||'';return u.searchParams.has('tour')||new URLSearchParams(q).has('tour')}catch{return false}}
function drop(){try{const u=new URL(location.href);u.searchParams.delete('tour');const [h,q]=u.hash.slice(1).split('?');if(q!==undefined){const p=new URLSearchParams(q);p.delete('tour');u.hash=h+(p.toString()?'?'+p:'')}history.replaceState(null,'',u.pathname+u.search+u.hash)}catch{}}
function plain(){let seen=null;try{seen=localStorage.getItem(SEEN)}catch{seen='1'}return!seen&&!navigator.webdriver&&!location.hash.includes('?')&&!location.search}
const kick=()=>setTimeout(()=>{if(!T)start()},calm.matches?200:900);
if(asked()){drop();kick()}else if(plain())kick();
addEventListener('hashchange',e=>{if(asked(e.newURL)){drop();setTimeout(()=>{stop();start()},300)}});
window.FrostlineTour={start,stop,get open(){return!!T},get step(){return T?STEPS[T.at].id:null}};
})();
