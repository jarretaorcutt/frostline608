/* Go deeper: the research behind the data center, read beside the live picture.

   Deeper.for('fence')         the chapters that belong to a place in the building: [{key,title,number}]
   Deeper.open(key,{host,onshow,ontry,onclose})   opens the panel on the right of host (.app on the System page, so it covers the settings and not the picture). With no key it opens on the list of questions.
        onshow({key,tab,where})  the reader turned to a chapter or a part of it, so the picture can turn to it too
        ontry([choices],key)     the reader pressed "Try it". Design choices to open, the main one first. Without ontry the button is left out.
        onclose()                the panel is gone and the keyboard is back where it was
     Gives back {go(key,tab),close(),el}. Opening again while it is open moves the same panel.

   The words live in src/deeper/data-center.json. make_site.py turns that into system/deeper.data.js and into the printable page data-center.html. */
(function(){
'use strict';
const D=window.DEEPER;if(!D)return;
const KEY='frostline-deeper-1',by=Object.fromEntries(D.chapters.map(c=>[c.key,c]));
const TABS=[['worry','The worry'],['science','What we know'],['good','Done well'],['limits','Still a tradeoff'],['law','Laws so far'],['ask','Ask this']];
const KIND={government:'Government',law:'The law itself',industry:'Industry',research:'Research group',news:'News',standard:'Standard','grid rules':'Nonprofit that sets grid rules',preprint:'Study, not peer reviewed yet','peer reviewed':'Peer reviewed study'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const h=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e};
const button=(cls,html,f)=>{const b=h('button',cls,html);b.type='button';b.onclick=f;return b};
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}},set(k){try{localStorage.setItem(KEY,JSON.stringify({...this.get(),[k]:1}))}catch{}}};
const day=s=>{const [y,m,d]=s.split('-').map(Number);return`${['January','February','March','April','May','June','July','August','September','October','November','December'][m-1]} ${d}, ${y}`};
let open=null;

/** A claim, and the buttons that show who said it. */
function claim(text,cites,tag='li',lead=''){
 const el=h(tag,'dp-claim',lead+`<span>${esc(text)}</span>`),row=h('span','dp-cites'),box=h('div','dp-source');box.hidden=true;let on=null;
 for(const id of cites||[]){const s=D.sources[id];if(!s)continue;const b=button('dp-cite',esc(s.short||s.by.split(/[,(]/)[0].trim()),()=>{const same=on===b;row.querySelectorAll('button').forEach(x=>x.setAttribute('aria-expanded',!same&&x===b));on=same?null:b;box.hidden=same;
   box.innerHTML=same?'':`<i>${KIND[s.kind]||'Source'}</i><b>${esc(s.title)}</b><span>${esc(s.by)}${s.year?', '+s.year:''}</span><a href="${esc(s.url)}" target="_blank" rel="noopener">Open the source<span class="dp-off"> (new tab)</span></a>`});
  b.setAttribute('aria-expanded','false');b.setAttribute('aria-label',`Source: ${s.by}${s.year?', '+s.year:''}`);row.append(b)}
 if(row.children.length)el.append(row,box);return el}

const list=(items,cls)=>{const u=h('ul','dp-list'+(cls?' '+cls:''));for(const x of items)u.append(claim(x.t,x.c));return u};
const PART={
 worry(c,el){const n=c.number;el.append(h('blockquote','dp-worry',`<p>${esc(c.worry)}</p>`));const big=claim(n.t,n.c,'div',`<strong class="dp-num">${esc(n.v)}${n.u?` <small>${esc(n.u)}</small>`:''}</strong>`);big.classList.add('dp-big');el.append(big,h('h3','','The honest case for building'),claim(c.case,c.caseC,'p'))},
 science(c,el){el.append(list(c.science))},
 good(c,el,o){el.append(h('p','dp-intro','A site that does it right:'),list(c.good,'good'));if(o.ontry&&c.tryText){const t=h('div','dp-try',`<h3>Try it on this one</h3><p>${esc(c.tryText)}</p>`);t.append(button('dp-go','Try it',()=>o.ontry([c.try,...(c.tryAlso||[])].filter(Boolean),c.key)));el.append(t)}},
 limits(c,el){el.append(h('p','dp-intro','No design makes these go away:'),list(c.limits,'limits'))},
 law(c,el){const u=h('ul','dp-list law');for(const x of c.law)u.append(claim(x.t,x.c,'li',`<b class="dp-place">${esc(x.place)} <small>${x.year}</small></b>`)),u.lastChild.querySelector('span').insertAdjacentHTML('afterend',`<em class="dp-status">${esc(x.status[0].toUpperCase()+x.status.slice(1))}.</em>`);el.append(u,local())},
 ask(c,el){el.append(h('p','dp-intro','Three questions to bring to the hearing:'));const u=h('ol','dp-asks');for(const q of c.ask)u.append(h('li','',esc(q)));el.append(u,local(),h('p','dp-print','<a href="data-center.html">Every chapter, the checklist and all the sources on one page you can print</a>'))}
};
const local=()=>h('p','dp-local',`${esc(D.local)} <small>Facts as of ${day(D.asof)}.</small>`);

function build(o){
 const el=h('aside','dp'),top=h('header','dp-top'),title=h('h2','dp-title'),eye=h('p','dp-eye'),tabs=h('div','dp-tabs'),body=h('div','dp-body'),foot=h('footer','dp-foot'),id='dp'+Math.random().toString(36).slice(2,7);
 el.setAttribute('role','dialog');el.setAttribute('aria-labelledby',id);title.id=id;title.tabIndex=-1;tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Parts of this chapter');body.setAttribute('role','tabpanel');body.tabIndex=0;
 const shut=button('dp-shut','<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',()=>api.close());shut.setAttribute('aria-label','Close');
 const words=h('div','dp-words');words.append(eye,title);top.append(words,shut);el.append(top,tabs,body,foot);
 const from=document.activeElement;let key=null,tab='worry';
 const marks=TABS.map(([k,name],i)=>{const b=button('dp-tab',name,()=>go(key,k));b.setAttribute('role','tab');b.id=id+k;b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1,Home:-i,End:TABS.length-1-i}[e.key];if(d===undefined)return;e.preventDefault();e.stopPropagation();const n=(i+d+TABS.length)%TABS.length;go(key,TABS[n][0]);marks[n].focus()};tabs.append(b);return b});
 const paint=focus=>{body.innerHTML='';foot.innerHTML='';const c=by[key];el.classList.toggle('all',!c);tabs.hidden=!c;
  if(!c){const read=store.get();eye.textContent='Go deeper';title.textContent='What worries you most?';body.append(h('p','dp-intro','Start there. Every claim shows who said it, and nobody here tells you how to vote.'));const u=h('ul','dp-all');
   for(const x of D.chapters){const li=h('li');li.append(button(read[x.key]?'read':'',`<b>${esc(x.title)}</b><span><strong>${esc(x.number.v)}${x.number.u?' '+esc(x.number.u):''}</strong> ${esc(x.number.t)}</span>${read[x.key]?'<i class="dp-off">Read</i>':''}`,()=>go(x.key)));u.append(li)}body.append(u,local(),h('p','dp-print','<a href="data-center.html">Print all of it</a>'));body.removeAttribute('aria-labelledby')}
  else{const n=D.chapters.indexOf(c),i=TABS.findIndex(t=>t[0]===tab),last=i===TABS.length-1,on=D.chapters[(n+1)%D.chapters.length];eye.textContent=`Question ${n+1} of ${D.chapters.length}`;title.textContent=c.title;
   marks.forEach((b,j)=>{b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1});body.setAttribute('aria-labelledby',id+tab);const box=h('div','dp-part');box.append(h('h3','dp-off',TABS[i][1]));PART[tab](c,box,o);body.append(box);
   foot.append(button('dp-back','All questions',()=>go(null)),button('dp-go',last?`Next: ${esc(on.title)}`:`Next: ${TABS[i+1][1]}`,()=>last?go(on.key):go(key,TABS[i+1][0])));if(last)store.set(key);marks[i].scrollIntoView?.({block:'nearest',inline:'center'})}
  body.scrollTop=0;if(focus)title.focus({preventScroll:true});o.onshow?.({key,tab:c?tab:null,where:c?c.where:null})};
 const go=(k,t)=>{const fresh=k!==key;key=by[k]?k:null;tab=t||'worry';paint(fresh)};
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();api.close()}});
 for(const n of ['pointerdown','wheel','touchstart'])el.addEventListener(n,e=>e.stopPropagation(),{passive:true});
 const api={el,go,get key(){return key},get tab(){return tab},close(){if(open!==api)return;open=null;el.remove();o.host.classList.remove('dp-open');if(from?.isConnected)from.focus?.({preventScroll:true});o.onclose?.()}};
 return api}

window.Deeper={
 for:where=>D.chapters.filter(c=>c.where===where).map(c=>({key:c.key,title:c.title,number:`${c.number.v}${c.number.u?' '+c.number.u:''}`})),
 get now(){return open},
 open(key,o={}){if(open&&(!o.host||open.el.parentNode===o.host)){open.go(key||null);return open}open?.close();const opt={host:document.body,...o};open=build(opt);opt.host.append(open.el);opt.host.classList.add('dp-open');open.go(key||null);open.el.querySelector('.dp-title').focus({preventScroll:true});return open}};
})();
