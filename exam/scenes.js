/* Section 608 practice exam, part 1: the stage behind the questions.

   Sixteen scenes explain every question. A question names one scene and a few settings in `see`, so one scene serves many questions.
   The scenes themselves are in the other exam/scenes-*.js files. This file runs them on one stage with one renderer.

   const st=ExamScenes.open(host);      gives back null without WebGL. Use ExamScenes.still(q,told) then, an SVG drawing of the same picture.
   st.ask(q)                            show the situation. Nothing here may give the answer away.
   st.tell(q,ok)                        play the answer out: fly there, light it up, make it happen.
   st.chips([{q,n,act}])                numbered markers on the machine for the questions still to come.
   st.visit('loop',q)                   just look at a machine, turning slowly, set up the way question q finds it.
   st.slide(q,v)                        the student slides a value, on scenes that have a `dial`.
   Tapping a part names it. open's `words()` says how much to tell: 0 nothing, 1 the name, 2 the name and what it does.

   ExamScenes.def(name,{title,idle,front,order(see),still(see,told,q),build(c)}). front:true for a scene that is only made to be seen from the front. build gives back
     group          what stands on the stage
     home           the first look, from far enough away to know what it is
     (a scene whose picture depends on the question says `before:q=>` for the line under it before the answer)
     (a scene that says `place:['yard',{...}]` stands in that place of rig/place.js, and `place:['shop',{...}]` in the shop of scenes-shop.js)
     spot(see)      where this question lives: a part name, or a point in feet
     leave()        if it has one: put away what only this scene stands on
     lit()          if the answer is lit up without a label: the things that are lit, for the tests
     enter(see,q)   if it has one: it has just come on the stage, behind the curtain
     ask(see,q,b)   go to the quiet state and give back the view to look from
     dial(v,see,b)  if the scene says `dial`, the student can slide a value after the answer
     tell(see,q,b)  play it out. b is the beat: b.fly, b.go, b.wait, b.cut, b.tag, b.mark, b.panel. Each one stops by itself when the student moves on. */
(function(){
'use strict';
const X=window.ExamScenes={book:{}},T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,STOP={},KEEP=3;   // three.js makes a constant, not a window property
X.def=(name,d)=>{X.book[name]={name,...d}};
X.of=q=>X.book[q?.see?.scene]||X.book.plain;
/** The line under the picture before the answer. */
X.idle=q=>{const d=X.of(q);return d.before?.(q)||d.idle||''};
/** No scene of its own yet: an empty stage. Never a stand-in machine, because the caption would not match it. */
X.def('plain',{title:'More questions',idle:'',none:true,build:()=>({group:new T.Group,home:{at:[0,2,0],yaw:-20,pitch:12,dist:10},ask(){},async tell(){}}),still:()=>'<text x="320" y="206" fill="#a9c6d4" font-family="Segoe UI,system-ui,sans-serif" font-size="20" text-anchor="middle">No picture for this one yet</text>'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
/** Only what the question already says may show before the answer. */
X.known=(q,v)=>v!==undefined&&v!==null&&new RegExp('(^|[^\\d.])'+String(v).replace(/[.]/g,'\\.')+'(?![\\d]|\\.\\d)').test(q.q);
/** A question that asks for a place or a part. Its marker and its first view must not point there. */
X.secret=q=>/\bwhere\b|\bwhich (one|part|pipe|line|valve)\b|\bwhich of these jobs\b/i.test(q?.q||'');
/** The nameplate on an outdoor unit names the refrigerant of the question, so an R-22 question never stands beside an R-410A plate. */
const PLATE={'R-410A':'HIGH 450   LOW 250 PSIG','R-22':'HIGH 300   LOW 150 PSIG'};
X.plate=(unit,q)=>{const t=q?.q||'',ref=/R-22\b/.test(t)&&!/R-410A/.test(t)?'R-22':'R-410A';unit.traverse(o=>{const m=o.material,p=m?.userData?.plate;if(p&&p.ref!==ref){Object.assign(p,{ref,press:PLATE[ref]});m.userData.redraw()}})};
X.esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/** Match the loose names a writer uses to the one key we use. */
X.key=(s,map,other)=>{const k=String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');if(!k)return other;for(const n in map)if(n===k||map[n].split(' ').includes(k))return n;for(const n in map)if(k.includes(n)||map[n].split(' ').some(a=>a.length>3&&k.includes(a)))return n;return other};

X.open=(host,o={})=>{
 const rig=T&&Rig?.open?Rig.open(host,{look:'studio',label:o.label}):null;if(!rig)return null;Rig.current={rig};
 const made=new Map,mask=document.createElement('div'),hud=document.createElement('div');mask.className='curtain on';hud.className='hud';hud.setAttribute('aria-hidden','true');host.append(hud,mask);
 let place=null,cur=null,turn=0,tags=[],marks={},chips=[],idleOff=null,free=false,wanted='',named=null;const unname=()=>{named?.remove();named=null};
 /** Labels keep clear of the readings and of the title. One that would lie under them hangs below, or beside them when that is nearer. A small picture gives up its title while readings are up. */
 let size=[1,1],read=[0,0,0,0],title=null;const watch=window.ResizeObserver&&new ResizeObserver(()=>{size=[host.clientWidth,host.clientHeight];read=[hud.offsetLeft-5,hud.offsetTop-5,hud.offsetWidth+10,hud.offsetHeight+10];title=null;rig.wake()});watch?.observe(hud);watch?.observe(host);
 const zones=()=>{const on=hud.classList.contains('on'),[r,b]=title||(title=o.corner?.()||[0,0]);return[...(on?[read]:[]),...(on&&innerWidth<900||!r?[]:[[0,0,r+5,b+5]])]};
 const label=(at,html,c={})=>{
  const t=rig.tag(at,html,c),P=new T.Vector3,S=new T.Vector3,dx=t.dx,dy=t.dy,put=t.move;if(c.bare||!watch)return t;t.move=w=>{at=w;rig.wake()};
  put(()=>{
   const p=typeof at==='function'?P.copy(at()):Array.isArray(at)?P.set(...at):P.copy(at?.isVector3?at:rig.middle(at));t.dx=dx;t.dy=dy;if(!t.w)return p;
   const [W,H]=size,h=t.h,half=t.w/2,x=(S.copy(p).project(rig.cam).x+1)/2*W,y=(1-S.y)/2*H;let cx=Math.max(half+4,Math.min(W-half-4,x+dx)),b=Math.max(y+dy,h+4),moved=false;if(!t.top&&b>y-5&&b-h<y+5)b=y+14+h;   // rig/stage.js does the same when there is no room above
   for(const [l,u,w,k] of zones()){if(cx+half<=l||cx-half>=l+w||b<=u||b-h>=u+k)continue;moved=true;
    const down=u+k+h,side=l+w/2>W/2?l-half:l+w+half,far=side-half<4||side+half>W-4?1e9:Math.abs(side-cx);if(far<down-b)cx=side;else{b=down;if(Math.abs(cx-x)<half+7&&y>b-h-7&&y<b+7)b=y+h+15}}
   if(moved){t.dx=cx-x;t.dy=b-y}return p});return t};
 rig.on('pick',(n,h)=>{unname();const p=n&&Rig.PARTS[n],k=o.words?o.words():2;if(!p||!k)return;named=label(h?.point?h.point.clone():n,`<b>${p[0]}</b>${k>1?p[1]:''}`,{cls:'name',dy:-40});o.named?.(k>1?p.join('. '):p[0])});
 rig.on('lost',()=>o.lost?.());rig.canvas.addEventListener('pointerdown',()=>{free=true;stopIdle();o.touched?.()});rig.canvas.addEventListener('wheel',()=>{free=true;stopIdle()},{passive:true});rig.canvas.addEventListener('keydown',e=>{if(/^Arrow|^[+=_-]$/.test(e.key)){free=true;stopIdle()}});

 /** Build a scene the first time it is needed. Its clocks only run while it is on the stage. */
 function make(name){
  const clocks=[],offs=[];let up=false;const own=Object.create(rig,{tick:{value:f=>{clocks.push(f);if(up)offs.push(rig.tick(f));return()=>clocks.splice(clocks.indexOf(f),1)}}}),api=X.book[name].build({rig:own,name});
  return{name,api,on(){up=true;for(const f of clocks)offs.push(rig.tick(f))},off(){up=false;while(offs.length)offs.pop()();api.leave?.()}}}
 /** Free the graphics memory of a scene we have walked away from. It uploads again if it is needed. */
 function drop(s){s.api.group.traverse(m=>{m.geometry?.dispose();for(const t of [].concat(m.material||[]))if(t.userData?.canvas)t.map?.dispose()})}
 async function stand(name,id,q){
  if(cur?.name===name&&wanted===name)return true;wanted=name;
  mask.classList.add('on');o.wait?.(true);await pause(rig.calm||!cur?40:230);if(id!==turn)return false;
  if(cur){cur.off();rig.remove(cur.api.group);cur=null}
  let s=made.get(name);if(s)made.delete(name);else s=make(name);made.set(name,s);
  while(made.size>KEEP){const [k,old]=made.entries().next().value;made.delete(k);drop(old)}
  cur=s;rig.limits.far=60;if(place){place.remove();place=null;rig.light('studio')}rig.add(s.api.group);s.on();s.api.enter?.(q?.see||{},q);
  // Some machines stand somewhere real. The place finds its machine by the names of its parts.
  const [spot,how]=[].concat(X.book[name].place||[]);if(spot)place=spot==='shop'?X.shop(rig,how):Rig.place?.(rig,spot,{...how});rig.jump(s.api.home);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));mask.classList.remove('on');o.wait?.(false);return id===turn}

 const beat=id=>{const live=()=>{if(id!==turn)throw STOP},b={rig,live,
  /** Once the student takes the camera, it is theirs until the next question. */
  async fly(v,ms){live();if(!free)await rig.fly(v,ms);live()},
  async go(ms,f,how){live();await rig.go(ms,t=>{if(id===turn)f(t)},how);live()},
  async wait(ms){live();if(!rig.calm)await pause(ms);live()},
  /** Change what stands on the stage behind the curtain. */
  async cut(f){live();mask.classList.add('on');try{await pause(rig.calm?40:230);live();f();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}finally{mask.classList.remove('on')}live()},
  tag(where,html,c){live();const t=label(where,html,c);tags.push(t);return t},
  mark(kind,list){live();rig.mark(kind,list);marks[kind]=list},
  /** Readings that stay put on the glass: [name, value, note, 'good'|'bad']. Call it again to change them. */
  panel(rows){live();hud.innerHTML=rows.map(([k,v,n,c])=>`<div class="${c||''}"><i>${k}</i><b>${v}</b>${n?`<em>${n}</em>`:''}</div>`).join('');if(!hud.classList.contains('on')){hud.classList.add('on');rig.wake()}}};
  // One that nobody waits for stops as quietly as one that is waited for.
  for(const k of ['fly','go','wait']){const f=b[k];b[k]=(...a)=>{const p=f(...a);p.catch(quiet);return p}}return b};
 function clear(){unname();for(const t of tags)t.remove();tags=[];marks={};hud.classList.remove('on');for(const k of ['want','good','bad'])rig.mark(k,[])}
 function stopIdle(){idleOff?.();idleOff=null}
 const quiet=e=>{if(e!==STOP)throw e};

 let done='';
 const st={rig,
  get scene(){return cur?.name},
  /** The question whose answer has played to its end. */
  get done(){return done},
  /** What the answer points at, as boxes on the picture in pixels: the labels that show, the parts with a bright edge, and whatever the scene itself lights up. The tests read it. */
  lit(){
   const r=host.getBoundingClientRect(),W=r.width,H=r.height,p=new T.Vector3,list=tags.filter(t=>t.el.isConnected&&t.el.style.visibility!=='hidden').map(t=>{const q=t.el.lastChild.getBoundingClientRect();return{x:q.x-r.x,y:q.y-r.y,w:q.width,h:q.height,label:t.el.textContent}});
   for(const o of [...(cur?.api.lit?.()||[]),...Object.values(marks).flat()]){const B=typeof o==='string'?rig.boxOf(o):new T.Box3().setFromObject(o),xs=[],ys=[];for(let i=0;i<8;i++){p.set(B[i&1?'max':'min'].x,B[i&2?'max':'min'].y,B[i&4?'max':'min'].z).project(rig.cam);xs.push((p.x+1)/2*W);ys.push((1-p.y)/2*H)}list.push({part:typeof o==='string'?o:'',x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)})}
   return{W,H,list}},
  async ask(q){
   const id=++turn;free=false;done='';stopIdle();clear();const d=X.of(q);
   try{if(!await stand(d.name,id,q))return;const v=await cur.api.ask(q.see||{},q,beat(id));await rig.fly(X.secret(q)?cur.api.home:v||cur.api.home)}catch(e){quiet(e)}},
  async tell(q,ok){
   const id=++turn;free=false;done='';stopIdle();clear();st.showChips(false);const d=X.of(q);
   try{if(!await stand(d.name,id,q))return false;await cur.api.tell(q.see||{},q,beat(id),ok);if(id===turn)done=q.id;return true}catch(e){quiet(e);return false}},
  /** The student slides a value. It stops whatever was playing. */
  slide(q,v){if(cur?.name!==X.of(q).name||!cur.api.dial)return;turn++;stopIdle();unname();for(const t of tags)t.remove();tags=[];cur.api.dial(v,q.see||{},beat(turn))},
  /** Numbered markers. Questions that live on the same spot stand in rows of four. If they would cover the title in the corner, they hang below the spot.
      A small picture has room for one marker at each spot: this question's, or the next one there. */
  chips(list){
   for(const c of chips)c.remove();chips=[];if(!cur)return;const [right,bottom]=o.corner?.()||[0,0],W=host.clientWidth,H=host.clientHeight,P=new T.Vector3,S=new T.Vector3,spots=new Map;
   for(const c of list){if(X.of(c.q).name!==cur.name)continue;let at=X.secret(c.q)?cur.api.home.at:cur.api.spot?.(c.q.see||{},c.q);if(!at||typeof at==='string'&&!rig.part(at))at=cur.api.group;
    const k=typeof at==='string'?at:Array.isArray(at)||at.isVector3?[...at].map(v=>Math.round(v*4)).join():'group';spots.has(k)||spots.set(k,{at,list:[]});spots.get(k).list.push(c)}
   for(let {at,list} of spots.values()){if(W<560)list=[list.find(c=>c.on)||list[0]];const rows=Math.floor((list.length-1)/4)*36,here=()=>Array.isArray(at)?P.set(...at):P.copy(at.isVector3?at:rig.middle(at));
    list.forEach((c,n)=>{const row=Math.floor(n/4)*36,t=rig.tag(at,String(c.n),{cls:'chip'+(c.on?' on':''),dx:(n%4)*41,dy:-26-row,act:c.act}),name=c.label||'Question '+c.n;t.el.setAttribute('aria-label',name);t.el.title=name;if(!c.act)t.el.setAttribute('aria-hidden','true');chips.push(t);
     if(right)t.move(()=>{const p=here(),x=(S.copy(p).project(rig.cam).x+1)/2*W,y=(1-S.y)/2*H;t.dy=x-24<right&&y-60-rows<bottom?Math.max(52,bottom+42-y)+row:-26-row;return p})})}},
  showChips(on){host.classList.toggle('noChips',!on)},
  async visit(name,q){
   const id=++turn;free=false;stopIdle();clear();st.chips([]);
   try{if(!await stand(name,id,q))return;cur.api.enter?.(q?.see||{},q);if(q)await cur.api.ask(q.see||{},q,beat(id));cur.api.rest?.(beat(id));await rig.fly(cur.api.home,900);
    // A slow turn once the camera has landed. It rests after a while, so an open page does not keep a laptop's fan running.
    // What has a front only sways, so you never look at the back of a board.
    if(id===turn&&!free&&!rig.calm){let left=40,t=0;const front=X.book[name].front;idleOff=rig.tick(dt=>{left-=dt;t+=dt;if(left<0)return stopIdle();rig.turn((front?Math.cos(t*.42)*4.2:5)*dt*Math.min(1,left/3))})}}catch(e){quiet(e)}},
  reset(){free=false;rig.fly(rig.home)},
  pad:p=>rig.pad(p),close(){turn++;stopIdle();watch?.disconnect();rig.close();mask.remove();hud.remove()}};
 return st};

/** The drawn picture for a page without WebGL. */
X.still=(q,told)=>{const d=X.of(q),art=d.still?.(q.see||{},told,q)||'';return `<svg viewBox="0 0 640 400" role="img" aria-label="${X.esc(told?q.see?.say||d.title:X.idle(q)||d.title)}"><rect width="640" height="400" fill="#0b161f"/>${art}</svg>`};
})();
