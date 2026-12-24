/* Lab Design Studio: watch the lab work. A class changing stations, what the teacher can see, an evacuation drill, and the air at a torch.
   The numbers come from live.js, sight.js and air.js. This file draws them in the room and runs the card with the controls. Change the room while it runs and it works itself out again. */
(function(){
'use strict';
const TEAMS=['#1fa9c4','#e08a2e','#4aa564','#b0567e','#7d6bc9','#cf4a3a','#c9a227','#3f7fb5'],NAMES={class:'Class change',sight:'Teacher’s view',drill:'Evacuation drill',air:'Air at the torch'};
window.StudioWatch=function(app){
 const E=StudioEngine,Live=StudioLive,Sight=StudioSight,Air=window.StudioAir,M=app.methods,T=THREE,calm=()=>Rig.calm(),$=s=>document.querySelector(s),esc=app.esc;
 let kind=null,card=null,root=null,set=null,crowd=[],data=null,t=0,playing=false,off=null,tags=[],sheet=null,shut=new Set,post=null,due=0,round=0,air={x:12,q:2100};// a 6 ft bench at the book size, 350 cfm for each foot
 const view=()=>app.view(),rig=()=>view().rig,L=()=>app.layout(),at=(x,y)=>[x-L().room.w/2,y-L().room.d/2];
 const ft=n=>app.inches(n),label=(p,h,cls)=>{const k=rig().tag(p,h,{cls:'note '+(cls||''),dy:-26,top:true});k.top=true;tags.push(k);return k};

 /* ---------- people ---------- */
 function people(n,role){while(crowd.length<n){const i=crowd.length;crowd.push({h:null,key:'',i})}crowd.forEach((p,i)=>{const on=i<n,o=on?role(i):null,key=on?JSON.stringify(o):'';if(p.key!==key){p.h?.drop();p.h=on?set.add('person',o):null;p.key=key}})}
 function stand(p,x,y,yaw,walked,busy){
  if(!p.h)return;const [X,Z]=at(x,y),s=walked===null?0:Math.sin(walked*1.37),k=.94+(p.i*37%11)*.011;
  p.h.pose(walked===null?{legL:0,legR:0,armL:-.72-(busy?Math.sin(busy*2.1+p.i)*.09:0),armR:-.72-(busy?Math.cos(busy*1.7+p.i*2)*.11:0)}:{legL:s*.5,legR:-s*.5,armL:-s*.42,armR:s*.42});
  p.h.place(X,walked===null?0:Math.abs(s)*.05,Z,yaw,k)}

 /* ---------- a colored sheet on the floor, one dot for each foot ---------- */
 function paint(w,d,ink,over=0){
  if(!sheet){sheet=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));sheet.renderOrder=4;sheet.userData.loose=sheet.userData.ghost=true;sheet.raycast=()=>{};root.add(sheet)}
  const px=new Uint8Array(w*d*4);for(let j=0;j<d;j++)for(let i=0;i<w;i++){const c=ink(i,j);if(c)px.set(c,((d-1-j)*w+i)*4)}
  sheet.material.map?.dispose();const tex=new T.DataTexture(px,w,d);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;sheet.material.map=tex;sheet.material.needsUpdate=true;sheet.scale.set(w,1,d);sheet.position.set((w-L().room.w)/2,.045+over,(d-L().room.d)/2)}
 const ramp=f=>f<.5?[30+f*2*200,190,220-f*2*150]:[240,190-(f-.5)*2*130,60-(f-.5)*2*20];

 /* ---------- what each mode works out ---------- */
 const teacherAt=()=>{const it=L().items.find(i=>i.t==='instructor');if(it){const x=E.context(L()),s=Live.seats(x,it,1)[0];if(s)return{p:s.p,name:app.names()[it.id]}}return{p:[L().room.w/2,L().room.d/2],name:'the middle of the room'}};
 const MODES={
  class:{
   work(){
    data=Live.lesson(L());if(!data)return`<p>Add a team workstation and a class can start.</p>`;
    // The clock: teams work for a while, then everyone walks to the next place.
    const v=Live.speed(0,M.walk)/.3048;data.v=v;data.parts=[];let s=0;for(let r=0;r<data.rounds;r++){data.parts.push({r,walk:false,a:s,b:s+=4});if(data.legs[r])data.parts.push({r,walk:true,a:s,b:s+=Math.max(...data.legs[r].map((l,i)=>l.ft/v+data.people[i].n*.35))+.4})}data.end=s;
    const who=teacherAt();data.teacher=who.p;people(data.people.length+1,i=>i<data.people.length?{look:(i*5+data.people[i].team)%6,shirt:TEAMS[data.people[i].team%8]}:{look:4,shirt:'#1c3d52',role:'teacher'});
    const top=Math.max(1,data.top);paint(data.w,data.d,(i,j)=>{const n=data.heat[j*data.w+i];if(!n)return null;const f=Math.min(1,n/top);return[...ramp(f),60+f*150]});
    if(data.hot){const tight=data.wide<5;label([at(...data.hot)[0],.1,at(...data.hot)[1]],`${data.top} walks cross here${data.wide<20?`, ${ft(data.wide)} wide`:''}`,tight?'bad':'')}
    const area=Math.round(data.area);return row([[data.people.length,`students in ${data.teams} teams`],[Math.round(data.ft.mean)+' ft','walked by each student in five rounds'.replace('five',['','one','two','three','four','five'][data.rounds]||data.rounds)],[area+' sq ft','of room for each student']])+`<p class="now"></p>`},
   draw(){
    const p=data.parts.find(q=>t<q.b)||data.parts[data.parts.length-1],n=data.people.length;
    data.people.forEach((s,i)=>{const {q}=data.seat(s,p.r);if(!p.walk)return stand(crowd[i],...q.p,q.look,null,t);
     const way=data.legs[p.r][i],go=Math.max(0,t-p.a-s.n*.35)*data.v;if(!go)return stand(crowd[i],...q.p,q.look,null,t);if(go>=way.ft){const e=data.seat(s,p.r+1).q;return stand(crowd[i],...e.p,e.look,null,t)}
     const a=along(way,go);stand(crowd[i],a[0],a[1],a[2],go)});
    stand(crowd[n],...data.teacher,Math.PI+Math.sin(t*.5)*.9,null,0);
    say(p.walk?`Change ${p.r+1} of ${data.rounds-1}. Everyone walks to the next place.`:`Round ${p.r+1} of ${data.rounds}. Teams are working.`)}},
  drill:{
   work(){
    const c=Live.lesson(L()),who=teacherAt(),from=[...(c?c.people.map(p=>c.seat(p,round%c.rounds).q.p):[]),who.p];for(const id of [...shut])if(!app.item(id))shut.delete(id);
    data=Live.drill(L(),from,M.walk,{shut:[...shut]});data.end=Math.max(.1,data.time)+1;data.dist=from.map(()=>0);
    people(from.length,i=>i<from.length-1?{look:(i*5+c.people[i].team)%6,shirt:TEAMS[c.people[i].team%8]}:{look:4,shirt:'#1c3d52',role:'teacher'});if(sheet)sheet.visible=false;
    for(const e of data.exits){const it=app.item(e.id),[x,z]=at(it.x,it.y);label([x,7.9,z],e.shut?`${esc(e.name)} blocked`:`${esc(e.name)}: ${e.out} out`,e.shut?'bad':'')}
    const q=Math.max(0,...data.exits.map(e=>e.queue));
    return row([[data.exits.every(e=>e.shut)?'No way out':data.time.toFixed(0)+' s','for everyone to get out, once they start to move'],[Math.round(data.far)+' ft','the longest walk to a door'],[q,q===1?'person waits at a door':'people wait at the busiest door']])
     +`<p class="only">Walking time only. People also need time to notice the alarm and react, so a real drill takes longer.</p><div class="btns">${data.exits.map(e=>`<button type="button" class="ghost" data-shut="${e.id}" aria-pressed="${e.shut}">${e.shut?'Open':'Block'} ${esc(e.name)}</button>`).join('')}</div>${data.stuck?`<p class="now warnText">${data.stuck} ${data.stuck===1?'person has':'people have'} no way out.</p>`:'<p class="now"></p>'}`},
   draw(dt){
    const f=Math.min(data.frames.length-1,Math.max(0,Math.floor(t/data.dt))),F=data.frames[f]||[],G=data.frames[Math.min(data.frames.length-1,f+1)]||F,u=Math.min(1,t/data.dt-f);let left=0;
    crowd.forEach((p,i)=>{if(!p.h)return;const a=F[i],b=G[i]||a,gone=!a||t>=data.time;p.h.show(!gone);if(gone)return;left++;data.dist[i]=t*data.v0;stand(p,a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2],a[3]>.4?t*a[3]+i:null)});
    say(left?`${Math.min(t,data.time).toFixed(1)} seconds. ${left} still inside.`:`Everyone is out after ${data.time.toFixed(1)} seconds of walking.`)}},
  sight:{
   work(){
    const who=post&&Math.min(post.p[0],L().room.w)===post.p[0]&&post.p[1]<=L().room.d?post:teacherAt(),c=Live.lesson(L()),eye=[...who.p,M.sight.eye_ft],f=Sight.field(L(),eye,M.sight.hands_ft),spots=c?c.people.map(p=>c.seat(p,0).q):[],by=Sight.check(L(),eye,spots.map(s=>s.p),M.sight.hands_ft),seen=by.filter(b=>!b).length;
    data={end:0,who,spots,by};people(spots.length+1,i=>i<spots.length?{look:(i*5+c.people[i].team)%6,shirt:by[i]?'#8d3a30':TEAMS[c.people[i].team%8]}:{look:4,shirt:'#1c3d52',role:'teacher'});
    if(sheet)sheet.visible=true;paint(f.w,f.d,(i,j)=>f.cells[j*f.w+i]===0?[4,10,18,205]:null);
    const names=app.names(),why=[...new Set(by.filter(Boolean).map(b=>names[b.id]))],[x,z]=at(...who.p);label([x,6.4,z],'Teacher');
    data.spots.forEach((s,i)=>stand(crowd[i],...s.p,s.look,null,0));stand(crowd[spots.length],...who.p,who.yaw??Math.atan2(L().room.w/2-who.p[0],L().room.d/2-who.p[1]),null,0);crowd[spots.length].h.pose({armL:0,armR:0});stand;
    return row([[`${seen} of ${spots.length}`,'students’ hands in view'],[Math.round(f.share*100)+'%','of the open floor in view']])
     +`<p class="now">${why.length?`Hidden behind ${esc(why.slice(0,3).join(', '))}.`:spots.length?'Nobody is hidden from here.':''} Press the floor to move the teacher.</p><div class="field"><label for="stand">Stand at</label><select id="stand"><option value="">Pick a place</option>${L().items.filter(i=>E.def(i).people||i.t==='door').map(i=>`<option value="${i.id}">${esc(names[i.id])}</option>`).join('')}</select></div><button type="button" class="ghost" data-see>See it from there</button>`},
   draw(){}},
  air:{
   work(){data={end:0};if(!Air)return'';return Air.card(air,{L:L(),row,ft,label,root,view:view(),people,stand,crowd,teacherAt,names:app.names(),at,rig:rig(),M:M.air,TEAMS,sheet:()=>{if(sheet)sheet.visible=false}})},
   draw(dt){Air?.draw(air,t,dt)}}
 };
 const row=l=>`<dl class="nums">${l.map(([n,s])=>`<div><dt>${s}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
 function along(way,s){let k=1;for(;k<way.pts.length;k++){const [a,b]=[way.pts[k-1],way.pts[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<=l||k===way.pts.length-1){const f=Math.min(1,s/(l||1));return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[0]-a[0],b[1]-a[1])]}s-=l}return[...way.pts[0],0]}
 let said='';const say=m=>{if(m===said)return;said=m;const n=card&&card.querySelector('.now');if(n)n.textContent=m};

 /* ---------- the card ---------- */
 function body(){
  for(const k of tags.splice(0))k.remove();said='';if(sheet)sheet.visible=true;const h=MODES[kind].work(),moving=data&&data.end>0;
  card.innerHTML=`<header><h2>${NAMES[kind]}</h2><button type="button" class="ghost" data-watch="${kind}">Stop</button></header>${h}${moving?`<div class="play"><button type="button" class="go" data-play aria-label="${playing?'Pause':'Play'}">${playing?'Pause':'Play'}</button><input type="range" min="0" max="${data.end.toFixed(1)}" step=".1" value="${t}" aria-label="Time"></div>`:''}<details><summary>How this is worked out</summary><p>${M[kind].say}${M[kind].cite?` <a href="${M[kind].url}" target="_blank" rel="noopener">${M[kind].cite}</a>`:''}</p></details>`;
  if(data){t=Math.min(t,data.end||0);MODES[kind].draw(0)}app.fit();rig().shade()}
 function step(dt){
  if(!kind||!data)return false;if(!playing&&kind!=='air')return false;t+=dt*(kind==='class'?1.6:1);if(kind!=='air'&&t>=data.end){if(kind==='class')t=0;else{t=data.end;playing=false;const b=card.querySelector('[data-play]');if(b){b.textContent='Play again';b.setAttribute('aria-label','Play again')}}}
  MODES[kind].draw(dt);const r=card.querySelector('.play input');if(r)r.value=t;return playing||kind==='air'}
 function run(){off?.();off=rig().tick(step)}
 const api={get on(){return kind},
  start(k){if(kind===k)return api.stop();if(!app.ready())return;api.stop(true);kind=k;t=0;shut.clear();post=null;playing=!calm();root=new T.Group;root.name='people';rig().world.add(root);set=Rig.Lab.batch(root);
   card=document.createElement('section');card.className='watchCard';card.setAttribute('aria-label',NAMES[k]);$('.side').append(card);$('#app').dataset.watch=k;for(const b of document.querySelectorAll('[data-watch]'))b.setAttribute('aria-pressed',b.dataset.watch===k);
   card.addEventListener('click',click);card.addEventListener('input',e=>{if(e.target.type==='range'&&e.target.closest('.play')){playing=false;t=+e.target.value;const b=card.querySelector('[data-play]');b.textContent='Play';MODES[kind].draw(0);rig().shade()}if(e.target.dataset.air){air[e.target.dataset.air]=+e.target.value;Air.tune(air,card);rig().wake(300)}});
   card.addEventListener('change',e=>{if(e.target.id==='stand'&&e.target.value){const it=app.item(e.target.value),s=Live.seats(E.context(L()),it,1)[0],[fx,fy]=E.FACE[it.r];post={p:s?s.p:[it.x+fx*2.5,it.y+fy*2.5]};body();const q=card.querySelector('#stand');if(q)q.focus()}});
   body();if(playing||k==='air')run();app.said(NAMES[k]+' started')},
  stop(quiet){if(!kind)return;off?.();off=null;Air?.close();for(const k of tags.splice(0))k.remove();set.close();sheet?.material.map?.dispose();sheet=null;root.removeFromParent();crowd=[];card.remove();card=null;kind=null;data=null;delete $('#app').dataset.watch;for(const b of document.querySelectorAll('[data-watch]'))b.setAttribute('aria-pressed','false');rig().shade();app.fit();if(!quiet)app.said('Stopped')},
  /** The room changed. Work it out again once things settle. */
  changed(){if(!kind)return;clearTimeout(due);due=setTimeout(()=>{if(kind)body()},90)},
  /** A press on open floor. Gives back true when it was used. */
  floor(p){if(kind!=='sight')return false;const [x,y]=p,w=L().room.w,d=L().room.d;if(x<1||y<1||x>w-1||y>d-1)return false;post={p:[x,y]};body();return true}};
 function click(e){const b=e.target.closest('button');if(!b)return;if(b.dataset.play!==undefined){playing=!playing;if(playing&&t>=data.end-.05)t=0;b.textContent=playing?'Pause':'Play';b.setAttribute('aria-label',b.textContent);if(playing)run()}
  if(b.dataset.see!==undefined){const w=data.who,[x,z]=at(...w.p);app.see({at:[x,z],yaw:(w.yaw??Math.atan2(-x,-z))+Math.PI})}
  if(b.dataset.shut){const id=b.dataset.shut;shut.has(id)?shut.delete(id):shut.add(id);t=0;playing=!calm();body();if(playing)run();card.querySelector(`[data-shut="${id}"]`)?.focus()}}
 return api};
})();
