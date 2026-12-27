/* The rig: one page deeper. After the right answer a student can pull out a second page beside the machine, and can take one more question from another angle.

   The player (rig/play.js) calls Rig.deep(P) once for each lesson that has something in src/extra/slug.json, and gets back:
     after(i)      what stands under a right answer: Go deeper, One more question, and the quiet line with the sources
     open(i)       pull the second page out        more(i,0)   the first follow-up question        close()  back to the lesson
     leave()       the student moved on: put everything away. True when the machine was left standing some other way
     check(i)      what is wrong with the page of step i, in words. tests/play.py asks
   Rig.deep.read(R) brings the same pages to life under the written lesson, where make_site.py puts them for a computer without 3D and for paper. It puts every word there again, through T(), so a translation serves both

   One step in src/extra/slug.json, by the exact title of the step. Only what is there is drawn.
     "skill":"cyc-02","src":[["kirkpatrick-2017","p. 27"]],
     "deep":{
       "title","say"                          its own title, and up to about 120 words
       "view","mark","tags","set"             how the machine stands meanwhile, the same as in a lesson's scene. Also "open", "xray", "air" and "only". It all goes back afterward, so leave out what is the same in the step
       "chart"                                see rig/chart.js
       "sum":{"title","rows":[["Head pressure","head","psig"],["Airflow",1200,"cfm","cfm"]],"eq":"(head+14.7)/(suction+14.7)","out":["Ratio","to 1",1],"note"}
                                              rows: words, a reading or a setting by name or a number, its unit, and a name for the number if the sum uses it
                                              eq:   + - * / ^ ( ) and min max sqrt round abs. It works with the numbers as they are shown, so a student who checks it gets the same answer
                                              out:  words, unit, digits after the point (-2 rounds to hundreds)
       "try":{"key":"outdoor","label":"Outdoor air","min":70,"max":115,"step":1,"unit":"°F"}
                                              one slider. The machine, the chart and the sum move together. Left out, a chart of the running system gets the outdoor air. false for none
                                              "key" is a setting of the machine. Type Rig.current.sys.state in the browser's console to see them all
                                              "set" and "try" need a machine that runs: c.sys with a state, set() and, for a chart line that says "vary", what(). Lessons about tools or tubing have none
       "job","rule"                           one to three sentences each: what a tech sees or gets wrong here, and what a code or a law says
       "src","skill"},                        its own "skill" only when the page teaches another one than the step does
     "more":[{"q","a":[],"c":1,"not":["why this is wrong","","why this is wrong"],"why","src","skill"}]
                                              the follow-up. It never counts in the lesson's score. The same goes for its "skill"
   A lesson step may also have deep:async c=>{} for something special in the picture. */
(function(root){
'use strict';
const Rig=root.Rig=root.Rig||{},T=(t,s)=>root.T?root.T(t,s):s&&typeof t==='string'?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t;

/* ---------- a small sum, worked out in the open ---------- */
const FUN={min:Math.min,max:Math.max,sqrt:Math.sqrt,round:Math.round,abs:Math.abs},SIGN={'+':' + ','-':' − ','*':' × ','/':' ÷ ',',':', ','(':'(',')':')'};
/** A small whole power stands raised, 3 as ³, also when it comes from a row of the sum. Nothing for any other. */
const high=(x,w)=>{const t=String(!x||x.fun||x.op?'':x.id?w[x.id]:x.t);return/^\d\d?$/.test(t)?t.replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]):''};
/** Read "(head+14.7)/(suction+14.7)". Gives back the names in it, run(values) for the answer and show(words) for the line with the numbers in place. Says what is wrong when it cannot be read. */
function sum(eq){
 const list=[],find=/\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z_]\w*)|([-+*/^(),]))/y,s=String(eq).trim();let m;while(find.lastIndex<s.length&&(m=find.exec(s)))list.push(m[1]?{n:+m[1],t:m[1]}:m[2]?{id:m[2]}:{op:m[3]});
 const end=list.reduce((a,x)=>a+(x.t||x.id||x.op).length,0);if(end!==s.replace(/\s+/g,'').length)throw new Error(`The sum "${eq}" has something in it that is not a number, a name or a sign.`);
 let i=0;const names=new Set,bad=what=>{throw new Error(`The sum "${eq}" ${what}.`)},op=(...o)=>o.includes(list[i]?.op)&&list[i++].op;
 const add=()=>{let a=mul();for(let o;o=op('+','-');){const l=a,r=mul(),k=o;a=v=>k==='+'?l(v)+r(v):l(v)-r(v)}return a};
 const mul=()=>{let a=neg();for(let o;o=op('*','/');){const l=a,r=neg(),k=o;a=v=>k==='*'?l(v)*r(v):l(v)/r(v)}return a};
 const neg=()=>{if(op('-')){const a=neg();return v=>-a(v)}return pow()};
 const pow=()=>{const a=one();if(op('^')){const b=neg();return v=>Math.pow(a(v),b(v))}return a};
 const one=()=>{const x=list[i++];if(!x)bad('stops too soon');if(x.op==='('){const a=add();op(')')||bad('has a ( with no )');return a}
  if(x.op)bad(`has a ${x.op} in the wrong place`);if(x.id===undefined)return()=>x.n;
  if(list[i]?.op==='('){const f=FUN[x.id]||bad(`uses ${x.id}(), which it does not know`);i++;const a=[add()];while(op(','))a.push(add());op(')')||bad('has a ( with no )');x.fun=true;return v=>f(...a.map(q=>q(v)))}
  names.add(x.id);return v=>+v[x.id]};
 const run=add();if(i<list.length)bad('goes on after its end');
 return{names:[...names],run,show:w=>list.map((x,k)=>x.op==='^'?high(list[k+1],w)||'^':x.op==='-'&&(!k||list[k-1].op&&list[k-1].op!==')')?'−':x.op?SIGN[x.op]:x.fun?(x.id==='sqrt'?'√':x.id):list[k-1]?.op==='^'&&high(x,w)?'':x.id?w[x.id]??x.id:x.t).join('')}}

/* ---------- what moves on a page: a chart, a slider and a sum ---------- */
let knobs=0;
/** A reading as a number. Some lessons write theirs out, as in "23,900". */
const plain=v=>typeof v==='string'?parseFloat(v.replace(/,/g,'').replace('−','-')):v;
/** Q: h makes an element, num writes a number, S() is the machine, reading(k,n) one reading by name, high the room for a chart, ms how long a change takes. */
const moving=Q=>{
 const {h,num,S}=Q;
 function sums(q){
  const box=h('div','tray deep-sum'),rows=h('dl'),eq=q.eq?sum(q.eq):null,line=h('p','eq'),out=h('p','deep-out',`<b></b> <span></span>`),lines=[],heard=[];let last='';box.append(h('h3','',T(q.title)),rows);
  for(const [name,v,unit,id] of q.rows||[]){const d=h('div'),dd=h('dd','',`<b></b> ${T(unit||'')}`);d.append(h('dt','',T(name)),dd);rows.append(d);lines.push({v,id:id||(typeof v==='string'?v:null),b:dd.firstChild})}
  if(eq){box.append(line,out);out.lastChild.textContent=T(q.out?.[0]||'')}if(q.note)box.append(h('p','fine',T(q.note)));
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t},value=(v,n)=>{if(typeof v==='number')return[v,num(v,(String(v).split('.')[1]||'').length)];const r=Q.reading(v,n),x=r&&(typeof r.v==='string'?r.v:Number.isFinite(r.v)?num(r.v,r.digits):'');if(x)return[plain(x),r.text];const s=S()?.state?.[v];return Number.isFinite(s)?[s,num(s,Math.min(2,(String(s).split('.')[1]||'').length))]:[NaN,'–']};   // a setting of the machine is a number as well
  /** Everything uses the numbers as they are shown. */
  function update(n){
   const vals={},say={},take=(k,v)=>{[vals[k],say[k]]=v};for(const l of lines){const v=value(l.v,n);if(l.id)take(l.id,v);put(l.b,v[1])}if(!eq)return;for(const k of eq.names)if(!(k in vals))take(k,value(k,n));
   const a=eq.run(vals);last=Number.isFinite(a)?num(a,q.out?.[2]??0)+(q.out?.[1]?(/^[°%]/.test(q.out[1])?'':' ')+T(q.out[1]):''):'–';put(line,eq.show(say)+' =');put(out.firstChild,last);for(const e of heard)put(e,last)}
  update();return{el:box,update,name:eq?T(q.out?.[0]||q.title):'',get said(){return last},hear(e){heard.push(e);e.textContent=last}}}

 /** What a chart may ask the machine: how it runs now, one reading or one setting by name, and that reading if one setting were something else. */
 const tools=d=>({now:()=>S()?.shown||S()?.now,leg:d.mark||[],get high(){return Q.high},val:k=>{const v=plain(Q.reading(k)?.v);return Number.isFinite(v)?v:S()?.state?.[k]},at:(k,v,read)=>{const n=S()?.what?.({[k]:v});return n&&plain(Q.reading(read,n)?.v)}});

 /** Which setting to offer when the page does not say: the outdoor air, for a chart of the running system. */
 function handle(d){
  if(d.try===false)return null;const st=S()?.state;if(d.try)return st&&d.try.key in st?d.try:null;if(!d.chart||!st||!('outdoor'in st)||!Rig.chart)return null;const g=Rig.chart.given(d.chart),o={key:'outdoor',label:'Outdoor air',min:70,max:115,unit:'°F'};
  return(g.kind==='ph'||g.kind==='pt')&&!g.at&&!g.fluid?o:g.kind==='xy'&&g.dot?.[0]==='outdoor'?{...o,min:g.x[2],max:g.x[3]}:null}
 /** It stays in sight at the bottom of the page while what it moves is on the screen. */
 function slider(q,total){
  const box=h('div','deep-hand'),lab=h('label','',`<span>${T(q.label)}</span> `),r=h('input'),o=h('b'),say=v=>{o.textContent=`${+(+v).toFixed(q.digits??(q.step<1?2:0))}${q.unit?(/^[°%]/.test(q.unit)?'':' ')+T(q.unit):''}`;r.setAttribute('aria-valuetext',o.textContent);r.style.setProperty('--p',(v-q.min)/(q.max-q.min)*100+'%')};
  r.type='range';r.min=q.min;r.max=q.max;r.step=q.step||1;r.value=S().state[q.key];lab.htmlFor=r.id='deep-knob-'+(++knobs);r.setAttribute('aria-label',T(q.label));lab.append(o);box.append(lab);
  if(total?.name){const now=h('p','deep-now',`<span>${total.name}</span> `),b=h('b');now.append(b);total.hear(b);box.append(now)}
  box.append(r);say(r.value);return{el:box,input:r,on(f){r.oninput=()=>{say(r.value);S().set({[q.key]:+r.value},Q.ms);f()}},set(v){r.value=v;say(r.value)}}}
 /** The chart and the sum, each in a tray of its own, and between them the slider that moves both. */
 function side(d){
  const el=h('div','deep-live'),q=handle(d),total=d.sum?sums(d.sum):null,live=[];let ch=null,hand=null;
  if(d.chart&&Rig.chart){const tray=h('div','tray');try{ch=Rig.chart(tray,d.chart,tools(d))}catch(e){console.error(e)}if(ch){el.append(tray);live.push(ch)}}
  if(q){hand=slider(q,total);el.append(hand.el)}if(total){el.append(total.el);live.push(total)}
  return{el,q,ch,hand,total,update(n){for(const l of live)l.update(n)},said:()=>total?.name?`${total.name}: ${total.said}`:ch?.say?.()||''}}
 return{side,tools,handle}};

/* ---------- the words, for somebody who has to check them ---------- */
/** A question with every answer, and which one we call right. */
const asked=(q,a,right)=>`<p>Question: ${T(q)}</p>`+(a||[]).map((t,k)=>`<p>${k===right?'Right answer':'Answer'}: ${T(t)}</p>`).join('');
const words=d=>T(d.say||'')+['job','rule'].map(k=>d[k]?`<p>${T(d[k])}</p>`:'').join('');

/* ---------- the second page ---------- */
const DRAW={drawer:'M4 5h16v14H4zM4 12h16M10 8.5h4M10 15.5h4',more:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM9.4 9.6a2.6 2.6 0 1 1 3.7 2.3c-.8.4-1.1.9-1.1 1.7M12 16.6v.1',job:'M20.3 7.3l-3.4 1.8-2-2 1.8-3.4a5.2 5.2 0 0 0-6.5 6.7l-6 6a2.2 2.2 0 0 0 3.2 3.2l6-6a5.2 5.2 0 0 0 6.9-6.3z',rule:'M6 4h12v16H6zM9 8h6M9 12h6M9 16h4',tick:'M5 12.5l4.5 4.5L19 7.5'},icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${DRAW[k]}"/></svg>`;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),short=()=>innerHeight<=500;   // a phone on its side
const deep=function(P){
 const {c,L,rig,host,stage,card,head,body,foot,h,btn,svg,num,dug}=P,S=()=>c.sys,wide=()=>P.wide.matches&&!short(),hidden=[head,body,foot],{side,tools,handle}=moving({h,num,S,reading:P.reading,ms:160,get high(){return wide()?clamp(host.clientHeight*.3,230,330):240}});
 /* page: the second page is out. kept: the lesson's own card, put aside while a follow-up question is asked. still: one of them was opened on this step, so nothing moves on by itself. coming: the page is on its way, but the answer has to play out first. */
 let page=null,kept=null,still=false,coming=0,calls=0,gone=null;
 const where=i=>T(`Step ${i+1} of ${L.stops.length}`),plain=i=>`Step ${i+1}: ${L.stops[i].title}`,moreId=(i,n)=>P.idOf(i)+'/more-'+(n+1),here=(i,part)=>P.addr(i,part).slice(1);

 /* ---------- under a right answer ---------- */
 const cite=(i,o)=>root.Cite?root.Cite.line({where:plain(i),...o}):null;
 function question(i){const s=L.stops[i],q=s.ask;return q?asked(P.text(q.q,c),P.text(q.a,c),q.c):asked((s.pick||s.order||s.slide||s.turn||s.place||{}).ask||'')}
 /** Go deeper, and question n when there is one. A tick on one that was answered before. */
 function row(i,n=0){
  const x=P.extra(i),r=h('div','dig-row');if(x.deep)r.append(btn('dig-deep',icon('drawer')+`<span>${T('Go deeper')}</span>`,()=>open(i)));
  if(x.more?.[n]){const name=T(n?'Another question':'One more question'),was=dug.has(moreId(i,n)),b=btn('dig-more',icon(was?'tick':'more')+`<span>${name}</span>`,()=>more(i,n));if(was)b.setAttribute('aria-label',name+', '+T('finished'));r.append(b)}
  return r.children.length?r:null}
 function after(i){
  const x=P.extra(i);if(!x)return null;const box=h('div','dig'),line=x.src?.length||x.skill?cite(i,{src:x.src,skill:x.skill,at:here(i),says:()=>P.text(L.stops[i].say,c)+question(i)+'<p>Why: '+(P.text(L.stops[i].why,c)||'')+'</p>'}):null;
  box.append(...[row(i),line].filter(Boolean));return box.children.length?box:null}

 /* ---------- how the machine stood, so it can go back ---------- */
 const LOOK={open:'opened',xray:'xrayed',air:'airy'};
 /** Every setting of the machine, each as text, so lists and empty ones are compared and put back too. */
 const pack=()=>{const o={},s=S()?.state;for(const k in s||{})try{o[k]=JSON.stringify(s[k])}catch{}return o};
 const stood=()=>({state:{...P.state,set:{...P.state.set},tags:{...P.state.tags}},set:pack(),look:S()?Object.fromEntries(Object.entries(LOOK).map(([k,f])=>[k,!!S()[f]])):{},view:rig.view(true),home:{...rig.home}});
 /** Labels that the answer of the step left in the picture. A page sends them away by the name of their part, or all of them with "*": their numbers belong to the step and not to what the page is about. They come back when it closes. */
 const aside=(d,v)=>{const out=Object.entries(d.tags||{}).filter(q=>q[1]===null).map(q=>q[0]);if(out.length)for(const t of c._t||[])if(out.includes('*')||out.includes(t.own))t.hide(v)};
 /** The settings that are not what they were, with what they were. */
 const moved=w=>{const now=pack(),o={};for(const k of new Set([...Object.keys(w.set),...Object.keys(now)]))if(now[k]!==w.set[k])o[k]=w.set[k]===undefined?undefined:JSON.parse(w.set[k]);return Object.keys(o).length?o:null};
 const scene=w=>{for(const k in P.state)delete P.state[k];Object.assign(P.state,w.state)};
 function putBack(w,cut,d){
  const set=S()&&moved(w),back={mark:w.state.mark||[],...w.look,...(S()?{only:w.state.only??null}:{}),...(set?{set}:{}),tags:Object.fromEntries(Object.keys(d.tags||{}).map(k=>[k,w.state.tags?.[k]??null]))};P.apply(back,700);scene(w);
  if(!cut){rig.fly(w.view,1000);Object.assign(rig.home,w.home);return}
  // An answer was cut off halfway, so how it stood then is not how it should stand now.
  const i=P.at,all=P.sum(i);P.apply({mark:[],read:[],only:null,open:false,xray:false,air:false,...all},600);rig.fly(P.view(L.stops[i].view||L.view),1100)}

 /* ---------- pull it out ---------- */
 /** The width of the page beside the picture, and never so wide that the machine has no room. One: a page with only words needs one column, and the machine gets the rest. */
 const width=one=>Math.round(Math.min(one?clamp(host.clientWidth*.34,430,500):clamp(host.clientWidth*.525,560,790),host.clientWidth-300));
 async function open(i){
  const x=P.extra(i),d=x?.deep;if(!d||page||coming)return;P.hold();still=true;
  if(c.busy){const mine=coming=++calls;await P.settle();if(coming!==mine)return;coming=0}
  if(kept)less({next:true});gone?.();
  const was=stood(),cut=P.halt(),el=h('section','deep'),roll=h('div','deep-roll'),top=h('header','deep-head'),title=h('h2','',T(d.title)),cols=h('div','deep-cols'),end=h('div','deep-foot'),status=h('p','play-live'),off=[];
  title.tabIndex=-1;title.id='deep-title';el.setAttribute('aria-labelledby',title.id);status.setAttribute('role','status');top.append(h('p','where',icon('drawer')+`${T('Go deeper')}<span>${where(i)}</span>`),title);
  cols.append(top,h('div','say',T(d.say||'')));
  const m=side(d),{ch,hand,q}=m;const one=!m.el.children.length;if(!one)cols.append(m.el);
  const notes=['job','rule'].filter(k=>d[k]),src=h('div','deep-src'),from=root.Cite?.list(d.src);cols.append(src);
  if(from)src.append(h('h3','',T('Where this comes from')),from);if(root.Cite){const w=h('div','cite'),can=root.Cite.able(d.skill);if(can)w.append(can);w.append(root.Cite.wrong(()=>({where:plain(i)+', '+d.title,at:here(i,'deeper'),says:words(d)})));src.append(w)}
  end.append(btn('back',svg('back')+`<span>${T('Back to the lesson')}</span>`,()=>close()));const next=x.more?.length?Math.max(0,x.more.findIndex((m,n)=>!dug.has(moreId(i,n)))):-1;if(next>=0)end.append(btn('onward',T(next?'Another question':'One more question'),()=>more(i,next)));
  const grip=btn('deep-grip','<i></i>',null),front=btn('deep-front','<i></i>',()=>close());grip.setAttribute('aria-label',T('Make this page taller or shorter'));front.title=T('Back to the lesson');front.tabIndex=-1;front.setAttribute('aria-hidden','true');   // the same as the button under the page, for a mouse
  roll.append(cols);el.append(grip,roll,end,front,status);for(const e of hidden)e.inert=true;
  const p=page={el,i,d,cut,was,grip,from:card.offsetHeight,had:document.activeElement,y:scrollY,w:0,off,
   /** Beside the machine it is a drawer. On a phone it is a sheet over the picture, and the long part of it is folded. */
   dress(){
    const big=wide();for(const n of cols.querySelectorAll('.deep-note'))n.remove();
    for(const k of notes){const name=icon(k)+T(k==='job'?'On the job':'The rule'),fold=k==='rule'&&!big,n=h(fold?'details':'div','deep-note '+k,fold?`<summary>${name}</summary>`:`<h3>${name}</h3>`);n.append(h('p','',T(d[k])));src.before(n)}
    if(big){el.removeAttribute('role');el.removeAttribute('aria-modal')}else el.setAttribute('role','dialog');lock(!big);for(const [e,a,b] of [[host,'deeper','sheet'],[el,'out','up']]){e.classList.toggle(a,big);e.classList.toggle(b,!big)}card.classList.toggle('drawn',big);if(!big)card.style.height='';tall(!big&&(short()||host.classList.contains('full')));p.size();ch?.update()},
   size(){
    const big=wide(),w=big?width(one):el.clientWidth;cols.classList.toggle('two',w>=620);if(!big)return;if(w!==p.w){p.w=w;host.style.setProperty('--deep',w+'px')}
    const r=getComputedStyle(roll);card.style.height=Math.min(host.clientHeight-card.offsetTop-16,Math.ceil(cols.offsetHeight+parseFloat(r.paddingTop)+parseFloat(r.paddingBottom)+end.offsetHeight+2))+'px'}};
  card.append(el);P.fresh();
  if(wide()){card.style.height=p.from+'px';p.w=width(one);host.style.setProperty('--deep',p.w+'px');card.offsetWidth;if(host.getBoundingClientRect().bottom>innerHeight+40)host.scrollIntoView({block:'start',behavior:rig.calm?'auto':'smooth'})}else{host.scrollIntoView({block:'start',behavior:rig.calm?'auto':'smooth'});pull(grip,el)}
  p.dress();ch?.draw();requestAnimationFrame(()=>el.classList.add('open'));P.layout();
  // The machine takes its place, and from now on everything on the page follows it.
  let turn=0;const stop=S()?.on?.('change',n=>m.update(n)),tock=rig.tick(dt=>{if(ch&&!rig.calm&&!rig.paused)ch.tick(dt)});off.push(()=>stop?.(),()=>tock?.(),()=>clearTimeout(turn));p.ch=ch;
  // A screen reader hears what came of it once the slider rests, not at every step on the way.
  hand?.on(()=>{clearTimeout(turn);turn=setTimeout(()=>{status.textContent=m.said()},700)});
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(()=>page===p&&p.size());ro.observe(cols);ro.observe(host);off.push(()=>ro.disconnect())}
  const now={};for(const k of ['set','tags','open','xray','air','only','mark'])if(d[k]!==undefined)now[k]=k==='set'?JSON.parse(JSON.stringify(d.set)):d[k];if(!d.mark)now.mark=[];if(!S())for(const k of ['set','open','xray','air','only'])delete now[k];P.apply(now,900);aside(d,true);if(q&&d.set?.[q.key]!==undefined)hand.set(d.set[q.key]);
  title.focus({preventScroll:true});P.lay('deeper');const solo=P.solo();P.quiet((async()=>{if(d.view)await solo.fly(d.view,1300);await L.stops[i].deep?.(solo)})())}
 /** Slide it back in. The machine and the camera go back to where they were. o.leave: the student moved on, so there is nothing to go back to. o.next: a follow-up question comes in its place. */
 function close(o={}){
  if(!page)return;const {el,cut,was,d,from,had,y,off,ch}=page,big=wide();P.halt();for(const f of off)f();aside(d,false);page=null;lock(false);
  for(const e of hidden)e.inert=false;el.inert=true;el.classList.remove('open');host.classList.remove('deeper','sheet','full');P.fresh();card.style.height=big&&from?from+'px':'';
  let t=0;gone=()=>{gone=null;clearTimeout(t);ch?.off();el.remove();if(!page){card.style.height='';card.classList.remove('drawn');P.layout();P.fit()}};t=setTimeout(gone,rig.calm?0:big?620:420);P.layout();
  if(o.leave){const set=S()&&moved(was);if(set)S().set(set,0);scene(was);P.lift(true);return}
  putBack(was,cut,d);if(o.next)return;
  if(!big)scrollTo({top:y,behavior:rig.calm?'auto':'smooth'});P.lift();P.footer(P.free());(card.contains(had)&&had.isConnected&&had!==document.body?had:card.querySelector('.dig-deep')||head.querySelector('h2'))?.focus({preventScroll:true})}

 /* ---------- on a phone it is a sheet over the picture ---------- */
 /** While the sheet is up the rest of the page holds still: it does not scroll, and Tab does not go there. The half of the machine that shows can still be turned. */
 const held=[];function lock(on){
  for(const e of held.splice(0))e.inert=false;document.documentElement.classList.toggle('deep-lock',on);if(!on){stage.inert=false;return}
  for(let e=page.el;e!==document.body&&e.parentElement;e=e.parentElement)for(const n of e.parentElement.children)if(n!==e&&n!==stage&&!n.inert&&!/^(SCRIPT|STYLE|LINK)$/.test(n.tagName)&&!n.matches('.play-live')){n.inert=true;held.push(n)}}
 /** The whole screen, or just over half of it. */
 function tall(on){if(!page)return;host.classList.toggle('full',on);stage.inert=on;page.grip.setAttribute('aria-expanded',on);if(!wide())page.el.setAttribute('aria-modal',on)}
 /** The bar on top drags it: up for the whole screen, down to put it away. A tap does the same as a small pull. */
 function pull(grip,el){
  let y=0,start=null,far=false;const set=v=>el.style.setProperty('--pull',v+'px'),full=()=>host.classList.contains('full');
  grip.onclick=()=>{if(far)far=false;else tall(!full())};
  grip.onpointerdown=e=>{start=e.clientY;y=0;far=false;try{grip.setPointerCapture(e.pointerId)}catch{}el.classList.add('held')};
  grip.onpointermove=e=>{if(start===null)return;y=e.clientY-start;if(Math.abs(y)>6)far=true;set(Math.max(full()?0:-innerHeight*.35,y))};
  const drop=()=>{if(start===null)return;start=null;el.classList.remove('held');set(0);if(!far)return;if(y<-40)tall(true);else if(y>70){if(full()&&y<innerHeight*.4)tall(false);else close()}};
  grip.onpointerup=drop;grip.onpointercancel=drop}

 /* ---------- one more question ---------- */
 function more(i,n){
  const x=P.extra(i),m=x?.more?.[n];if(!m||coming)return;if(page)close({next:true});P.hold();still=true;
  if(!kept)kept={i,head:[...head.childNodes],body:[...body.childNodes],tight:card.classList.contains('tight')};
  const id=moreId(i,n),at='more-'+(n+1),skill=m.skill||x.skill;
  const t=P.make({skill,ask:{q:m.q,a:m.a,c:m.c,why:m.not}},id,first=>{
   dug.add(id);
   const had=card.contains(document.activeElement),yes=T(first?'Right.':'That is it.'),why=h('div','why',`<p class="yes">${yes}</p><p>${T(m.why||'')}</p>`),dig=h('div','dig'),under=row(i,n+1);why.tabIndex=-1;P.goOn(why);
   dig.append(...[under,cite(i,{src:m.src,skill,at:here(i,at),says:asked(m.q,m.a,m.c)+`<p>Why: ${T(m.why||'')}</p>`})].filter(Boolean));
   t.el.replaceWith(h('div','say',`<p>${T(m.q)}</p>`),why,dig);foot.querySelector('.onward')?.classList.remove('soft');P.fresh();P.fit();body.scrollTop=body.scrollHeight;if(had)why.focus({preventScroll:true});else P.speak(yes+' '+T(m.why||''));P.reveal(why,under||why)});
  const title=P.topic(`Step ${i+1} of ${L.stops.length}`,n?'Another question':'One more question');body.textContent='';card.classList.remove('tight');body.append(t.el);body.scrollTop=0;
  foot.textContent='';foot.append(btn('back',svg('back')+`<span>${T('Back to the lesson')}</span>`,()=>less()));const to=P.ahead(),free=P.free();foot.append(btn(free?'onward soft':'passby',T(to>=L.stops.length?'Finish':free?'Continue':'Next step'),()=>P.go(to)));
  P.fresh();title.focus({preventScroll:true});P.fit();P.seeCard();P.lay(at)}
 /** Back to the answered step, just as it was. */
 function less(o={}){
  if(!kept)return;const k=kept;kept=null;head.replaceChildren(...k.head);body.replaceChildren(...k.body);card.classList.toggle('tight',k.tight);const old=body.querySelector('.dig-row'),now=old&&row(k.i);if(now)old.replaceWith(now);
  P.footer(P.free());P.fit();body.scrollTop=body.scrollHeight;if(o.next)return;P.lift();const b=body.querySelector('.dig-more');(b||head.querySelector('h2'))?.focus({preventScroll:true});P.reveal(body.querySelector('.why')||b,b||undefined)}

 /** Escape is heard wherever the focus is, but only while there is something to put away. */
 P.hear(document,'keydown',e=>{if(!page&&!kept||e.key!=='Escape'||e.defaultPrevented||document.fullscreenElement)return;e.preventDefault();page?close():less()});
 /* The window turned: the drawer becomes a sheet, or the other way around. */
 P.hear(root,'resize',()=>{if(page&&page.el.classList.contains('out')!==wide()){page.from=0;page.dress();P.layout()}else if(page&&!wide()&&short()&&!host.classList.contains('full')){tall(true);P.layout()}});
 P.hear(root,'beforeprint',()=>{for(const n of page?.el.querySelectorAll('details.deep-note')||[])n.open=true});

 /** What is wrong with the page of one step, for tests: a part this machine does not have, a reading that gives no number here, a chart that cannot be drawn, a slider that moves nothing. */
 function check(i){
  const d=P.extra(i)?.deep,bad=[],st=S()?.state;if(!d)return bad;const ask=tools(d),num=k=>typeof k==='number'||Number.isFinite(ask.val(k)),spec=d.chart&&Rig.chart?.given(d.chart),q=handle(d);
  for(const n of [d.mark,Object.keys(d.tags||{}).filter(k=>k!=='*'),d.view?.part,d.only].flat().filter(Boolean))if(!rig.part(n))bad.push(`no part "${n}"`);for(const r of d.sum?.rows||[])if(!num(r[1]))bad.push(`"${r[1]}" gives no number`);
  for(const k of [...Object.keys(d.set||{}),...(d.try?[d.try.key]:[])])if(!st||!(k in st))bad.push(`nothing to set called "${k}"`);
  if(spec){let ch=null;try{ch=Rig.chart(h('div'),d.chart,tools(d))}catch(e){bad.push('the chart fails: '+e.message)}if(!ch)bad.push('the chart cannot be drawn');else{if(/NaN|undefined/.test(ch.el.innerHTML))bad.push('the chart has a hole in it');ch.off()}for(const k of [...Object.values(spec.at||{}),...(spec.dot||[])])if(!num(k))bad.push(`the chart asks for "${k}", which gives no number`)}
  if(S()?.what){   // Ask the machine at both ends. It stays as it is.
   const turns=(key,a,b,reads)=>reads.some(r=>{const x=ask.at(key,a,r),y=ask.at(key,b,r);return Number.isFinite(x)&&Number.isFinite(y)&&x!==y}),own=spec&&['ph','pt','psych'].includes(spec.kind)&&!spec.at&&!spec.points&&!spec.fluid;
   for(const s of spec?.lines||[])if(s.vary&&!turns(s.vary,spec.x[2],spec.x[3],[s.read]))bad.push(`the line "${s.name}" stays flat: "${s.vary}" does not change "${s.read}"`);
   const reads=[...(d.sum?.rows||[]).map(r=>r[1]),...(d.sum?.eq?sum(d.sum.eq).names:[]),...Object.values(spec?.at||{}),...(spec?.points||[]).flatMap(p=>Object.values(p)),...(spec?.dot||[])].filter(r=>typeof r==='string'&&r!==q?.key);
   if(q&&!own&&!turns(q.key,q.min,q.max,reads))bad.push(`the slider "${q.label}" moves nothing on this page`)}
  return bad}
 return{after,open,more,close,less,check,
  /** Whatever is out goes back. The browser's Back button does this. */
  shut(){page?close():less()},
  /** True once either one was opened on this step: nothing moves on by itself after that. */
  get on(){return still},
  /** The lesson's own question is not on show now, so a tap on a part does not answer it. */
  get away(){return!!(page||kept)},get page(){return page},
  /** The student moved on: put everything away. True when the machine was left standing some other way. */
  leave(){const out=!!page;if(page)close({leave:true});else if(kept)P.lift(true);kept=null;still=false;coming=0;return out},
  /** Every second page of this lesson, folded, for its last card. */
  pages(){const l=L.stops.map((s,i)=>i).filter(i=>P.extra(i)?.deep);if(!l.length)return null;const d=h('details','names',`<summary>${T(l.length>1?`Go deeper: ${l.length} pages`:'Go deeper: one page')}</summary>`),g=h('div');for(const i of l)g.append(btn('',T(P.extra(i).deep.title),()=>P.go(i,()=>open(i))));d.append(g);return d},
  /** What the page covers while it is out. left: the machine has its room from here on. under: the picture shows down to here on the screen. rig/play.js does the rest. */
  pad(){return!page?null:wide()?{left:page.w+36}:{under:innerHeight-page.el.offsetHeight}}}};
/* ---------- the same pages, to read under the written lesson ---------- */
/** make_site.py writes them there, folded, so nobody needs 3D for them, or even a script. Opening one brings its chart, its slider and its sum to life.
    R: L the lesson, h, num, reading, sys(title) the machine without a picture, standing as it does at that step, on true when the lesson itself runs in 3D above, home the box they stand in. */
deep.read=R=>{
 const {L,h}=R,x=root.Extra?.[L.slug]?.stops||{},home=R.home||document.getElementById('flat'),tag='flat-'+(home?.dataset.of?home.dataset.of+'-':''),at=Object.fromEntries(Object.keys(x).map(t=>[tag+Rig.slug(t),t])),C=root.Cite,pre=L.at?L.at+'/':'';if(!home)return;
 const put=(e,q,html)=>{const n=e?.querySelector(q);if(n)n.innerHTML=html},swap=(e,q,now)=>{const n=e?.querySelector(q);if(n&&now)n.replaceWith(now)},count=home.querySelectorAll(':scope>details').length;
 put(home,'h2',T('Go deeper'));put(home,'h2+p',T(count>1?`One more page on ${count} steps of the 3D lesson. Open a drawer to read it.`:'One more page on one step of the 3D lesson. Open a drawer to read it.'));
 for(const d of home.querySelectorAll(':scope>details')){const title=at[d.id],p=x[title]?.deep,box=d.querySelector('.flat-live');if(!p)continue;
  const wake=()=>{if(!d.open||!box||box.dataset.on)return;box.dataset.on=1;const S=()=>R.sys();R.sys(title);if(p.set)S()?.set(p.set,0);
   const m=moving({h,num:R.num,S,reading:R.reading,ms:0,high:250}).side(p),said=h('p','play-live');if(!m.el.children.length)return box.remove();said.setAttribute('role','status');box.append(m.el,said);m.ch?.draw();S()?.on?.('change',n=>{m.update(n);if(m.hand&&document.activeElement!==m.hand.input)m.hand.set(S().state[m.q.key])});   // one machine for all of them, so they always agree
   let t=0;m.hand?.on(()=>{clearTimeout(t);t=setTimeout(()=>said.textContent=m.said(),700)})};
  d.addEventListener('toggle',wake);wake();
  put(d,'summary b',T(p.title));put(d,'summary span',T(title));put(d,'.say',T(p.say||''));for(const [k,name] of [['job','On the job'],['rule','The rule']]){put(d,`.deep-note.${k} h3`,T(name));put(d,`.deep-note.${k} p`,T(p[k]||''))}
  // Under the page and under each answer: the sources, the skill, and who to tell when something is wrong.
  const i=L.stops.findIndex(s=>s.title===title),where=`Step ${i+1}: ${title}, `,here=pre+d.id.slice(tag.length),step=x[title];put(d,'.deep-src h3',T('Where this comes from'));
  if(C){swap(d,'.deep-src .cite-list',C.list(p.src));swap(d,'.deep-src .cite',C.line({skill:p.skill||step.skill,where:where+p.title,at:here+'/deeper',says:()=>words(p)}))}
  [...d.querySelectorAll('.flat-more')].forEach((e,n)=>{const m=step.more[n];put(e,'h3',T(n?'Another question':'One more question'));put(e,'h3+p',T(m.q));e.querySelectorAll('ol>li').forEach((li,k)=>li.innerHTML=T(m.a[k]));put(e,'summary',T('Show the answer'));put(e,'summary+p',`<b>${T(m.a[m.c]).replace(/\.$/,'')}.</b> ${T(m.why||'')}`);
   if(C)swap(e,'.cite',C.line({src:m.src,skill:m.skill||step.skill,where:where+(n?'another question':'one more question'),at:here+'/more-'+(n+1),says:()=>asked(m.q,m.a,m.c)+`<p>Why: ${T(m.why||'')}</p>`}))});
  if(R.on){const a=h('a','flat-see',T('See it on the machine'));a.href='#'+here+'/deeper';d.querySelector('.flat-page').prepend(a)}}};
deep.sum=sum;Rig.deep=deep;
if(typeof module!=='undefined'&&module.exports)module.exports={sum};
})(typeof window!=='undefined'?window:globalThis);
