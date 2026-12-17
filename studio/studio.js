/* Lab Design Studio. Student work, checks, instructor setup and review. Nothing leaves this device unless you save or share it. */
(function(){
'use strict';
const E=StudioEngine,D=STUDIO_DATA,{Plan,still,symbol,badge,isBadge,inches,BADGE}=StudioPlan;
E.setCatalog(D.catalog);
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s===undefined||s===null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='frostline-studio-1',phone=matchMedia('(max-width:900px)');
const STATUS={fail:['!','Fix this'],warn:['!','Needs attention'],note:['i','Note'],pass:['✓','Passes'],judge:['?','Your call'],na:['–','Not used yet']};
const KIND={verified:'Checked against the source on '+D.packs['safety-hvac'].verified,design:D.packs['safety-hvac'].status_key.design,guidance:D.packs['safety-hvac'].status_key.guidance};
/** Pieces that also count as a correct flag when the rule itself names something else. */
const ALSO={'eyewash-travel':['eyewash'],'extinguisher-class-a':['extinguisher'],'extinguisher-class-b':['extinguisher'],'extinguisher-class-c':['extinguisher'],'refrigerant-recovery':['recovery'],'electrical-working-space':['panel'],'alarms-visible':['alarm'],'accessible-share':['station']};

// ---------- reading work from this browser, a file or a link ----------
const num=(v,a,b,d)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},txt=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function cleanRoom(r={}){const half=v=>Math.round(v*2)/2;return{w:half(num(r.w,20,200,80)),d:half(num(r.d,20,200,70)),h:half(num(r.h,8,40,12)),cfm:Math.round(num(r.cfm,0,200000,0))}}
let next=1;
function cleanItems(list,room){
 return(Array.isArray(list)?list:[]).slice(0,240).filter(a=>Array.isArray(a)&&D.catalog.some(c=>c.id===a[0])).map(a=>{
  const c=D.catalog.find(c=>c.id===a[0]),o={};for(const k of c.options||[]){const v=a[4]&&a[4][k.key];if(k.choices.some(q=>q.v===v))o[k.key]=v}
  return E.settle({id:'p'+next++,t:c.id,x:num(a[1],0,200,5),y:num(a[2],0,200,5),r:[0,90,180,270].includes(a[3])?a[3]:0,o,lock:!!a[5]},room)
 })
}
const pack=items=>items.map(i=>{const a=[i.t,i.x,i.y,i.r];if(Object.keys(i.o).length||i.lock)a.push(i.o);if(i.lock)a.push(1);return a});
function cleanChallenge(c={}){
 const room=cleanRoom(c.room);
 return{id:/^c-[a-z0-9]{4,12}$/.test(c.id)?c.id:'c-'+Math.random().toString(36).slice(2,8),custom:true,title:txt(c.title,80)||'Untitled challenge',level:txt(c.level,40)||'From your instructor',time:txt(c.time,40),brief:txt(c.brief,1200),objective:txt(c.objective,600),
  goals:(Array.isArray(c.goals)?c.goals:[]).slice(0,20).filter(g=>D.catalog.some(q=>q.id===g.t)).map(g=>({t:g.t,min:Math.round(num(g.min,1,60,1)),label:txt(g.label,60)||D.catalog.find(q=>q.id===g.t).name})),
  packs:['safety-hvac','access'].filter(p=>(c.packs||[]).includes(p)),hints:(Array.isArray(c.hints)?c.hints:[]).slice(0,8).map(h=>txt(h,300)).filter(Boolean),
  prompts:{analysis:txt(c.prompts&&c.prompts.analysis,400)||D.challenges[3].prompts.analysis,process:txt(c.prompts&&c.prompts.process,400)||D.challenges[3].prompts.process},find:c.find?Math.round(num(c.find,1,20,1)):0,base:{room,items:pack(cleanItems(c.items,room))}}
}
const b64=s=>{const b=new TextEncoder().encode(s);let t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const un64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
let store={work:{},custom:{},name:''};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.work)store={work:s.work,custom:s.custom||{},name:txt(s.name,80),last:s.last,seen:s.seen}}catch(e){}
const save=()=>{if(review)return;store.last=C.id;store.work[C.id]={room:S.room,items:pack(S.items),flags:S.items.map((i,n)=>flags.has(i.id)?n:-1).filter(n=>n>=0),analysis:W.analysis,process:W.process,log:W.log,done:W.done,at:Date.now()};try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}};
const challenge=id=>{const c=D.challenges.find(c=>c.id===id);if(c)return{...c,base:D.layouts[c.layout]};return store.custom[id]&&cleanChallenge({...store.custom[id],id,room:store.custom[id].base.room,items:store.custom[id].base.items})};

// ---------- state ----------
let C=null,S=null,W=null,R=null,stale=false,openId=null,flags=new Set,sel=null,marks=[],bad=[],clear=false,past=[],at=0,tab='brief',mode='plan',teach=false,review=null,eyeMode='orbit',view=null,forced=false;
const item=id=>S.items.find(i=>i.id===id),names=()=>plan.names(),readOnly=()=>!!review;
const say=t=>{$('#say').textContent='';setTimeout(()=>$('#say').textContent=t,30)};
let toastT;const toast=t=>{let n=$('.toast');if(!n){n=document.createElement('div');n.className='toast';n.setAttribute('role','status');document.body.append(n)}n.textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>n.remove(),3400)};
const snap=()=>JSON.stringify({room:S.room,items:S.items});
function open(id,keep){
 const c=challenge(id)||challenge('sandbox'),w=keep===false?null:store.work[c.id];C=c;teach=false;review=null;
 const room=cleanRoom(w?w.room:c.base.room);S={room,items:cleanItems(w?w.items:c.base.items,room)};
 W={analysis:txt(w&&w.analysis,6000),process:txt(w&&w.process,6000),log:w&&Array.isArray(w.log)?w.log.slice(-40):[],done:!!(w&&w.done)};
 flags=new Set((w&&w.flags||[]).map(n=>S.items[n]&&S.items[n].id).filter(Boolean));R=null;stale=false;forced=false;sel=null;marks=[];bad=[];openId=null;past=[snap()];at=0;
 save();$('#title').textContent=C.title;document.title=C.title+' | Lab Design Studio';setTab('brief');plan.fit();if(view)view.refresh();paint()
}
function commit(msg){
 if(R)stale=true;marks=[];bad=[];openId=null;W.done=false;past=past.slice(0,at+1);past.push(snap());if(past.length>90)past.shift();at=past.length-1;save();paint();if(view)view.refresh();if(msg)say(msg)
}
function travel(n){if(at+n<0||at+n>=past.length||readOnly())return;at+=n;const s=JSON.parse(past[at]);S.room=s.room;S.items=s.items;if(!item(sel))sel=null;if(R)stale=true;marks=[];bad=[];openId=null;save();paint();if(view)view.refresh();say(n<0?'Undone':'Redone')}
function select(id,quiet){
 if(sel===id&&!marks.length)return;sel=id;marks=[];bad=[];openId=null;
 if(id&&!quiet&&tab!=='piece'&&!teach)setTab('piece');else if(tab==='piece'||tab==='results')pane();
 plan.draw();if(view)view.mark();if(id)say(names()[id]+' selected')
}
function setTab(t){tab=t;$('#app').dataset.tab=t;for(const b of $$('.tabs button'))b.setAttribute('aria-selected',b.dataset.tab===t);$('.panes').scrollTop=0;pane()}
function paint(){plan.draw();pane();bar();}
function bar(){
 $('#undo').disabled=at<1||readOnly();$('#redo').disabled=at>=past.length-1||readOnly();
 const n=R?R.counts.fail+R.counts.warn+R.counts.note:0,t=$('.tabs [data-tab=results]');t.innerHTML='Results'+(R&&!stale?(n?`<i>${n}</i>`:'<i class="ok">✓</i>'):'');
 $('.tabs [data-tab=setup]').hidden=!teach;$('.tabs [data-tab=review]').hidden=!review;$('.tabs [data-tab=turnin]').hidden=teach||!!review;
 const b=$('.banner');b.hidden=!(teach||review);if(!b.hidden)b.firstElementChild.textContent=review?`Reviewing ${review.name||'a student'}’s lab`:'Setting up a challenge';
 $('#check').textContent=C.find&&!R?'Compare with the check':'Check the lab'
}

// ---------- editing ----------
function spot(t){
 const it={id:'p'+next++,t,x:0,y:0,r:0,o:{},lock:false},d=E.def(it),[vx,vy]=plan.center(),solids=S.items.filter(i=>E.solid(i)||i.t==='door').map(E.rect);let best=null;
 const try_=(x,y,m)=>{const q={...it,x,y};E.settle(q,S.room);const r=E.rect(q),z={x0:r.x0-m,y0:r.y0-m,x1:r.x1+m,y1:r.y1+m};if(solids.some(s=>E.hits(z,s)))return;const k=Math.hypot(q.x-vx,q.y-vy);if(!best||k<best.k)best={k,q}};
 if(d.wall){for(let i=2;i<S.room.w-1;i+=1){try_(i,0,.5);try_(i,S.room.d,.5)}for(let j=2;j<S.room.d-1;j+=1){try_(0,j,.5);try_(S.room.w,j,.5)}if(!best)try_(vx,0,0)}
 else for(const m of [3,1,0]){for(let x=2;x<S.room.w;x+=1)for(let y=2;y<S.room.d;y+=1)try_(x,y,m);if(best)break}
 return best?best.q:E.settle({...it,x:vx,y:vy},S.room)
}
function add(t,x,y){if(readOnly())return;const it=x===undefined?spot(t):E.settle({id:'p'+next++,t,x,y,r:0,o:{},lock:false},S.room);S.items.push(it);sel=it.id;commit();if(!phone.matches)setTab(teach?'setup':'piece');if(teach)setTab('piece');say(names()[it.id]+' added');return it}
function turn(it,n=90){if(E.def(it).wall){toast('Wall pieces always face the room.');return}it.r=(it.r+n+360)%360;E.settle(it,S.room);commit(`${names()[it.id]} turned`)}
function drop(it){const n=names()[it.id];S.items=S.items.filter(i=>i!==it);flags.delete(it.id);sel=null;commit(n+' removed')}
function copy(it){const n={...it,id:'p'+next++,o:{...it.o},lock:false},[w,d]=E.size(it);n.x+=w+3;if(n.x+w/2>S.room.w){n.x=it.x;n.y+=d+3}E.settle(n,S.room);S.items.push(n);sel=n.id;commit(names()[n.id]+' added')}
const can=it=>it&&!readOnly()&&(teach||!it.lock);
function flag(it){if(flags.has(it.id))flags.delete(it.id);else flags.add(it.id);save();plan.draw();pane();say(names()[it.id]+(flags.has(it.id)?' flagged':' flag removed'))}
const app={
 layout:()=>S,item,locked:readOnly,state:()=>({sel,bad,marks,clear,flags:C.find?[...flags]:[]}),select,
 hover:(x,y)=>{const i=x>=0&&y>=0&&x<=S.room.w&&y<=S.room.d;$('.where').textContent=i?`${x.toFixed(1)} ft across · ${y.toFixed(1)} ft down`:''},
 dragging(){if(marks.length){marks=[];bad=[]}},
 moved(it){commit(`${names()[it.id]} moved. ${inches(it.x)} from the west wall, ${inches(it.y)} from the north wall.`)},
 key(e,it){
  const k=e.key,big=e.shiftKey?5:.5,mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];
  if(k==='Escape'){select(null);return true}
  if(C.find&&(k==='f'||k==='F')){flag(it);return true}
  if(!can(it))return!!mv;
  if(mv){it.x+=mv[0]*big;it.y+=mv[1]*big;E.settle(it,S.room);app.moved(it);plan.focus(it.id);return true}
  if(k==='r'||k==='R'){turn(it);plan.focus(it.id);return true}
  if(k==='Delete'||k==='Backspace'){drop(it);return true}
  if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='d'){copy(it);plan.focus(sel);return true}
  return false
 }
};
const plan=Plan($('#plan'),app);
Object.assign(plan.pad,phone.matches?{t:44,b:44}:{t:40,b:44});app.pad=()=>phone.matches?{l:0,r:0,t:40,b:44}:{l:10,r:10,t:48,b:54};

// ---------- checking ----------
const packs=()=>C.packs.map(p=>D.packs[p]);
function compare(){
 const found=[],missed=[],used=new Set;
 for(const r of R.results.filter(r=>['fail','warn','note'].includes(r.status))){
  const hit=[...flags].filter(id=>{const i=item(id);return i&&(r.items.includes(id)||(ALSO[r.id]||[]).includes(i.t))});
  hit.forEach(h=>used.add(h));(hit.length?found:missed).push(r)
 }
 return{found,missed,extra:[...flags].filter(id=>!used.has(id)&&item(id))}
}
function check(){
 if(C.find&&!flags.size&&!forced&&!R&&!review){setTab('results');return}
 const b=$('#check');b.classList.add('busy');b.textContent='Checking';
 setTimeout(()=>{
  R=E.check(S,packs(),C.goals);stale=false;marks=[];bad=[];openId=null;const open=R.results.filter(r=>['fail','warn','note'].includes(r.status)).map(r=>r.id);
  if(!review){W.done=R.done;W.log.push({n:(W.log.length?W.log[W.log.length-1].n:0)+1,open,pass:R.counts.pass,...(C.find?{flags:flags.size,found:compare().found.length}:{})});W.log=W.log.slice(-40);save()}
  b.classList.remove('busy');setTab('results');bar();plan.draw();if(view)view.mark();
  say(open.length?`${open.length} to fix. ${R.counts.pass} pass.`:`Every rule passes.`)
 },30)
}
function finding(r){
 const on=openId===r.id,s=STATUS[r.status],u=r.rule;
 return`<li class="find ${r.status==='note'?'note_':r.status}${on?' open':''}"><button type="button" data-find="${r.id}" aria-expanded="${on}"><i class="mk" aria-hidden="true">${s[0]}</i><span class="sr">${s[1]}: </span><span style="margin:0"><b>${esc(r.title)}</b><span>${esc(r.msg)}</span></span></button>${on?`<div class="body"><p>${esc(r.why)}</p>${u&&u.original_design?`<p>In the original lab design: ${esc(u.original_design)}</p>`:''}${u&&u.source.note?`<p>${esc(u.source.note)}</p>`:''}${u?`<cite>${u.source.url?`<a href="${esc(u.source.url)}" target="_blank" rel="noopener">${esc(u.source.cite)}</a>`:esc(u.source.cite)}<br>${esc(KIND[u.status])}</cite>`:''}</div>`:''}</li>`
}
function results(){
 if(!R)return C.find&&!flags.size&&!review?`<h1>Flag first, then compare</h1><p class="meta">Select a piece on the plan and choose Flag this piece. When you have your list, compare it with the check.</p><button class="ghost" data-do="force">Check without flags</button>`
  :`<h1>Nothing checked yet</h1><p class="meta">Run the check when you want feedback. It measures walking routes, clearances and equipment against ${C.packs.length?packs().reduce((n,p)=>n+p.rules.length,0):0} rules.</p><button class="go" data-do="check">${C.find?'Compare with the check':'Check the lab'}</button>${C.find?`<p class="small" style="margin-top:12px">${flags.size} ${flags.size===1?'piece':'pieces'} flagged.</p>`:''}`;
 const by=s=>R.results.filter(r=>r.status===s),fix=[...by('fail'),...by('warn'),...by('note')],ok=by('pass'),na=by('na'),judge=by('judge'),short=R.goals.filter(g=>!g.ok);let h='';
 if(stale)h+=`<div class="note" style="margin:0 0 14px">You changed the room since this check.<div class="btns" style="margin-top:8px"><button class="go" data-do="check">Check again</button></div></div>`;
 if(C.find){const c=compare(),t=c.found.length+c.missed.length;h+=`<div class="sum ${c.missed.length?'bad':'ok'}"><b>${c.found.length} of ${t}</b> found</div><p class="meta">${c.extra.length?`${c.extra.length===1?'One flag':c.extra.length+' flags'} did not match a rule: ${c.extra.map(i=>esc(names()[i])).join(', ')}.`:'Every flag matched a rule.'}${c.missed.length?` You missed ${c.missed.map(r=>esc(r.title.toLowerCase())).join('; ')}.`:''}</p>`}
 else h+=fix.length?`<div class="sum bad"><b>${fix.length}</b> to fix, ${ok.length} passing</div>`:`<div class="sum ok"><b>All clear</b></div><p class="meta">${ok.length} rules pass.${short.length?'':' Every goal is met.'}</p>`;
 if(short.length)h+=`<p class="note">Still needed: ${short.map(g=>`${g.min-g.have} more ${esc(g.label.toLowerCase())}`).join(', ')}.</p>`;
 if(fix.length)h+=`<ul class="finds">${fix.map(finding).join('')}</ul>`;
 if(judge.length)h+=`<p class="group">A person has to judge these</p><ul class="finds">${judge.map(finding).join('')}</ul>`;
 if(ok.length)h+=`<details class="group" ${openId&&ok.some(r=>r.id===openId)?'open':''} data-keep="ok"><summary>${ok.length} passing</summary><ul class="finds">${ok.map(finding).join('')}</ul></details>`;
 if(na.length)h+=`<details class="group" data-keep="na"><summary>${na.length} with nothing to check yet</summary><ul class="finds">${na.map(finding).join('')}</ul></details>`;
 return h+`<p class="small" style="margin-top:20px">${esc(D.packs['safety-hvac'].notice)}</p>`
}
function openFinding(id){
 const r=R.results.find(r=>r.id===id);if(openId===id){openId=null;marks=[];bad=[]}else{openId=id;sel=null;marks=stale?[]:r.marks;bad=stale||r.status==='pass'?[]:r.items;if(!stale&&(r.items.length||marks.length)&&mode==='plan')plan.show(r.items)}
 const keep=$$('[data-keep]').filter(d=>d.open).map(d=>d.dataset.keep),y=$('.panes').scrollTop;pane();for(const k of keep){const d=$(`[data-keep=${k}]`);if(d)d.open=true}$('.panes').scrollTop=y;plan.draw();if(view)view.mark();const b=$(`[data-find="${id}"]`);if(b)b.focus({preventScroll:true})
}

// ---------- panes ----------
const goalList=()=>{const have=t=>S.items.filter(i=>i.t===t).length;return C.goals.map(g=>{const n=have(g.t);return`<li class="${n>=g.min?'ok':''}"><span>${esc(g.label)}</span><b>${n} of ${g.min}</b></li>`}).join('')};
function brief(){
 const r=S.room;
 return`<h1>${esc(C.title)}</h1><p class="meta">${esc([C.level,C.time].filter(Boolean).join(' · '))}</p><p>${esc(C.brief)}</p>
 ${C.objective?`<h2>Objective</h2><p>${esc(C.objective)}</p>`:''}
 ${C.goals.length?`<h2>The room needs</h2><ul class="goals">${goalList()}</ul>`:''}
 ${C.find?`<p class="note">${flags.size} of ${C.find} flagged so far.</p>`:''}
 <h2>The room</h2><p>${r.w} × ${r.d} ft with a ${r.h} ft ceiling. ${(r.w*r.d*r.h).toLocaleString('en-US')} cubic feet of air.</p>
 <div class="field"><label for="cfm">Room exhaust fan, cubic feet per minute</label><input id="cfm" type="number" min="0" max="200000" step="500" value="${r.cfm}" ${readOnly()?'disabled':''}></div>
 ${C.hints.length?`<h2>Hints</h2>${C.hints.map((h,i)=>`<details><summary>Hint ${i+1}</summary><p>${esc(h)}</p></details>`).join('')}`:''}
 ${review||teach?'':`<div class="btns"><button class="ghost" data-do="reset">Start this one over</button></div>`}`
}
const TAGS=['from_tags','to_tags','item_tags','count_tags','a_tags','b_tags','at_tags','of_tags'];
function asks(it){
 const t=E.tags(it);if(it.t==='shutoff')t.add('station-shutoffs');
 const own={'student-supervision':['instructor','hot-work:brazing','station:modular'],'occupancy':['station:modular'],'exit-count':['exit'],'door-width':['door'],'station-shutoffs':['station:modular'],'reach-range':['control:emergency-shutoff'],'aisles-clear':['equipment:recovery-machine','station:modular'],'staff-work-areas':['staff']};
 return packs().flatMap(p=>p.rules).filter(r=>own[r.id]?own[r.id].some(x=>t.has(x)):TAGS.some(k=>(r[k]||[]).some(x=>x!=='*'&&t.has(x))))
}
function piece(){
 const it=item(sel);
 if(!it)return`<h1>Pieces in this room</h1><p class="meta">Select one here or on the plan.${readOnly()?'':' Drag to move it, or use the arrow keys.'}</p>${S.items.length?`<ul class="pieces">${S.items.map(i=>`<li><button data-pick="${i.id}">${esc(names()[i.id])}<span>${flags.has(i.id)&&C.find?'flagged':i.lock?'fixed':`${Math.round(i.x)}, ${Math.round(i.y)} ft`}</span></button></li>`).join('')}</ul>`:'<p>The room is empty. Add a piece from the list.</p>'}`;
 const d=E.def(it),p=E.props(it),ok=can(it),[w,dp]=E.size(it),q=asks(it);
 return`<h1>${esc(names()[it.id])}</h1><p class="meta">${esc(d.note||'')} ${inches(p.w)} wide, ${inches(p.d)} deep, ${inches(p.h)} tall.</p>
 ${C.find&&!teach?`<div class="btns" style="margin:0 0 6px"><button class="${flags.has(it.id)?'ghost on':'go'}" data-do="flag" ${readOnly()?'disabled':''}>${flags.has(it.id)?'Remove flag':'Flag this piece'}</button></div>`:''}
 ${!ok&&it.lock?'<p class="note">This piece is fixed in place for the challenge.</p>':''}
 <div class="pair"><div class="field"><label for="px">From west wall, ft</label><input id="px" type="number" step=".5" min="${w/2}" max="${S.room.w-w/2}" value="${it.x}" ${ok?'':'disabled'}></div><div class="field"><label for="py">From north wall, ft</label><input id="py" type="number" step=".5" min="${dp/2}" max="${S.room.d-dp/2}" value="${it.y}" ${ok?'':'disabled'}></div></div>
 <p class="small" style="margin-top:5px">Measured to the middle of the piece.</p>
 ${(d.options||[]).map(o=>{const v=E.choices(it)[o.key].v;return`<div class="field"><label for="o-${o.key}">${esc(o.label)}</label><select id="o-${o.key}" data-opt="${o.key}" ${ok?'':'disabled'}>${o.choices.map(c=>`<option value="${esc(c.v)}" ${c.v===v?'selected':''}>${esc(c.label)}</option>`).join('')}</select></div>`}).join('')}
 ${ok?`<div class="btns">${d.wall?'':'<button class="ghost" data-do="turn">Turn</button>'}<button class="ghost" data-do="copy">Duplicate</button><button class="ghost" data-do="drop">Remove</button></div>`:''}
 ${teach?`<label class="pickrow" style="margin-top:12px"><input type="checkbox" data-do="lock" ${it.lock?'checked':''}> Students cannot move this piece</label>`:''}
 ${q.length&&!C.find?`<h2>Rules that involve it</h2><ul class="ask">${q.map(r=>`<li><b>${esc(r.title)}</b><span>${esc(r.why)}</span></li>`).join('')}</ul>`:''}`
}
const ruleName=id=>{if(id==='overlap')return'pieces overlap';const r=Object.values(D.packs).flatMap(p=>p.rules).find(r=>r.id===id);return r?r.title.toLowerCase():id};
const logList=log=>log.length?`<ol class="log">${log.map(l=>`<li><b>Check ${Number(l.n)||''}</b><span>${l.flags!==undefined?`${Number(l.found)} found with ${Number(l.flags)} flags. `:''}${Array.isArray(l.open)&&l.open.length?l.open.map(o=>esc(ruleName(o))).join(', '):'Everything passed'}</span></li>`).join('')}</ol>`:'<p class="small">No checks run yet.</p>';
function turnin(){
 return`<h1>Turn it in</h1><p class="meta">Your work saves in this browser. Nothing is sent anywhere until you share the file yourself.</p>
 <div class="field"><label for="who">Your name</label><input id="who" type="text" maxlength="80" autocomplete="name" value="${esc(store.name)}"></div>
 <div class="field"><label for="ana">${esc(C.prompts.analysis)}</label><textarea id="ana" maxlength="6000">${esc(W.analysis)}</textarea></div>
 <div class="field"><label for="pro">${esc(C.prompts.process)}</label><textarea id="pro" maxlength="6000">${esc(W.process)}</textarea></div>
 <div class="btns"><button class="go" data-do="submit">Save my lab file</button><button class="ghost" data-do="print">Print or save as PDF</button></div>
 <h2>Your checks so far</h2>${logList(W.log)}
 <h2>How it is graded</h2><ul class="ask">${D.rubric.criteria.map(c=>`<li><b>${c.label}, ${c.weight} points</b><span>${c.ask}</span></li>`).join('')}</ul>`
}
const area=(k,l,v,m)=>`<div class="field"><label for="s-${k}">${l}</label><textarea id="s-${k}" data-set="${k}" maxlength="${m}">${esc(v)}</textarea></div>`;
function setup(){
 const r=S.room;
 return`<h1>Set up a challenge</h1><p class="meta">Arrange the starting room on the plan, then describe the job. Students open it from a link or a file.</p>
 <div class="field"><label for="s-title">Title</label><input id="s-title" type="text" data-set="title" maxlength="80" value="${esc(C.title)}"></div>
 ${area('brief','Scenario',C.brief,1200)}${area('objective','Objective',C.objective,600)}
 <h2>Room</h2><div class="four">${[['w','Width, ft'],['d','Depth, ft'],['h','Ceiling, ft'],['cfm','Exhaust, cfm']].map(([k,l])=>`<div class="field" style="margin:0"><label for="s-${k}">${l}</label><input id="s-${k}" type="number" data-room="${k}" step="${k==='cfm'?500:k==='h'?1:5}" value="${r[k]}"></div>`).join('')}</div>
 <h2>Rules to check</h2>${['safety-hvac','access'].map(p=>`<label class="pickrow"><input type="checkbox" data-pack="${p}" ${C.packs.includes(p)?'checked':''}> ${D.packs[p].title}, ${D.packs[p].rules.length} rules</label>`).join('')}
 <label class="pickrow"><input type="checkbox" data-do="find" ${C.find?'checked':''}> Students flag problems before they see the check</label>
 <h2>The room needs</h2><div class="goals">${C.goals.map((g,i)=>`<div class="pair" style="grid-template-columns:1fr 70px auto"><select aria-label="Piece" data-goal="${i}">${D.catalog.map(c=>`<option value="${c.id}" ${c.id===g.t?'selected':''}>${esc(c.name)}</option>`).join('')}</select><input type="number" aria-label="How many" min="1" max="60" data-min="${i}" value="${g.min}"><button class="ghost icon" data-cut="${i}" aria-label="Remove this goal">×</button></div>`).join('')}</div><div class="btns" style="margin-top:8px"><button class="ghost" data-do="goal">Add a goal</button></div>
 ${area('hints','Hints, one per line',C.hints.join('\n'),2400)}${area('analysis','Analysis question',C.prompts.analysis,400)}${area('process','Process question',C.prompts.process,400)}
 <div class="btns"><button class="go" data-do="link">Copy student link</button><button class="ghost" data-do="savech">Save challenge file</button><button class="ghost" data-do="try">Try it as a student</button></div>
 <p class="small" style="margin-top:10px">The link holds the whole challenge. It does not need an account or a server.</p>`
}
const total=()=>{const s=review.scores;return D.rubric.criteria.every(c=>s[c.id])?Math.round(D.rubric.criteria.reduce((n,c)=>n+c.weight*s[c.id]/4,0)):null};
function reviewing(){
 const t=total();
 return`<h1>${esc(review.name||'No name given')}</h1><p class="meta">${esc(C.title)}${review.date?' · '+esc(review.date):''}</p>
 <h2>${esc(C.prompts.analysis)}</h2><p style="white-space:pre-wrap">${esc(review.analysis)||'<span class="small">No answer.</span>'}</p>
 <h2>${esc(C.prompts.process)}</h2><p style="white-space:pre-wrap">${esc(review.process)||'<span class="small">No answer.</span>'}</p>
 <h2>Checks they ran</h2>${logList(review.log)}
 <h2>Score</h2>${D.rubric.criteria.map(c=>`<fieldset class="rub"><legend><span>${c.label}</span><span>${c.weight} points</span></legend><p class="small">${c.ask}</p><div class="lv">${D.rubric.levels.map(l=>`<label class="pickrow" style="padding:2px 0"><input type="radio" name="r-${c.id}" data-score="${c.id}" value="${l.v}" ${review.scores[c.id]===l.v?'checked':''}> ${l.label}</label>`).join('')}</div></fieldset>`).join('')}
 <p class="score" aria-live="polite">${t===null?'<span class="small">Pick a level for each part to see the score.</span>':t+' of 100'}</p>
 <div class="field"><label for="fb">Comments for the student</label><textarea id="fb" maxlength="4000">${esc(review.comments)}</textarea></div>
 <div class="btns"><button class="go" data-do="print">Print or save the graded report</button><button class="ghost" data-do="savefb">Save graded file</button></div>`
}
function pane(){
 if(!C)return;const f={brief,piece,results,turnin,setup,review:reviewing,add:()=>''}[tab]||brief,host=$('#pane'),a=document.activeElement,keep=a&&host.contains(a)&&a.id;
 host.innerHTML=f();host.setAttribute('aria-labelledby','tab-'+tab);if(keep&&$('#'+keep))$('#'+keep).focus({preventScroll:true})
}

// ---------- files, links and the report ----------
function file(name,data,type='application/json'){const a=document.createElement('a');a.href=typeof data==='string'&&data.startsWith('data:')?data:URL.createObjectURL(new Blob([typeof data==='string'?data:JSON.stringify(data,null,1)],{type}));a.download=name;document.body.append(a);a.click();a.remove();if(a.href.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const slug=s=>(s||'lab').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'lab';
const portable=c=>({id:c.id,title:c.title,level:c.level,time:c.time,brief:c.brief,objective:c.objective,goals:c.goals,packs:c.packs,hints:c.hints,prompts:c.prompts,find:c.find||0});
const asChallenge=()=>({kind:'frostline-challenge',v:1,challenge:{...portable(C),room:S.room,items:pack(S.items)}});
function submission(){return{kind:'frostline-lab',v:1,name:store.name,date:new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}),challenge:{...portable(C),room:C.base.room,items:C.base.items},room:S.room,items:pack(S.items),flags:S.items.map((i,n)=>flags.has(i.id)?n:-1).filter(n=>n>=0),analysis:W.analysis,process:W.process,log:W.log}}
function openWork(o){
 if(o&&o.kind==='frostline-challenge'&&o.challenge){const c=cleanChallenge(o.challenge);store.custom[c.id]=c;open(c.id);toast('Challenge opened.');return true}
 if(o&&o.kind==='frostline-lab'&&o.challenge){
  if(!review)save();const own=D.challenges.find(c=>c.id===o.challenge.id),c=cleanChallenge(o.challenge),room=cleanRoom(o.room);C=own?{...own,base:D.layouts[own.layout]}:c;teach=false;
  S={room,items:cleanItems(o.items,room)};flags=new Set((Array.isArray(o.flags)?o.flags:[]).map(n=>S.items[n]&&S.items[n].id).filter(Boolean));
  const sc={};for(const k of D.rubric.criteria)if([1,2,3,4].includes(o.scores&&o.scores[k.id]))sc[k.id]=o.scores[k.id];
  review={name:txt(o.name,80),date:txt(o.date,60),analysis:txt(o.analysis,6000),process:txt(o.process,6000),log:Array.isArray(o.log)?o.log.slice(-40).map(l=>({n:num(l&&l.n,0,999,0),open:(Array.isArray(l&&l.open)?l.open:[]).slice(0,40).map(x=>txt(x,60)),...(l&&l.flags!==undefined?{flags:num(l.flags,0,240,0),found:num(l.found,0,40,0)}:{})})):[],scores:sc,comments:txt(o.comments,4000),raw:o};
  W={analysis:review.analysis,process:review.process,log:review.log};sel=null;marks=[];bad=[];openId=null;past=[snap()];at=0;R=E.check(S,packs(),C.goals);stale=false;$('#title').textContent=C.title;plan.fit();if(view)view.refresh();setTab('review');paint();return true
 }
 return false
}
function report(){
 const r=R&&!stale?R:E.check(S,packs(),C.goals),nm=review?review.name:store.name,g=r.results.filter(x=>x.status!=='na'),t=review&&total(),lv=v=>(D.rubric.levels.find(l=>l.v===v)||{}).label||'';
 $('#report').innerHTML=`<p class="by">Frostline Lab Design Studio</p><h1>${esc(C.title)}</h1><p>${esc(nm||'Name: ____________________')} &nbsp; ${esc(review&&review.date||new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}))}${t?` &nbsp; <b>${t} of 100</b>`:''}</p>
 ${still(S,{labels:true,width:700,badge:7,label:'Finished floor plan'})}
 <p>${S.room.w} × ${S.room.d} ft, ${S.room.h} ft ceiling, ${S.room.cfm.toLocaleString('en-US')} cfm room exhaust. ${r.counts.pass} rules pass, ${r.counts.fail+r.counts.warn+r.counts.note} open.</p>
 <div class="cols"><div><h2>${esc(C.prompts.analysis)}</h2><p class="answer">${esc(W.analysis)}</p></div><div><h2>${esc(C.prompts.process)}</h2><p class="answer">${esc(W.process)}</p></div></div>
 <h2>Score</h2><table><tr><th>Part</th><th>Points</th><th>Level</th></tr>${D.rubric.criteria.map(c=>`<tr><td><b>${c.label}.</b> ${c.ask}</td><td>${c.weight}</td><td>${review&&review.scores[c.id]?lv(review.scores[c.id]):D.rubric.levels.map(l=>'☐ '+l.label).join('<br>')}</td></tr>`).join('')}</table>${review&&review.comments?`<h2>Comments</h2><p class="answer">${esc(review.comments)}</p>`:''}
 <h2>Checks along the way</h2>${logList(W.log)}
 <h2>What the check found</h2><table><tr><th>Result</th><th>Rule</th><th>Measured</th></tr>${g.map(x=>`<tr><td>${STATUS[x.status][1]}</td><td>${esc(x.title)}</td><td>${esc(x.msg)}</td></tr>`).join('')}</table>
 <p style="margin-top:12px">${esc(D.packs['safety-hvac'].notice)}</p>`
}
async function shareLink(){
 const url=location.href.split('#')[0]+'#c='+b64(JSON.stringify(asChallenge()));
 try{await navigator.clipboard.writeText(url);toast('Link copied. Anyone who opens it gets this challenge.')}catch(e){const d=prompt('Copy this link:',url);if(d!==null)toast('Link ready to paste.')}
}
function startSetup(){
 const c=cleanChallenge({...portable(C),id:C.custom?C.id:'',title:C.custom?C.title:C.title+', my version',level:'From your instructor',room:S.room,items:pack(S.items)});
 save();store.custom[c.id]=c;open(c.id);teach=true;setTab('setup');bar();keepSetup()
}
function keepSetup(){const {base,...c}=C;store.custom[C.id]={...c,base:{room:S.room,items:pack(S.items)}};C.base=store.custom[C.id].base;save()}

// ---------- chooser ----------
function chooser(first){
 const list=[...D.challenges.map(c=>c.id),...Object.keys(store.custom)].map(id=>challenge(id)).filter(Boolean),st=c=>{const w=store.work[c.id];return!w||!(w.log||[]).length?'':w.done?'Every rule passes':`${w.log.length} ${w.log.length===1?'check':'checks'} so far`};
 $('#cards').innerHTML=list.map(c=>{const w=store.work[c.id],L=w?{room:cleanRoom(w.room),items:cleanItems(w.items,cleanRoom(w.room))}:{room:c.base.room,items:cleanItems(c.base.items,c.base.room)},s=st(c);
  return`<li class="${c.id==='inspect'?'wide':''}"><button data-open="${c.id}"><span class="pic">${still(L,{margin:3.4,width:260,badge:3.4,label:c.title+' floor plan'})}</span><span class="txt"><b>${esc(c.title)}</b><em>${esc([c.level,c.time].filter(Boolean).join(' · '))}</em><span class="desc">${esc(c.brief.split('. ').slice(0,2).join('. ').replace(/\.?$/,'.'))}</span>${s?`<span class="state">${s}</span>`:''}</span></button></li>`}).join('');
 $('#choose').showModal();$('#choose .dlg').scrollTop=0
}

// ---------- 3D ----------
function setMode(m){
 mode=m;for(const b of $$('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===m);const d=m==='3d';
 if(d&&!view){view=typeof THREE!=='undefined'&&StudioView3D($('#view'),app);if(!view){mode='plan';toast('This browser cannot show 3D. The floor plan has everything you need.');return setMode('plan')}window.studioView=view}
 $('#plan').style.display=d?'none':'';$('#view').hidden=!d;$('#eyes').hidden=!d;$('#clear').hidden=d;$('.hint3').hidden=!d;$('.where').hidden=d;if(view)view.show(d);if(d)hint();else{plan.draw()}
}
function hint(){$('.hint3').textContent=view.mode()==='orbit'?(phone.matches?'Drag to turn. Pinch to zoom.':'Drag to turn, scroll to zoom, hold Shift and drag to slide.'):(phone.matches?'Drag to look around.':'Drag to look. Arrow keys walk and turn.')}
function eyes(k){
 eyeMode=k;for(const b of $$('[data-eye]'))b.setAttribute('aria-pressed',b.dataset.eye===k);
 if(k==='orbit')view.orbit();else{const from=item(sel)||S.items.find(i=>i.t==='instructor')||S.items.find(i=>i.t==='door'&&E.has(i,'entry'));view.stand(from,k==='stand'?5.3:3.9);$('#view canvas').focus({preventScroll:true});say(`${k==='stand'?'Standing':'Seated'} view from ${from?names()[from.id]:'the room'}`)}
 hint()
}

// ---------- palette ----------
function palette(){
 const g={};for(const c of D.catalog)(g[c.group]=g[c.group]||[]).push(c);
 $('.add').innerHTML='<h2 class="sr">Add a piece</h2>'+Object.entries(g).map(([n,l])=>`<h2>${n}</h2><div class="pal">${l.map(c=>{
  const it={t:c.id,x:0,y:0,r:0,o:{}},p=E.props(it),b=isBadge(c.id),m=c.id==='door'?[-2.3,-4.2,4.6,5]:b?[-11,-11,22,22]:[-p.w/2-.9,-p.d/2-1.3,p.w+1.8,p.d+2.6],s=Math.max(m[2],m[3]*44/34,b?0:5.5);
  return`<button type="button" data-add="${c.id}" title="${esc(c.note||'')}"><svg class="plan" viewBox="${m[0]-(s-m[2])/2} ${m[1]-(s*34/44-m[3])/2} ${s} ${s*34/44}" aria-hidden="true">${b?`<g class="badge b-${c.id}"><circle r="9"/>${BADGE[c.id]}</g>`:symbol(it)}</svg>${esc(c.name)}</button>`}).join('')}</div>`).join('')
}
let pull=null;
$('.add').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-add]');if(b&&e.pointerType==='mouse'&&e.button===0)pull={t:b.dataset.add,x:e.clientX,y:e.clientY,it:null}});
addEventListener('pointermove',e=>{
 if(!pull||readOnly())return;if(!pull.it&&Math.hypot(e.clientX-pull.x,e.clientY-pull.y)<7)return;
 const over=document.elementFromPoint(e.clientX,e.clientY);if(mode!=='plan'||!over||!over.closest('#plan')){if(pull.it){S.items=S.items.filter(i=>i!==pull.it);pull.it=null;pull.out=true;plan.draw()}return}
 const [x,y]=plan.toFt(e.clientX,e.clientY);if(!pull.it){pull.it={id:'p'+next++,t:pull.t,x,y,r:0,o:{},lock:false};S.items.push(pull.it);sel=pull.it.id}Object.assign(pull.it,{x,y});E.settle(pull.it,S.room);plan.draw()
});
addEventListener('pointerup',()=>{if(pull&&pull.it){sel=pull.it.id;commit(names()[sel]+' added');setTab('piece');pull=null;skipClick=true;setTimeout(()=>skipClick=false,50)}else pull=null});
let skipClick=false;

// ---------- events ----------
const act={
 check,force(){forced=true;check()},turn:()=>turn(item(sel)),copy:()=>copy(item(sel)),drop:()=>drop(item(sel)),flag:()=>flag(item(sel)),
 reset(){if(confirm('Start this challenge over? Your layout, flags and answers for it will be cleared.')){delete store.work[C.id];open(C.id,false)}},
 submit(){save();file(`${slug(store.name)}-${slug(C.title)}.json`,submission());toast('Saved. Send that file to your instructor.')},
 print(){report();window.print()},
 goal(){C.goals.push({t:'station',min:1,label:'Team workstation'});keepSetup();pane()},link:()=>{keepSetup();shareLink()},savech(){keepSetup();file(slug(C.title)+'.challenge.json',asChallenge())},
 try(){keepSetup();delete store.work[C.id];open(C.id,false)},
 savefb(){file(`${slug(review.name)}-graded.json`,{...review.raw,scores:review.scores,comments:review.comments,total:total()})},
 leave(){if(review){review=null;open(store.last||'sandbox')}else{keepSetup();teach=false;setTab('brief');bar()}},
 setup:startSetup,openfile:()=>$('#file').click(),picture(){const was=mode;setMode('3d');if(!view)return;const u=view.shot(2000,1300,{cam:eyeMode==='orbit'?{}:undefined});file(slug(C.title)+'.png',u);if(was!=='3d')setMode(was)},
 choose:()=>chooser()
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-do]');const menu=$('.menuList');if(!e.target.closest('.menu')||(b&&b.closest('.menuList')))closeMenu();
 if(!b)return;const d=b.dataset;
 if(b.id==='menuBtn'){const o=menu.hidden;menu.hidden=!o;b.setAttribute('aria-expanded',o);if(o)menu.querySelector('button').focus();return}
 if(d.do&&b.tagName==='BUTTON'&&act[d.do])return act[d.do]();
 if(d.tab)return setTab(d.tab);if(d.find)return openFinding(d.find);if(d.pick){select(d.pick);plan.show([d.pick]);return}
 if(d.add){if(!skipClick)add(d.add);return}if(d.mode)return setMode(d.mode);if(d.eye)return eyes(d.eye);
 if(d.open){$('#choose').close();open(d.open);return}if(d.cut){C.goals.splice(+d.cut,1);keepSetup();pane()}
});
const closeMenu=()=>{$('.menuList').hidden=true;$('#menuBtn').setAttribute('aria-expanded','false')};
$('#undo').onclick=()=>travel(-1);$('#redo').onclick=()=>travel(1);$('#check').onclick=check;$('#pick').onclick=()=>chooser();
$('#zin').onclick=()=>mode==='plan'?plan.zoom(1.3):view.zoom(1.25);$('#zout').onclick=()=>mode==='plan'?plan.zoom(1/1.3):view.zoom(.8);$('#fit').onclick=()=>mode==='plan'?plan.fit():eyes('orbit');
$('#clear').onclick=e=>{clear=!clear;e.currentTarget.setAttribute('aria-pressed',clear);e.currentTarget.classList.toggle('on',clear);plan.draw()};
$('#closeChoose').onclick=()=>$('#choose').close();
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>4e6||!openWork(JSON.parse(await f.text())))throw 0}catch(x){toast('That file is not a lab or a challenge from this studio.')}};
addEventListener('dragover',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files'))e.preventDefault()});
addEventListener('drop',async e=>{const f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;e.preventDefault();try{if(f.size>4e6||!openWork(JSON.parse(await f.text())))throw 0}catch(x){toast('That file is not a lab or a challenge from this studio.')}});
$('#pane').addEventListener('input',e=>{
 const t=e.target,d=t.dataset;
 if(t.id==='who'){store.name=t.value;save()}if(t.id==='ana'){W.analysis=t.value;save()}if(t.id==='pro'){W.process=t.value;save()}if(t.id==='fb')review.comments=t.value;
 if(d.set){const k=d.set,v=t.value;if(k==='hints')C.hints=v.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,8);else if(k==='analysis'||k==='process')C.prompts={...C.prompts,[k]:v};else C[k]=v;if(k==='title')$('#title').textContent=v;keepSetup()}
});
$('#pane').addEventListener('change',e=>{
 const t=e.target,d=t.dataset,it=item(sel);
 if((t.id==='px'||t.id==='py')&&can(it)){it[t.id==='px'?'x':'y']=num(t.value,0,200,it.x);E.settle(it,S.room);app.moved(it)}
 if(d.opt&&can(it)){it.o[d.opt]=t.value;E.settle(it,S.room);commit(names()[it.id]+' changed')}
 if(t.id==='cfm'){S.room.cfm=Math.round(num(t.value,0,200000,0));commit('Room exhaust changed')}
 if(d.do==='lock'){it.lock=t.checked;commit();keepSetup()}if(d.do==='find'){C.find=t.checked?5:0;keepSetup();bar()}
 if(d.room){S.room=cleanRoom({...S.room,[d.room]:t.value});for(const i of S.items)E.settle(i,S.room);commit();keepSetup();plan.fit()}
 if(d.pack){C.packs=['safety-hvac','access'].filter(p=>p===d.pack?t.checked:C.packs.includes(p));R=null;keepSetup();bar()}
 if(d.goal){const c=D.catalog.find(c=>c.id===t.value);C.goals[+d.goal]={...C.goals[+d.goal],t:c.id,label:c.name};keepSetup()}if(d.min){C.goals[+d.min].min=Math.round(num(t.value,1,60,1));keepSetup()}
 if(d.score){review.scores[d.score]=+t.value;pane()}
});
$('.tabs').addEventListener('keydown',e=>{const n={ArrowRight:1,ArrowLeft:-1}[e.key];if(!n)return;const l=$$('.tabs button').filter(b=>!b.hidden&&b.offsetParent),i=l.indexOf(document.activeElement),b=l[(i+n+l.length)%l.length];setTab(b.dataset.tab);b.focus();e.preventDefault()});
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('.menuList').hidden){closeMenu();$('#menuBtn').focus()}
 if((e.ctrlKey||e.metaKey)&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){const k=e.key.toLowerCase();if(k==='z'){e.preventDefault();travel(e.shiftKey?1:-1)}if(k==='y'){e.preventDefault();travel(1)}}
});
addEventListener('beforeprint',()=>{if(!$('#report').innerHTML)report()});addEventListener('afterprint',()=>$('#report').innerHTML='');
function route(){
 const h=location.hash.slice(1);
 if(h.startsWith('c=')){try{if(openWork(JSON.parse(un64(h.slice(2))))){history.replaceState(null,'',location.pathname+location.search);return true}}catch(e){}toast('That link is incomplete. Ask for it again.');return false}
 if(D.challenges.some(c=>c.id===h)){open(h);return true}return false
}
addEventListener('hashchange',route);
$('#choose').addEventListener('close',()=>{store.seen=1;save()});

palette();C=challenge('sandbox');S={room:C.base.room,items:[]};W={log:[]};
if(!route()){open(store.last&&challenge(store.last)?store.last:'sandbox');if(!store.seen)chooser(true)}
window.studio={get state(){return{C,S,W,R,flags,review,teach}},check,open,openWork,submission,asChallenge,setMode,plan,link:()=>b64(JSON.stringify(asChallenge()))}
})();
