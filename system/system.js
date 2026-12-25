/* Design the System: choices, results, tests and service calls. The math is in model.js, the words in content.js, the 3D in scene.js. */
(function(){
'use strict';
/** The one warning, in the same words everywhere: see make_site.py and tests/warning.js. */
const WARN='Practice here, not on a real machine. A real unit can shock, burn, poison or suffocate you, even switched off. Do not open one without training and a supervisor with you. If you are not trained, call a licensed technician.';
const M=SystemModel,X=SystemContent,{LAYERS,CALLS,SIZES,n0,F}=X,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const KEYS=M.KEYS,KEEP='frostline-system-1',copy=o=>JSON.parse(JSON.stringify(o)),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm=matchMedia('(prefers-reduced-motion:reduce)'),view=$('#view'),stage=$('.stage'),pinBox=$('#pins'),tagBox=pinBox.parentNode.insertBefore(Object.assign(document.createElement('div'),{id:'tags',ariaHidden:'true'}),pinBox),card=$('.card'),temp=$('#temp');
const wide=k=>k==='all'||k==='park',S={at:'house',tab:'design',layer:'all',T:95,part:null,call:null,mark:null,d:copy(M.START),solved:{},moved:{}};

/* ---------- saved work and links ---------- */
/** Accept only choices the page itself offers. */
function clean(k,raw){
 const d=copy(M.START[k]);if(!raw||typeof raw!=='object')return d;
 for(let pass=0;pass<2;pass++)for(const c of X.B[k].controls(d)){   // twice, because some choices decide which others exist
  let v=raw[c.id];if(v===undefined)continue;if(typeof M.START[k][c.id]==='boolean')v=v===true||v==='true';else if(typeof M.START[k][c.id]==='number')v=+v;
  if(c.place){if(M.CLIM[v])d[c.id]=v}else if(c.power){const o=typeof v==='string'?Object.fromEntries(v.split(',').map(p=>p.split(':'))):v;d.offsite={};for(const id of M.OFFSITE)if(o&&+o[id]>0)d.offsite[id]=+o[id]}
  else if(c.flag)d[c.id]=v;else if(c.pick){if(c.pick.some(p=>p[0]===v))d[c.id]=v}else if(c.list){if(c.list.includes(v))d[c.id]=v;else if(Number.isFinite(v)&&c.list.every(Number.isFinite))d[c.id]=c.list.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a)}
  else if(Number.isFinite(v)){v=M.clamp(v,c.min,c.max);d[c.id]=+M.clamp(Math.round((v-c.min)/c.step)*c.step+c.min,c.min,c.max).toFixed(3)}}   // too big or too small: the nearest value the slider offers
 // A link or save with no place opens in Reno, the page's own default, on Reno's grid. (The model alone still reads a bare design as the old Chicago one.)
 return fits(k,d)}
/** When the plant type changes, keep about the same total tons in sizes that exist. */
function fits(k,d){
 if(k==='data'){const was=d.it,S=M.SCALE[d.scale]||M.SCALE.hall;Object.assign(d,M.fill(d));if(d.scale!=='hall'&&(was<S.it.min||was>S.it.max))d.it=S.it.def;return d}   // each size keeps its picks and ranges inside what that size offers
 if(k!=='school')return d;const list=SIZES[d.plant],max=d.plant==='rtu'?12:6;
 if(!list.includes(d.size)){const total=d.n*d.size;d.size=list.reduce((a,b)=>Math.abs(b-d.size)<Math.abs(a-d.size)?b:a);d.n=Math.round(total/d.size)}
 d.n=M.clamp(d.n,1,max);return d}
/** Work saved before the calls had the name of their building. Two buildings can share a short name (belt), so then the student's record decides. */
const mine=(k,id)=>KEYS.filter(j=>CALLS[j].list.some(c=>c.id===id)).length===1||!!window.Record?.tries({kind:'fault',ref:`system-${k}-${id}`}).some(t=>t.end>0);
function load(){
 try{const s=JSON.parse(localStorage.getItem(KEEP)||'{}');for(const k of KEYS)S.d[k]=clean(k,s.d?.[k]);if(s.solved&&typeof s.solved==='object')for(const k of KEYS)for(const c of CALLS[k].list)if(s.solved[k+'-'+c.id]===true||s.solved[c.id]===true&&mine(k,c.id))S.solved[k+'-'+c.id]=true}catch{}
 const a=address();if(a.k)S.at=a.k;if(a.d)S.d[a.k]=clean(a.k,a.d)}
function save(){try{localStorage.setItem(KEEP,JSON.stringify({d:S.d,solved:S.solved}))}catch{}}
/** Read the address: a building, then a shared design or a lesson. A lesson never touches the saved design. */
function address(){
 const [k0,q]=location.hash.slice(1).split('?'),k=k0||new URLSearchParams(location.search).get('at')||'',p=Object.fromEntries(new URLSearchParams(q||'')),t=window.SystemLessons?.[p.lesson];
 return{k:KEYS.includes(k)||wide(k)?k:null,d:KEYS.includes(k)&&Object.keys(p).some(f=>f in M.START[k])?p:null,lesson:t?.at===k?p.lesson:null}}
const changed=k=>JSON.stringify(S.d[k])!==JSON.stringify(M.START[k]);

/* ---------- 3D ---------- */
const pinEls=new Map();
const scene=[typeof THREE,typeof SystemKit,typeof SystemFX,typeof SystemBuildings,typeof SystemScene].includes('undefined')?null:SystemScene(view,{calm:calm.matches,pad,pins:drawPins,tags:drawTags,tap:()=>{if(S.part)$('.x',card)?.click()}});   // a click on empty space closes the open part
if(!scene)stage.classList.add('flat');calm.addEventListener('change',()=>scene?.calm(calm.matches));
function pad(){const w=view.clientWidth;return w<720?wide(S.at)?{l:44,r:52,t:44,b:6}:{l:8,r:8,t:30,b:6}:wide(S.at)?{l:24,r:24,t:120,b:60}:{l:w>700?136:20,r:20,t:90,b:96}}
let taken=[];   // the places on the screen that already hold a dot or a name
function drawPins(list){
 taken=[];const seen=new Set(),W=view.clientWidth,hits=a=>taken.some(b=>a[0]<b[1]&&b[0]<a[1]&&a[2]<b[3]&&b[2]<a[3]);
 for(const p of list){
  const key=S.at+':'+p.id;seen.add(key);let b=pinEls.get(key);
  if(!b){b=document.createElement('button');b.type='button';b.className='pin'+(wide(S.at)?' big':'');b.innerHTML='<i></i><span></span>';b.onclick=()=>wide(S.at)?go(p.id):open(p.id);pinBox.append(b);pinEls.set(key,b)}
  const name=wide(S.at)?X.B[p.id].name:partOf(p.id).name,show=S.layer==='all'||wide(S.at)||p.tags.split(' ').includes(S.layer);if(b.dataset.n!==name){b.dataset.n=name;b.lastChild.textContent=name;b.setAttribute('aria-label',wide(S.at)?`Go to the ${name.toLowerCase()}`:name)}
  b.hidden=!show||p.x<8||p.y<8||p.x>view.clientWidth-8||p.y>view.clientHeight-8;b.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;b.classList.toggle('on',S.part===p.id||S.aim===p.id);b.classList.toggle('bad',S.mark===p.id);b.classList.toggle('fixed',S.mark===p.id&&!!S.call);let left=p.x>W-190,named=S.layer!=='all';
  // Name every dot in a layer, on whichever side is free. A crowded one waits for a hover.
  if(!wide(S.at)&&named&&!b.hidden){const w=name.length*7.6+46,at=l=>l?[p.x-w,p.x-14,p.y-14,p.y+14]:[p.x+14,p.x+w,p.y-14,p.y+14];if(hits(at(left))&&p.x>W*.3)left=!left;named=!hits(at(left))&&(left||p.x+w<W);if(named)taken.push(at(left));}
  if(!b.hidden)taken.push([p.x-13,p.x+13,p.y-13,p.y+13]);
  b.classList.toggle('named',named);b.classList.toggle('left',!wide(S.at)&&left)
 }
 for(const [k,b] of pinEls)if(!seen.has(k)){b.remove();pinEls.delete(k)}
}
/** The names of rooms and places. The bigger one goes first; one that finds its spot taken moves up or down a line, or stays away. The small ones, such as the pressure at a door, stay where they belong. */
let bars={k:''};   // where the buttons lie over the picture: no name goes under them
function under(W,H){const k=W+'x'+H+S.at;if(bars.k!==k){const o=view.getBoundingClientRect();bars={k,list:[...stage.querySelectorAll('.sites,.layers')].map(e=>e.getBoundingClientRect()).map(r=>[r.left-o.left,r.right-o.left,r.top-o.top,r.bottom-o.top])}}return bars.list}
const tagEls=[],EDGE=document.createElement('canvas').getContext('2d'),wideOf=new Map();
function drawTags(list){
 const W=view.clientWidth,H=view.clientHeight;let n=0;taken.push(...under(W,H));
 for(const t of list){
  const f=Math.round(Math.max(W<720?11:12,Math.min(15,t.px))),k=f+t.text;if(!wideOf.has(k)){EDGE.font=`600 ${f}px Inter,system-ui,sans-serif`;wideOf.set(k,EDGE.measureText(t.text).width+18)}
  const w=wideOf.get(k)/2,h=f*.7+4,y=(t.s<.5?[0,-.6]:[0,-1,1,-1.6,1.6]).map(q=>t.y+q*(h+15)).find(y=>!taken.some(b=>t.x-w<b[1]&&b[0]<t.x+w&&y-h<b[3]&&b[2]<y+h));
  if(y===undefined||t.x<w+4||t.x>W-w-4||y<h||y>H-h)continue;taken.push([t.x-w,t.x+w,y-h,y+h]);
  let e=tagEls[n];if(!e){e=document.createElement('span');tagBox.append(e);tagEls.push(e)}n++;
  if(e.dataset.k!==k+t.col){e.dataset.k=k+t.col;e.textContent=t.text;e.style.fontSize=f+'px';e.style.borderColor=t.col}
  e.hidden=false;e.style.transform=`translate(${t.x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`
 }
 for(;n<tagEls.length;n++)tagEls[n].hidden=true
}
/* The part each choice changes, so the ring of light starts where the work happened. */
const TOUCH={sys:'furnace',tons:'outdoor',fire:'furnace',duct:'trunk',plant:'chiller',n:'chiller',size:'chiller',tower:'tower',dt:'pumps',oa:'intake',econ:'intake',kids:'class',it:'racks',liquid:'cdu',wrap:'aisle',supply:'crah',reject:'tower',site:'chiller',quiet:'chiller',wall:'chiller',rain:'tank',circuit:'power',scale:'racks',grid:'ups',solar:'ups',store:'ups',backup:'gen',reuse:'cdu'},GOOD='#4dffb0',BAD='#ff6a55';
let passing='';
const val=(f,...a)=>typeof f==='function'?f(...a):f;
let O={};   // the latest results for each building
function partOf(id){const k=S.at,p=X.B[k].parts[id],o=O[k],d=now().d;return{...p,name:p.name(o,d),what:p.what(o,d),read:p.read(o,d),type:val(p.type,o,d),why:val(p.why,o,d)}}
/** Names the checks use for parts that a smaller data center draws under another name. */
const SAME={block:{chiller:'coolers',tower:'coolers',racks:'module',ups:'module',gen:'module',crah:'module',cdu:'module',aisle:'module',probe:'module',headers:'module',floor:'module'}};
const real=id=>S.at==='data'?SAME[S.d.data.scale]?.[id]||id:id,first=()=>X.B[S.at].first||(S.at==='school'?'chiller':S.at==='data'?{garage:'rack',block:'module'}[S.d.data.scale]||'racks':'racks');
function open(id){
 id=real(id);const known=scene?.B[S.at]?.pins.find(p=>p[0]===id);if(known&&!known[1]())id=first();
 S.part=S.part===id?null:id;showPart();if(S.part)scene?.focus(id);else if(scene?.S.focus)scene.refit();beam()}
/** The spot inside where you can stand beside a part, when there is one. */
const nextTo=id=>window.Inside&&!window.Inside.why(S.at,now().d)&&window.Inside.near(S.at,id);
/** Light up the part that failed a check, or the one you just fixed. */
function beam(){scene?.beacon(S.mark,S.call?GOOD:BAD)}
function showPart(){
 card.hidden=!S.part;stage.classList.toggle('reading',!!S.part);if(!S.part)return;const p=partOf(S.part);
 card.innerHTML=`<button type="button" class="x" aria-label="Close">&times;</button><h2>${esc(p.name)}</h2><p>${esc(p.what)}</p>${S.call?'':`<p class="gauge"><span>${esc(p.read[0])}</span><b>${esc(p.read[1])}</b></p>`}${p.type?`<p class="epa"><b>EPA 608 ${esc(p.type)}</b> ${esc(p.why)}</p>`:''}${nextTo(S.part)?'<button type="button" class="near">Go stand next to it</button>':''}<a href="${p.link.href}">${esc(p.link.name)}</a>`;
 const n=$('.near',card);if(n)n.onclick=()=>window.Inside.open(S.at,nextTo(S.part));
 $('.x',card).onclick=()=>{const id=S.part;S.part=S.mark=null;showPart();beam();if(scene?.S.focus)scene.refit();pinEls.get(S.at+':'+id)?.focus();scene?.wake()}}

/* ---------- results ---------- */
/** The design on show: yours, or the sound one behind a service call. */
function now(){if(S.call){const c=CALLS[S.at].list.find(c=>c.id===S.call.id);return{d:{...M.START[S.at],...CALLS[S.at].design},T:c.T,c}}return{d:S.d[S.at],T:S.T}}
function run(k){
 const n=k===S.at?now():{d:S.d[k],T:S.T};let o=M.RUN[k](n.d,n.T);if(n.c&&!S.call.fixed)o={...o,...n.c.fx(o)};O[k]=o;scene?.set(k,n.d,o);return o}
function update(all){
 for(const k of KEYS)if(all||k===S.at||!O[k])run(k);
 const k=S.at,inside=!wide(k);
 for(const b of $$('[data-go]')){const g=b.dataset.go;b.setAttribute('aria-pressed',g===k);if(!wide(g))b.lastChild.textContent=tonsOf(g)}
 $('.caption').textContent=S.call?'':inside?X.B[k].layers[S.layer](O[k],now().d).replace(scene?'':/, or press a dot[^.]*| Press a dot[^.]*\./,''):'Real size, same street. Pick a building to take its roof off.';
 temp.value=S.call?now().T:S.T;temp.disabled=!!S.call;$('.year').disabled=!!S.call;$('.weather output').textContent=F(+temp.value);temp.setAttribute('aria-valuetext',F(+temp.value));
 if(inside){live();tests();if(S.part)showPart()}
 heardUpdate();doorway();window.Inside?.sync()}
/** The way in shows only where there is an inside to walk. */
function doorway(){const I=window.Inside,k=S.at;$('.in-door').hidden=!(I&&I.has(k)&&!wide(k)&&!I.why(k,now().d));$('.go-deep').hidden=!window.Deeper||k!=='data';if(k!=='data')leaveReading()}
function tonsOf(k){const o=M.RUN[k](S.d[k],M.HOT);if(X.B[k].big)return X.B[k].big(o,S.d[k]);if(k==='data'&&S.d.data.scale==='garage')return`${o.it.toFixed(1)} kW`;const t=k==='house'?o.load.total/M.TON:k==='school'?o.tons:o.tons+o.liqTons;return`${t<10?t.toFixed(1):n0(t)} tons`}

/* ---------- design tab ---------- */
function controls(){
 const k=S.at,d=S.d[k],B=X.B[k],box=$('#p-design');
 box.innerHTML=`<p class="brief">${esc(typeof B.brief==='function'?B.brief(d):B.brief)}</p><form class="picks">${B.controls(d).map(c=>field(k,c,d[c.id])).join('')}</form><h2>Right now</h2><dl class="live"></dl><h2 id="ct">What it needs and what it can make</h2><div class="chart"></div><div class="foot"><button type="button" class="button" data-act="test">Test this design</button></div>`;
 live()}
const small=s=>s.replace(/ × /,'×');
function field(k,c,v){
 const id=`${k}-${c.id}`;
 if(c.place)return placeHTML(S.d[k]);if(c.power)return powerHTML(S.d[k]);
 if(c.flag)return`<label class="flag"><input type="checkbox" name="${c.id}"${v?' checked':''}><i></i><span>${esc(c.label)}</span></label>`;
 if(c.pick)return`<fieldset class="pick n${c.pick.length}"><legend>${esc(c.label)}</legend>${c.pick.map(([a,b])=>`<label><input type="radio" name="${c.id}" value="${a}"${a===v?' checked':''}><span>${esc(small(b))}</span></label>`).join('')}</fieldset>${c.note?`<p class="fine note">${esc(c.note)}</p>`:''}`;
 const at=c.list?c.list.indexOf(v):v,max=c.list?c.list.length-1:c.max;
 return`<div class="slide"><label for="${id}">${esc(c.label)}</label><output for="${id}">${esc(c.show(v))}</output><input id="${id}" type="range" name="${c.id}" min="${c.list?0:c.min}" max="${max}" step="${c.list?1:c.step}" value="${at}" aria-valuetext="${esc(c.show(v))}"></div>`}
$('#p-design').addEventListener('input',e=>{
 const k=S.at,d=S.d[k],el=e.target;
 if(el.name?.startsWith('os.')){const id=el.name.slice(3),v=+el.value,t=mw(v);if(v>0)d.offsite[id]=v;else delete d.offsite[id];S.moved[k]=1;touched='grid';el.parentNode.querySelector('output').textContent=t;el.setAttribute('aria-valuetext',t);fits(k,d);save();later();return}
 const c=X.B[k].controls(d).find(c=>c.id===el.name);if(!c)return;
 const v=c.flag?el.checked:c.list?c.list[+el.value]:c.pick?c.pick.find(p=>String(p[0])===el.value)[0]:+el.value;d[c.id]=v;S.moved[k]=1;
 touched=c.id;if(el.type==='range'){el.parentNode.querySelector('output').textContent=c.show(v);el.setAttribute('aria-valuetext',c.show(v))}
 if(c.id==='scale'){const to=M.SCALE[v];d.it=to.it.def;d.solar=0}   // a new size starts from its own default load, and solar changes unit
 fits(k,d);save();later();
 if(c.id==='scale'){const y=$('.pages').scrollTop;controls();$('.pages').scrollTop=y;$(`#p-design [name="scale"]:checked`)?.focus();S.part=null;showPart();scene?.refit()}
 if(['sys','plant','reject'].includes(c.id)){const y=$('.pages').scrollTop;controls();$('.pages').scrollTop=y;$(`#p-design [name="${c.id}"]:checked`)?.focus()}});
$('#p-design').addEventListener('submit',e=>e.preventDefault());

/* ---------- where it is: a place to search for, and what the place is like ---------- */
const CHIPS=['reno-nv','phoenix-az','chicago-il','seattle-wa','denver-co','miami-fl'],place=id=>M.PLACES.find(p=>p.id===id),placeName=C=>C.legacy?'Chicago, IL':`${C.name}, ${C.state}`;
const norm=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
/** Places that match what was typed: names that start with it first, then words inside, then the state. */
function seek(q){
 q=norm(q);if(!q)return CHIPS.map(place);
 return M.PLACES.map(p=>{const n=norm(p.name),f=norm(p.name+' '+p.state);return[n.startsWith(q)?0:f.startsWith(q)?1:n.split(' ').some(w=>w.startsWith(q))?2:norm(p.state)===q?3:f.includes(q)?4:-1,p]})
  .filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]||a[1].name.localeCompare(b[1].name)).slice(0,8).map(x=>x[1])}
function placeCard(C){
 const f=(a,b)=>`<div><dt>${a}</dt><dd>${b}</dd></div>`;
 return`<p class="air">Air here is ${n0(C.dens*100)}% as dense as at sea level.</p><dl class="pfacts">${f('Elevation',n0(C.elevFt)+' ft')}${f('Rain',(C.rainIn<10?C.rainIn.toFixed(1):n0(C.rainIn))+' in a year')}${f('Hot design day',F(C.hot))}${f('Cold design day',F(C.cold))}${f('Solar yield',n0(C.pv)+' kWh per kW a year')}${f('Local grid',n0(C.egridLb)+' lb CO2 per MWh')}</dl><p class="fine">Design days are ASHRAE’s: about 1% of a year’s hours are hotter than the hot one, and 0.4% are colder than the cold one.</p>${C.pvNear?`<p class="fine">Solar yield is the figure for ${esc(C.pvNear)}, the nearest city with published data.</p>`:''}`}
function placeHTML(d){
 const C=M.climate(d.climate);
 return`<div class="place"><label for="pl-q" class="lab">Where it is</label><div class="combo"><input id="pl-q" type="text" role="combobox" aria-expanded="false" aria-controls="pl-list" aria-autocomplete="list" aria-activedescendant="" autocomplete="off" spellcheck="false" placeholder="Search a city" value="${esc(placeName(C))}"><ul id="pl-list" role="listbox" aria-label="Places" hidden></ul></div>
 <div class="chips" role="group" aria-label="Quick picks">${CHIPS.map(id=>`<button type="button" data-place="${id}" aria-pressed="${C.id===id}">${place(id).name}</button>`).join('')}</div>
 <div class="pcard" aria-label="About this place">${placeCard(C)}</div><p class="sr" id="pl-say" aria-live="polite"></p></div>`}
const pl={at:-1,list:[]};
function plShow(list,open=true){
 const box=$('#pl-list'),q=$('#pl-q');if(!box)return;pl.list=list;pl.at=-1;
 box.innerHTML=list.map((p,i)=>`<li role="option" id="pl-o${i}" data-id="${p.id}" aria-selected="false">${esc(p.name)}, ${p.state}<span>${n0(p.elevFt)} ft</span></li>`).join('')||'<li class="none" role="presentation">No match. Try a larger city nearby.</li>';
 box.hidden=!open;q.setAttribute('aria-expanded',open);q.setAttribute('aria-activedescendant','')}
function plAt(i){
 const n=pl.list.length,box=$('#pl-list');if(!n)return;pl.at=(i+n)%n;
 for(const [j,li] of [...box.children].entries()){li.setAttribute('aria-selected',j===pl.at);if(j===pl.at)li.scrollIntoView({block:'nearest'})}
 $('#pl-q').setAttribute('aria-activedescendant','pl-o'+pl.at)}
function plShut(restore=true){const box=$('#pl-list'),q=$('#pl-q');if(!box)return;box.hidden=true;q.setAttribute('aria-expanded','false');q.setAttribute('aria-activedescendant','');pl.at=-1;if(restore)q.value=placeName(M.climate(S.d.data.climate))}
/** Choose a place. Outside jumps to its hottest design day, which is the day the tests use. */
function pickPlace(id){
 const d=S.d.data,C=M.CLIM[id];if(!C)return;d.climate=id;S.moved.data=1;S.T=Math.min(+temp.max,Math.round(C.hot));stopYear();temp.value=S.T;fits('data',d);save();
 const q=$('#pl-q');if(q)q.value=placeName(C);plShut(false);$('.pcard').innerHTML=placeCard(C);
 for(const b of $$('.chips button'))b.setAttribute('aria-pressed',b.dataset.place===C.id);
 $('#pl-say').textContent=`${placeName(C)}. Outside is now ${F(S.T)}, its hottest design day.`;
 touched='grid';later();gridLabel()}
/** The local grid choice names the place's own rate. */
function gridLabel(){const C=M.climate(S.d.data.climate),b=$('#p-design input[name=grid][value=local]');if(b)b.nextElementSibling.textContent=`Local grid (${n0(C.egridLb)} lb CO2/MWh)`}
$('#p-design').addEventListener('input',e=>{if(e.target.id==='pl-q')plShow(seek(e.target.value))});
$('#p-design').addEventListener('focusin',e=>{if(e.target.id==='pl-q')e.target.select()});
$('#p-design').addEventListener('focusout',e=>{if(e.target.id==='pl-q'&&!e.relatedTarget?.closest?.('.combo'))setTimeout(()=>plShut(),120)});
$('#p-design').addEventListener('keydown',e=>{
 if(e.target.id!=='pl-q')return;const open=!$('#pl-list').hidden;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open)plShow(seek(''));plAt(e.key==='ArrowDown'?pl.at+1:pl.at-1)}
 else if(e.key==='Enter'){if(open&&pl.list.length){e.preventDefault();pickPlace(pl.list[Math.max(0,pl.at)].id)}}
 else if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();plShut()}});
$('#p-design').addEventListener('mousedown',e=>{if(e.target.closest('#pl-list'))e.preventDefault()});
$('#p-design').addEventListener('click',e=>{const li=e.target.closest('#pl-list [data-id]'),b=e.target.closest('[data-place]');if(li)pickPlace(li.dataset.id);else if(b)pickPlace(b.dataset.place)});

/* ---------- where the power comes from: a slider and a card for each source, and a bar for the year ---------- */
const mw=v=>v?(v<10&&v%1?v.toFixed(2).replace(/0$/,''):n0(v))+' MW':'None',frac=v=>v<1?v.toFixed(2):v<10?v.toFixed(1):n0(v);
function powerHTML(d){
 const Z=M.SCALE[d.scale]||M.SCALE.hall;
 return`<section class="power" aria-labelledby="pw-h"><h2 id="pw-h">Where the power comes from</h2><p class="fine">Plants far away sell their power over the grid, and 5% is lost on the way. Firm sources run all night. Solar and wind need a battery to cover the night. CO2 counts a plant’s whole life. Small reactor numbers borrow the large reactor’s until real plants run.</p>
 <div class="srcs">${M.OFFSITE.map(id=>{
  const x=M.SOURCES.find(q=>q.id===id),i=X.SRC[id],max=Z.offsite[id],step=max<=2?.25:5,v=d.offsite[id]||0,firm=X.FIRM.includes(id),sid='os-'+id;
  return`<div class="src" data-src="${id}"><div class="slide"><label for="${sid}">${i.name} <span class="tag ${firm?'firm':'var'}">${firm?'runs all night':'needs a battery for night'}</span></label><output for="${sid}">${mw(v)}</output><input id="${sid}" type="range" name="os.${id}" min="0" max="${max}" step="${step}" value="${v}" aria-valuetext="${mw(v)}"></div>
  <p class="facts"><span>${n0(x.g)} g CO2/kWh</span><span>${n0(x.gal)} gal water/MWh</span><span>${frac(x.acres)} acres/MW</span><span>${esc(X.price(x))}</span></p>${x.priceNote?`<p class="fine">${esc(x.priceNote)}</p>`:''}<p class="deal">${esc(i.deal)}</p></div>`}).join('')}</div>
 <div class="mix" aria-live="off"></div><p class="cost"></p></section>`}
/** The bar: the share of a year's hours each source covers. They add to 100%. */
function mixBar(o,d){
 const box=$('#p-design .mix');if(!box||!o.hours)return;const H=o.hours,parts=[];
 for(const id of ['geo','nuclear','smr','hydro'])parts.push([X.SRC[id].name,X.SRC[id].color,H.firm[id]]);
 parts.push(['Solar',X.SRC.solar_far.color,H.solar],['Wind',X.SRC.wind.color,H.wind],['Battery','#4dffb0',H.battery],['Gas',X.SRC.gas.color,H.gas],['Grid','#6f8294',H.grid]);
 const on=parts.filter(p=>p[2]>.0005),pc=v=>(v*100<1&&v>0?'<1':n0(v*100))+'%',say=on.map(p=>`${p[0]} ${pc(p[2])}`).join(', ');
 const bought=o.supplyCost>0?`Bought power costs about $${o.supplyCost>=1e6?(o.supplyCost/1e6).toFixed(1)+' million':n0(o.supplyCost)} a year, about $${n0(o.supplyCostPerMwh)} per MWh${o.supplyCostMissing.length?`, not counting ${o.supplyCostMissing.map(i=>X.SRC[i].name.toLowerCase()).join(' or ')}, which have no public price`:''}${(S.d.data.offsite||{}).nuclear?'. Nuclear is priced as a new plant':''}.${o.offsiteAcres>0?` Far-away land: ${n0(o.offsiteAcres)} acres.`:''}`:'';
 $('#p-design .cost').textContent=bought;
 box.innerHTML=`<p class="bigpc"><b>${n0(o.hourlyMatch*100)}%</b><span>of the year’s hours run on clean power. The yearly total says ${n0(o.annualMatch*100)}%.</span></p><div class="hrs" role="img" aria-label="Share of the year’s hours covered by: ${esc(say)}">${on.map(p=>`<i style="flex:${p[2]};background:${p[1]}"></i>`).join('')}</div><ul class="hkey">${on.map(p=>`<li><i style="background:${p[1]}"></i>${esc(p[0])}<b>${pc(p[2])}</b></li>`).join('')}</ul>`}
let due=0,touched='';
const later=()=>{if(!due)due=requestAnimationFrame(()=>{due=0;const k=S.at,was=passing;update();taskNote();if(!touched)return;
 // Cyan for a change. Green once everything passes.
 const won=passing==='all'&&was!=='all';if(won)FS()?.good();scene?.pulse(won?null:TOUCH[touched]||null,won?GOOD:undefined);touched=''})};
function live(){
 const k=S.at,o=O[k],d=now().d,box=$('#p-design .live');if(!box||!o)return;mixBar(o,d);
 box.innerHTML=X.B[k].now(o,d).map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');chart($('#p-design .chart'),k,S.d[k],S.T)}

/* ---------- chart: load against capacity ---------- */
function chart(box,k,d,T){
 T=Math.min(T,105);const c=M.curve(k,d),W=330,H=170,L=34,R=8,TP=12,BT=24,scale=c.scale||(k==='house'?1000:1),vals=[...c.need,...(c.give||[])].map(p=>p[1]||0).concat(c.steps||[]),step=[.5,1,2,5,10,20,25,50,100,200,250,500].find(s=>s*4>=Math.max(...vals)/scale)||500,top=step*4*scale;
 const x=t=>L+(W-L-R)*t/105,y=v=>TP+(H-TP-BT)*(1-Math.min(v,top)/top),path=pts=>{let s='',on=false;for(const [t,v] of pts){if(v===null){on=false;continue}s+=(on?'L':'M')+x(t).toFixed(1)+' '+y(v).toFixed(1);on=true}return s};
 const at=(pts,t)=>{const i=Math.min(pts.length-2,Math.floor(t/2.5)),[a,v]=pts[i],[,w]=pts[i+1];return v===null||w===null?null:v+(w-v)*(t-a)/2.5},unit=c.unit?' '+c.unit:' tons',nf=v=>v<10&&v%1?String(+v.toFixed(1)):n0(v),say=v=>v===null?'none':k==='house'?n0(Math.round(v/100)*100)+' Btu/h':nf(v/scale)+unit;
 const stepName=c.stepName||(k==='school'&&d.plant==='rtu'?'unit':'chiller'),tell=t=>{const v=at(c.need,t),g=c.give?at(c.give,t):c.steps.at(-1);return`${F(t)}: needs ${say(v)}, can make ${say(g)}`};
 box.innerHTML=`<p class="key"><span><i class="a"></i>Needs</span><span><i class="b"></i>${c.give?'Can make':`Each line is one more ${stepName}`}</span><span class="u">${c.unit||'Tons'}</span></p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Load and capacity from 0 to 105 degrees outside. At 10 degrees, ${tell(10).slice(6)}. At 95 degrees, ${tell(95).slice(6)}.`)}">`+
 [0,1,2,3,4].map(i=>`<line class="g" x1="${L}" x2="${W-R}" y1="${y(i*step*scale)}" y2="${y(i*step*scale)}"/><text x="${L-5}" y="${y(i*step*scale)+3.5}" text-anchor="end">${nf(i*step)}</text>`).join('')+[0,25,50,75,100].map(t=>`<text x="${x(t)}" y="${H-7}" text-anchor="middle">${t}°</text>`).join('')+
 (c.steps||[]).map(v=>`<line class="b" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/>`).join('')+(c.give?`<path class="b" d="${path(c.give)}"/>`:'')+`<path class="a" d="${path(c.need)}"/>`+
 `<line class="t" x1="${x(T)}" x2="${x(T)}" y1="${TP}" y2="${H-BT}"/>${at(c.need,T)===null?'':`<circle class="a" cx="${x(T)}" cy="${y(at(c.need,T))}" r="4.5"/>`}<line class="h" y1="${TP}" y2="${H-BT}" visibility="hidden"/></svg><p class="tip">${esc(tell(T))}</p>`;
 const svg=$('svg',box),tip=$('.tip',box),h=$('.h',box),move=e=>{const r=svg.getBoundingClientRect(),t=M.clamp(((e.clientX-r.left)/r.width*W-L)/(W-L-R)*105,0,105);h.setAttribute('x1',x(t));h.setAttribute('x2',x(t));h.setAttribute('visibility','visible');tip.textContent=tell(t)};
 svg.onpointermove=move;svg.onpointerdown=move;svg.onpointerleave=()=>{h.setAttribute('visibility','hidden');tip.textContent=tell(T)}}

/** A design as link parts. The far-away power becomes one piece: geo:9,wind:20. */
function linkOf(k){const d={...S.d[k]};if(d.offsite)d.offsite=Object.entries(d.offsite).map(([i,v])=>i+':'+v).join(',');if(!d.offsite)delete d.offsite;return d}

/* ---------- test tab ---------- */
/** The checks for a building: a main list and, for a data center, the neighbor list. A rack in a garage has only its own list. */
function lists(k){const d=S.d[k],a=M.TEST[k](d),b=M.TEST2?.[k]?.(d)||null;return d.scale==='garage'?{r:b,r2:null}:{r:a,r2:b}}
function tests(){
 const k=S.at,{r,r2}=lists(k),ok=r.filter(t=>t.ok).length,all=ok===r.length,score=$('.score'),ok2=r2?r2.filter(t=>t.ok).length:0,every=all&&(!r2||ok2===r2.length);
 // Two lists get two counts, so a hall that fails most neighbor checks never shows a green badge. Green only when both pass.
 const word=r2?`Equipment ${ok} of ${r.length}, neighbors ${ok2} of ${r2.length}`:`${ok} of ${r.length}`;score.textContent=r2?`${ok}/${r.length} · ${ok2}/${r2.length}`:`${ok}/${r.length}`;score.className='score'+(every?' good':'');score.title=word;score.setAttribute('aria-label',word);passing=every?'all':String(ok);   // the tab is narrow: numbers here, the words in its label and on the Test page
 if(S.tab!=='test')return;const a=M.annual(k,S.d[k]),b=M.annual(k,M.START[k]),box=$('#p-test'),grpKeys=KEYS.filter(j=>M.GROUP[j]===M.GROUP[k]),next=grpKeys[grpKeys.indexOf(k)+1],less=b.cost-a.cost,same=S.d[k].it===M.START[k].it&&S.d[k].kids===M.START[k].kids,had=document.activeElement?.dataset?.part;
 const li=t=>`<li class="${t.ok?'ok':'no'}"><button type="button" data-part="${t.part}"><b><i aria-hidden="true">${t.ok?'✓':'✕'}</i><span class="sr">${t.ok?'Pass: ':'Fail: '}</span>${esc(t.name)}</b><span>${esc(t.say)}</span></button></li>`,near=r2?`<h2>Would you live next to it?</h2><ol class="checks">${r2.map(li).join('')}</ol>`:'';
 const okB=r2?r2.filter(t=>t.ok).length:0,say2=k==='data'&&r2?`Equipment ${ok}/${r.length} · Neighbors ${okB}/${r2.length}.${every?' Every check passes.':all?' The equipment works, but the neighbors would notice.':''}`:all?`All ${r.length} checks pass.`:`${ok} of ${r.length} checks pass.`;
 box.innerHTML=`<p class="verdict${every?' good':''}" aria-live="polite">${say2}</p><p class="brief">${all?{house:'This house will be comfortable, quiet and cheaper to run.',school:'This school can keep its doors open on the hottest day with a machine down.',data:{garage:'This rack runs on its own roof, keeps the house warm and does not wake the neighbor.',block:'This module can lose a cooler at 2 a.m. and the school will not know.'}[S.d.data.scale]||'This hall can lose a chiller at 2 a.m. and nobody upstairs will know.'}[k]||X.B[k].win||'Every check passes. Now try the service calls.':changed(k)?'Press a failed check to see the part, then change the design.':'The last designer left you this. Press a failed check to see the part, then fix it.'}</p>
 ${S.d[k].scale==='garage'?'<h2>Would your neighbor notice?</h2>':''}${k==='data'&&r2?'<h2>Does the equipment work?</h2>':''}<ol class="checks">${r.map(li).join('')}</ol>${near}
 <h2>One year</h2><dl class="live"><div><dt>Energy cost</dt><dd>$${n0(a.cost)}</dd></div>${same&&Math.abs(less)>=1?`<div><dt>${less<0?'More than':'Less than'} the first design</dt><dd>$${n0(Math.abs(less))}</dd></div>`:''}<div><dt>Electricity</dt><dd>${n0(a.kwh)} kWh</dd></div>${k==='house'||(M.GROUP[k]==='park'&&a.therm>=1)?`<div><dt>Gas</dt><dd>${n0(a.therm)} therms</dd></div>`:''}${k==='mine'&&M.MINE&&M.MINE.gallons?`<div><dt>Diesel</dt><dd>${n0(M.MINE.gallons(S.d[k]))} gal</dd></div>`:''}${k==='school'||k==='data'||(M.GROUP[k]==='park'&&a.water>=1)?`<div><dt>Water evaporated</dt><dd>${n0(a.water)} gal</dd></div>`:''}</dl>
 <div class="foot">${all?(next?`<button type="button" class="button" data-go2="${next}">Step up to the ${X.B[next].name.toLowerCase()}</button>`:(M.GROUP[k]==='park'?'<button type="button" class="button" data-go2="park">See the industrial park</button>':'<button type="button" class="button" data-go2="all">See Main Street</button>')):'<button type="button" class="button" data-act="design">Change the design</button>'}<button type="button" class="button quiet" data-act="link">Copy a link to it</button>${changed(k)?'<button type="button" class="plain" data-act="reset">Start over with the first design</button>':''}<p class="done" aria-live="polite"></p></div><p class="fine">${k==='data'?'Sample values for learning. The weather, elevation, sun and grid come from the place you picked.':'Sample values for learning, with sea-level air and one climate.'} A real job needs a full load calculation and the equipment’s own data.</p>`;
 if(had)$(`[data-part="${had}"]`,box)?.focus();}

/* ---------- service calls ---------- */
/** The try in the student's record (record.js): begun when they take the call, so the time counts. A call they named wrong and left goes on. */
const callRef=(k,c)=>`system-${k}-${c.id}`,callLog=(k,c)=>{const R=window.Record,ref=callRef(k,c);return R&&(R.open('fault',ref)||R.begin({kind:'fault',ref,title:X.B[k].name+': '+c.say,of:1}))};
function calls(){
 const k=S.at,box=$('#p-calls'),list=CALLS[k].list,c=S.call&&list.find(c=>c.id===S.call.id);
 if(!c){box.innerHTML=`<p class="realWarn">${WARN}</p><p class="brief">Someone built this ${X.B[k].name.toLowerCase()} right, and now it has a problem. Read what changed, then name the cause. On a real job, lock out the power and prove it dead before a hand goes in.${k==='data'?' These calls come from a 1.25 MW hall with four chillers, whatever size you picked on the Design tab.':''}</p><ul class="jobs">${list.map(c=>`<li><button type="button" data-call="${c.id}"><span>${c.say}</span><b>${S.solved[k+'-'+c.id]?'Solved':'Take the call'}</b></button></li>`).join('')}</ul>`;return}
 const got=S.call.pick,right=got===c.right;
 box.innerHTML=`<button type="button" class="plain" data-call="">Back to the calls</button><p class="quote">${c.say}</p><table><caption class="sr">Readings</caption><thead><tr><td></td><th scope="col">Normal</th><th scope="col">Now</th></tr></thead><tbody>${c.rows.map(r=>`<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td><td${r[1]===r[2]?'':' class="off"'}>${esc(r[2])}</td></tr>`).join('')}</tbody></table>
 <h2 id="q">${c.id==='trip'?'What do you do first?':'What is wrong?'}</h2><div class="choices" role="group" aria-labelledby="q">${c.pick.map((p,i)=>`<button type="button" data-pick="${i}"${right?' disabled':''} class="${got===i?(right?'ok':'no'):right&&i===c.right?'ok':''}">${esc(p)}</button>`).join('')}</div><div aria-live="polite">${got===undefined?'':right?`<p class="why good">${esc(c.why)}</p>`:'<p class="why">That does not fit all the readings. Look at what stayed normal.</p>'}</div>${right?'<div class="foot"><button type="button" class="button" data-call="">Take another call</button></div>':''}`}
$('#p-calls').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const k=S.at;
 if('call' in b.dataset){const c=CALLS[k].list.find(c=>c.id===b.dataset.call);S.call=c?{id:c.id,log:callLog(k,c)}:null;S.mark=S.part=null;showPart();beam();if(scene?.S.focus)scene.refit();setLayer('all');if(c)scene?.pulse(null,BAD);calls();update();$('.pages').scrollTop=0;($('#p-calls .plain')||$('#p-calls button')).focus({preventScroll:true})}
 else if(b.dataset.pick){const c=CALLS[k].list.find(c=>c.id===S.call.id),i=+b.dataset.pick;S.call.pick=i;if(i===c.right)FS()?.good();else FS()?.bad();
  const log=S.call.log??=callLog(k,c);if(log){S.call.tries=(S.call.tries||0)+1;log.answer({id:callRef(k,c)+'/cause',ok:i===c.right,tries:S.call.tries,pick:i});if(i===c.right)log.end()}if(i===c.right){S.solved[k+'-'+c.id]=true;S.mark=c.part;setLayer(c.layer);scene?.focus(c.part);scene?.pulse(c.part,GOOD);beam();save()}calls();if(i===c.right)window.Record?.after?.($('#p-calls'),{kind:'fault',ref:callRef(k,c)});$(`#p-calls [data-pick="${i}"]`)?.focus();update()}});

/* ---------- all three ---------- */
const inGroup=k=>M.GROUP[k]===(S.at==='park'?'park':'main');
function everything(){
 const park=S.at==='park',rows=KEYS.filter(inGroup).map(k=>[k,...X.ROWS[k]]);
 $('#p-all').innerHTML=`<h2 class="lead">${park?'The industrial park':'One way of thinking, three sizes'}</h2><p class="brief">${park?'Same seven layers. Here the air you move can also carry germs, grease, fumes, cold or dust.':'Find the heat. Move it somewhere else. A house, a school and a data center all do it with the same seven layers.'}</p>${rows.map(([k,a,b,c])=>`<section class="three"><h3><button type="button" data-go2="${k}">${X.B[k].name}<b>${tonsOf(k)}</b></button></h3><dl><div><dt>Heat comes from</dt><dd>${a}</dd></div><div><dt>It travels by</dt><dd>${b}</dd></div><div><dt>If cooling stops</dt><dd>${c}</dd></div></dl></section>`).join('')}<p class="fine">${park?'Load':'Cooling needed'} at 95°F outside, with your current designs.</p>`}

/* ---------- a task from a lesson ---------- */
const taskBox=$('.task'),missing=t=>t.need&&Object.entries(t.need).some(([f,ok])=>!ok.includes(S.d[t.at][f]));
/** The note that appears when the design has no such part, and goes away once it does. */
function taskNote(){const t=S.lesson&&SystemLessons[S.lesson];if(!t)return;const no=missing(t),p=$('.lack',taskBox);if(p.hidden===no){p.hidden=!no;taskBox.classList.toggle('without',no);if(!no)aimAt(t)}}
function aimAt(t){
 if(!t.part||missing(t))return;
 // A phone has no room for the part's card and the task together, so there the camera only points at it.
 if(matchMedia('(max-width:56.1875em)').matches){S.aim=t.part;scene?.focus(t.part)}else if(S.part!==t.part)open(t.part)}
function lesson(slug){
 const t=SystemLessons[slug];S.lesson=slug;
 if(t.T!==undefined){S.T=t.T;temp.value=t.T}
 taskBox.innerHTML=`<button type="button" class="x" aria-label="Close the task">&times;</button><h2>${esc(t.title)}</h2><p>${esc(t.say)}</p>${t.part?'<p class="tap">Press the blue dot to read this part.</p>':''}<p class="lack" hidden>This design doesn’t have that part. Pick ${t.need?.plant?.includes('air')?'either kind of chiller':'chillers and towers'} under Design to add it.</p><a href="course/${slug}.html">Back to the lesson</a>`;
 taskBox.hidden=false;$('.x',taskBox).onclick=()=>{endLesson();$(`#tab-${S.tab}`).focus({preventScroll:true})};
 if(t.call){tab('calls');$(`#p-calls [data-call="${t.call}"]`).click();document.activeElement?.blur()}else{tab('design');setLayer(t.layer);aimAt(t)}
 update(true);taskNote()}
function endLesson(){S.lesson=S.aim=null;taskBox.hidden=true;taskBox.innerHTML=''}

/* ---------- moving around ---------- */
function setLayer(l){S.layer=l;for(const b of $$('[data-layer]'))b.setAttribute('aria-pressed',b.dataset.layer===l);const on=$(`[data-layer=${l}]`);on.parentNode.scrollLeft=on.offsetLeft-60;scene?.layer(l)}
function tab(t){
 S.tab=t;if(t!=='calls'&&S.call){S.call=null;S.mark=null}for(const b of $$('[role=tab]')){const on=b.dataset.tab===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1}
 for(const n of ['design','test','calls'])$('#p-'+n).hidden=n!==t;S.mark=null;beam();if(scene?.S.focus){S.part=null;showPart();scene.refit()}if(t==='test')scene?.pulse(null,passing==='all'?GOOD:BAD);if(t==='calls')calls();if(t==='design')controls();$('.pages').scrollTop=0;update()}
const FS=()=>window.FrostSound;
const HUSH={house:'house',school:'school',data:'data',kitchen:'kitchen',hospital:'hospital',cold:'cold',shop:'shop',mine:'mine',all:'all',park:'park'};
function hush(k){FS()?.ambient(HUSH[k]||null)}
/* The sound button on the 3D view. At the data center it also says what a neighbor hears, and the ambience plays at
   that level, so quieter fans, a wall or more distance really do turn it down. */
var hearEl,heardNow;   // var without a value: update() can run before this line during start-up, and must not be reset here
function hearBtn(){if(!hearEl){hearEl=document.createElement('button');hearEl.type='button';hearEl.className='hear';$('.look').prepend(hearEl);hearEl.addEventListener('click',()=>{const f=FS();if(f)f.setMuted(!f.muted);paintHear()})}return hearEl}
function heardDb(){if(S.at!=='data'||!O.data)return null;const g=S.d.data.scale==='garage',v=g?O.data.neighborDba:O.data.dbaHome;return isFinite(v)?{db:v,all:g?v:O.data.dbaAll,where:g?'at the neighbor\u2019s window':'at the nearest home',limit:g?M.GLIM.sound:M.LIMIT.dbaHome}:null}
function paintHear(){
 const hear=hearBtn(),off=!FS()||FS().muted,h=heardNow;hear.setAttribute('aria-pressed',String(!off));hear.classList.toggle('off',off);
 hear.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${off?'<path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="2" fill="none"/>':'<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>'}</svg><span>Sound ${off?'off':'on'}</span>${h?`<small class="${h.all<=h.limit?'ok':'no'}">${n0(h.db)} dBA</small>`:''}`;
 const say=h?`Sound ${off?'off':'on'}. You hear the data center as it sounds ${h.where}: ${n0(h.db)} dBA${h.all>h.db+.5?`, and about ${n0(h.all)} with the generators running`:''}. Limit ${h.limit}, day and night. Quieter fans, a wall or more distance turn it down.`:`Sound ${off?'off':'on'}`;
 hear.setAttribute('aria-label',say);hear.title=say}
function heardUpdate(){heardNow=heardDb();FS()?.heard(heardNow?heardNow.db:null);paintHear()}
addEventListener('load',()=>{FS()?.onChange?.(paintHear);heardUpdate()});
function go(k,quiet){
 stopYear();endLesson();S.at=k;S.part=S.call=S.mark=null;showPart();const all=wide(k);$('.tabs').hidden=all;$('.layers').hidden=all;$('#p-all').hidden=!all;for(const n of ['design','test','calls'])$('#p-'+n).hidden=all||n!==S.tab;view.dataset.still=k;
 setLayer('all');if(all){everything();$('.pages').scrollTop=0;update(true)}else tab(S.tab);if(!quiet)try{history.replaceState(null,'','#'+k)}catch{}
 inSight();scene?.go(k,!!quiet);hush(k)}
/** On a phone the buildings are in a row that scrolls. Bring the chosen one to the middle of it. */
function inSight(){const b=$(`.sites [data-go="${S.at}"]`),row=b?.parentNode;if(!row||row.scrollWidth<=row.clientWidth)return;const a=b.getBoundingClientRect(),r=row.getBoundingClientRect();row.scrollLeft+=a.left-r.left-(r.width-a.width)/2}
$('.layers').innerHTML=LAYERS.map(([k,n,c])=>`<button type="button" data-layer="${k}" aria-pressed="${k==='all'}"><i style="background:${c}"></i>${n}</button>`).join('');
$('.layers').addEventListener('click',e=>{const b=e.target.closest('[data-layer]');if(b){setLayer(b.dataset.layer);update()}});
{const pk=KEYS.filter(k=>M.GROUP[k]==='park');if(pk.length){const g=document.createElement('div');g.className='sites';g.setAttribute('role','group');g.setAttribute('aria-label','Industrial park');
 g.innerHTML=`<button type="button" data-go="park"><b>Industrial park</b><span>Zoom out</span></button>`+pk.map(k=>`<button type="button" data-go="${k}"><b>${esc(X.B[k].short||X.B[k].name)}</b><span></span></button>`).join('');$('.sites').after(g)}}
$('.top').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
$('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)});
$('.tabs').addEventListener('keydown',e=>{const list=$$('[role=tab]'),i=list.indexOf(document.activeElement),j={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:list.length-1}[e.key];if(i<0||j===undefined)return;const b=list[(j+list.length)%list.length];e.preventDefault();tab(b.dataset.tab);b.focus()});
$('.look').addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.look;if(a==='in')scene?.zoom(.78);if(a==='out')scene?.zoom(1.28);if(a==='fit')scene?.refit();if(a==='hold'){const b=$('[data-look=hold]'),on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Play the motion':'Pause the motion');scene?.hold(on)}});
$('.pages').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const k=S.at,a=b.dataset;
 if(a.go2){S.tab='design';go(a.go2);$(`[data-go="${a.go2}"]`).focus({preventScroll:true})}
 if(a.act==='test'||a.act==='design'){tab(a.act);$('#tab-'+a.act).focus({preventScroll:true})}
 if(a.act==='reset'){S.d[k]=copy(M.START[k]);save();tab('design');later();$('#tab-design').focus({preventScroll:true})}
 if(a.act==='link'){const url=location.href.split('#')[0]+'#'+k+'?'+new URLSearchParams(linkOf(k)),say=$('.done');try{await navigator.clipboard.writeText(url);say.textContent='Copied. Anyone who opens it sees this design.'}catch{say.innerHTML=`Copy this: <input readonly aria-label="Link to this design" value="${esc(url)}">`;$('input',say).select()}}
 if(a.part){S.part=null;const {r,r2}=lists(k),id=real(a.part);S.mark=[...r,...(r2||[])].find(t=>real(t.part)===id&&!t.ok)?id:null;open(a.part)}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&S.part)$('.x',card)?.click()});
// go() writes a short address. The full one goes back, because what opens a call, a machine or a walk still has to read it.
addEventListener('hashchange',()=>{const a=address(),full=location.hash;if(!a.k)return;if(a.d){S.d[a.k]=clean(a.k,a.d);save()}go(a.k);if(full.includes('?'))try{history.replaceState(null,'',full)}catch{}if(a.lesson)lesson(a.lesson)});

/* ---------- weather ---------- */
let yr=0;
const yearSpan=()=>{if(S.at!=='data')return[10,94];const C=M.climOf(M.fill(S.d.data));return[Math.max(0,Math.round(C.cold)),Math.min(110,Math.round(C.hot))]};
function stopYear(){if(yr)cancelAnimationFrame(yr);yr=0;$('.year').textContent='Run a year'}
temp.addEventListener('input',()=>{stopYear();S.T=+temp.value;later();if(wide(S.at))for(const k of KEYS)if(inGroup(k))run(k)});
$('.year').addEventListener('click',()=>{
 if(yr)return stopYear();if(calm.matches){const [lo,hi]=yearSpan();S.T=S.T>50?lo:S.at==='data'?hi:95;update(wide(S.at));return}
 $('.year').textContent='Stop';const t0=performance.now(),from=S.T;let seen=null;
 // The data center has a place: its year runs from that place's cold design day to its hot one. The others keep 10 to 94°F.
 const [lo,hi]=yearSpan();
 (function step(now){const u=(now-t0)/11000;if(u>=1){S.T=from;stopYear();update();return}const t=Math.round((lo+hi)/2-(hi-lo)/2*Math.cos(u*2*Math.PI));if(t!==seen){seen=t;S.T=t;update(wide(S.at))}yr=requestAnimationFrame(step)})(t0)});

load();go(S.at,true);update(true);inSight();{const a=address();if(a.lesson)lesson(a.lesson)}
/* ---------- step inside (system/inside/) ---------- */
/** Change the design from inside a building, the same way the controls on the page do. */
function set(k,p){if(S.call)tab('design');Object.assign(S.d[k],p);S.d[k]=clean(k,S.d[k]);save();if(S.tab==='design'&&k===S.at)controls();update()}
window.Frostline={S,O,scene,go,tab,setLayer,update,open,now,set,weather(t){stopYear();S.T=Math.max(+temp.min,Math.min(+temp.max,Math.round(t)));temp.value=S.T;update(wide(S.at))}};
$('.in-door').addEventListener('click',()=>window.Inside.open(S.at));doorway();
const walkIn=()=>{const q=window.Inside&&window.Inside.asked(),d=/^#data\?(?:.*&)?deeper=([\w-]*)/.exec(location.hash);if(q)window.Inside.open(q.kind,q.stop,q.deeper);else if(d&&S.at==='data')read(d[1])};

/* ---------- go deeper: the research behind the data center, beside the model (system/deeper.js) ---------- */
/** The part of the building each chapter is about, as one of the layers on the left. */
const ABOUT={bills:'power',grid:'power',fire:'power',water:'water',drywet:'water',air:'equip',refrigerant:'refrig',heat:'heat'};
function read(key){
 const was=S.layer;tryNote();window.Deeper?.open(key||null,{host:$('.app'),onshow(q){const l=ABOUT[q.key]||'all';if(S.at==='data'&&l!==S.layer){setLayer(l);update()}said('?deeper='+q.key)},ontry:tryHere,onclose(){if(S.at==='data'){setLayer(was);update()}said('')}})}
const said=q=>{if(S.at==='data'&&!window.Inside?.inside)try{history.replaceState(null,'','#data'+q)}catch{}};
/** "Try it" in a chapter: show the settings it talks about, and keep its sentence in sight until the reader is done with it. */
function tryHere(ids,key){
 const c=window.DEEPER.chapters.find(c=>c.key===key);window.Deeper.now?.close();tab('design');tryNote(c);const find=id=>$(`#p-design [name="${id}"]`),rows=ids.map(find).filter(Boolean),block=e=>e.closest('fieldset,.slide,label')||e;if(!rows.length)return;
 const glow=()=>{for(const id of ids){const e=find(id);if(e){const b=block(e);b.classList.remove('glow');void b.offsetWidth;b.classList.add('glow')}}};
 block(rows[0]).scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});(rows[0].type==='radio'&&$(`#p-design [name="${ids[0]}"]:checked`)||rows[0]).focus({preventScroll:true});glow()}
function tryNote(c){
 let e=$('.trynote');if(!c){e?.remove();return}if(!e){e=document.createElement('div');e.className='trynote';e.setAttribute('role','region');e.setAttribute('aria-label','Try it');$('.pages').before(e)}
 e.innerHTML=`<p aria-live="polite">${esc(c.tryText)}</p><button type="button" class="back">Back to the chapter</button><button type="button" class="x" aria-label="Close">&times;</button>`;e.querySelector('.back').onclick=()=>read(c.key);e.querySelector('.x').onclick=()=>{tryNote();$('.go-deep').focus({preventScroll:true})}}
function leaveReading(){if($('.trynote'))tryNote();if(window.Deeper?.now&&!window.Inside?.inside)window.Deeper.now.close()}
$('.go-deep').addEventListener('click',()=>read());
walkIn();addEventListener('hashchange',walkIn);
/** #house?call=filter opens one service call, so a teacher can send a class to it. */
const callIn=()=>{const [,k,id]=/^#(\w+)\?call=(\w+)$/.exec(location.hash)||[];if(!id||S.at!==k)return;tab('calls');$('#p-calls .plain')?.click();$(`#p-calls [data-call="${id}"]`)?.click()};
callIn();addEventListener('hashchange',callIn);
/** #house?part=furnace opens the card of one machine, so the search can land on it. The design stays as it is.
    A machine this design does not have yet (a solar field, say) shows the setting that adds it. */
const ADDS={cdu:'liquid',solar:'solar',battery:'store',wall:'wall',heatmain:'reuse',wells:'reject',hepa:'peh'};
const partIn=()=>{
 const [,k,id]=/^#(\w+)\?part=([\w-]+)$/.exec(location.hash)||[];if(!id||S.at!==k||!X.B[k]?.parts[id])return;tab('design');
 const pin=scene?.B[k]?.pins.find(p=>p[0]===real(id)),e=pin&&!pin[1]()&&$(`#p-design [name="${ADDS[id]}"]`);
 if(e){const b=e.type==='radio'&&e.closest('fieldset,[role=radiogroup],.pick')||e.closest('.slide,label')||e;b.scrollIntoView({block:'center'});b.classList.add('glow');($(`#p-design [name="${ADDS[id]}"]:checked`)||e).focus({preventScroll:true})}else if(S.part!==real(id))open(id)};
partIn();addEventListener('hashchange',partIn);
})();
