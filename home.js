/* The home page. First the machine on the first screen: a still picture, then the real one over it once the page is ready to read.
   Second the town, a wide picture that comes alive when somebody scrolls to it. Only one of the two moves at a time.
   Then the two data center designs, side by side, with readings from the same math the design tool uses. And one exam question to try. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)'),ask=new URLSearchParams(location.search);
/** Load scripts in order, once each. The town needs some of the same ones, so a script that is on its way already is waited for (data-on: it is here). */
const got={},load=list=>Promise.all(list.map(src=>got[src]||(got[src]=new Promise((ok,no)=>{const at=new URL(src,document.baseURI).href,old=[...document.scripts].find(s=>s.src===at),s=old||document.createElement('script');if(old?.dataset.on)return ok();
 s.addEventListener('load',()=>{s.dataset.on=1;ok()});s.addEventListener('error',()=>no(new Error('missing '+src)));if(!old){s.src=src;s.async=false;document.head.append(s)}}))));
const menu=()=>window.Menu?Promise.resolve(window.Menu):new Promise(ok=>document.addEventListener('menu:ready',()=>ok(window.Menu),{once:true}));
const idle=f=>(window.requestIdleCallback||(g=>setTimeout(g,300)))(f,{timeout:2500});

/* ---------- one moving picture at a time: the one that fills more of the window ---------- */
let city=null;const hero=$('[data-machine]'),plan=$('[data-city]'),fills=new Map([[hero,1],[plan,0]]);
function share(){const t=fills.get(plan)>fills.get(hero),m=hero.machine?.rig,rests=t||calm.matches;if(m&&m.paused!==rests)m.pause(rests);city?.hold(!t||hero.classList.contains('loading'))}
const eyes=new IntersectionObserver(l=>{for(const e of l)fills.set(e.target,e.intersectionRect.width*e.intersectionRect.height);share()},{threshold:[0,.05,.1,.2,.3,.4,.5,.6,.7,.8,.9,1]});
for(const e of [hero,plan])if(e)eyes.observe(e);

/* ---------- the machine ---------- */
if(hero){
 const pic=$('.heroPic',hero),box=$('.try',hero),line=$('.ask',box),row=$('.names',box),next=$('.go',box),slide=$('.dial',box),count=$('.nth',box),wide=()=>innerWidth>900;
 const HOME=()=>wide()?{at:[-.75,2.35,0],yaw:-18,pitch:10,dist:14.4}:{at:[-.75,2.4,0],yaw:-18,pitch:10,dist:14.8};
 // Three things to try. They are the three things every lesson asks: find it, find it again, turn the knob. The first one stands in the page.
 const ASKS=[
  {want:'compressor',hint:'Look low, in the middle of the outdoor unit.',view:{part:'compressor',yaw:14,pitch:10,fill:.5},right:'That is the compressor. It takes in cool vapor and pushes it out hot, at high pressure.'},
  {ask:'Now find the coil that gets cold.',want:'evaporator',names:['coil','evaporator','blower'],hint:'It is indoors, and it is shaped like the letter A.',view:{part:'evaporator',yaw:-30,pitch:10,fill:.62},right:'That is the evaporator. Refrigerant boils inside it and takes the heat out of the room air.'},
  {ask:'Make the day hotter. Watch the pressure climb.',dial:true,right:'Hotter air outside means higher pressure inside. That is why a gauge reading means little until you know the weather.'}];
 let rig=null,sys=null,at=0,solved=false,early='',opening=false;
 const say=t=>{line.textContent=t},name=p=>window.Rig?.PARTS[p]?.[0]||'',tag=()=>{for(const t of hero.tags||[])t.remove();hero.tags=[]};
 function step(i){
  at=i;solved=false;tag();const s=ASKS[i];count.textContent=`Try it: ${i+1} of ${ASKS.length}`;box.classList.remove('right');next.hidden=true;row.hidden=!!s.dial;slide.hidden=!s.dial;say(s.ask);rig.mark('good',[]);rig.fly(HOME());
  row.replaceChildren(...(s.names||[]).map(p=>{const b=document.createElement('button');b.type='button';b.value=p;b.textContent=name(p);return b}))}
 row.onclick=e=>{const b=e.target.closest('button');if(b)tap(b.value)};
 function right(){
  if(solved)return;solved=true;const s=ASKS[at];box.classList.add('right');row.hidden=true;next.hidden=false;next.textContent=at<ASKS.length-1?'Next':$('[data-mn-go]',hero).textContent;say(s.right);window.FrostSound?.good?.();
  if(s.want){rig.mark('good',[s.want]);hero.tags=[rig.tag(s.want,name(s.want))];rig.fly({...s.view,home:false})}}
 function tap(p){
  if(!p)return;if(!hero.machine){early=p;say('One moment. The machine is still opening.');return open()}   // it answers when it is ready
  const s=ASKS[at],hit=[].concat(rig.partOf?.(p)||p);if(!solved&&s?.want&&hit.includes(s.want))return right();
  tag();if(name(p))hero.tags=[rig.tag(p,name(p))];if(!solved&&s?.want)say(name(p)?`That is the ${name(p).toLowerCase()}. ${s.hint}`:s.hint)}
 next.onclick=()=>{if(at<ASKS.length-1){step(at+1);$('button,input',row.hidden?slide:row)?.focus({preventScroll:true})}else location.href=$('[data-mn-go]',hero).href};
 const input=$('input',slide),out=$('output',slide);
 input.oninput=()=>{sys.set({outdoor:+input.value},250);out.textContent=input.value+'°F';if(+input.value>=105)right()};
 const psi=()=>{const n=sys?.shown||sys?.now;if(n)$('b',slide).textContent=Math.round(n.head)};

 async function open(){
  if(opening)return;opening=more.hidden=true;hero.classList.add('loading');
  try{
   await load(hero.dataset.scripts.split(' '));
   rig=window.Rig.open(pic,{look:'studio',wheel:false,quiet:true,label:'A home cooling system with glass covers. Arrow keys turn it, plus and minus zoom.',canPoint:p=>!!p&&!!name(p)});if(!rig)throw 0;
   sys=window.Rig.Gear.split();rig.add(sys.group);sys.attach(rig);sys.open(true,0);sys.xray(true,0);
   const fit=()=>{const l=wide()?innerWidth*.42:0,b=wide()?120:0;rig.pad({left:l,right:0,top:0,bottom:b,_l:l,_r:0,_t:0,_b:b})};   // the last four: where it stands now, so it does not slide there
   fit();rig.jump(HOME());addEventListener('resize',()=>{fit();if(!solved)rig.jump(HOME())});
   // The graphics chip can be taken away. Then the still picture stands there again, until it comes back.
   const live=on=>{hero.classList.toggle('live',on);box.hidden=!on};rig.on('lost',()=>live(false));rig.on('back',()=>live(true));
   rig.on('pick',tap);sys.on('change',psi);psi();hero.machine={rig,sys};
   if(!ask.has('rigq')){const nap=ms=>new Promise(r=>setTimeout(r,ms));await Promise.race([rig.shown,nap(8000)]);await nap(400)}   // a few frames, so the first look is a finished one
   hero.classList.add('live');if(early)tap(early)}
  catch(e){if(e)console.warn('The 3D machine did not open. The picture stays.',e);hero.classList.add('still');box.hidden=true}
  hero.classList.remove('loading');share()}

 // Who gets it without asking: anyone whose device is likely to run it well. Everyone else gets a button.
 const can=(()=>{try{return!!document.createElement('canvas').getContext('webgl2')}catch{return false}})(),more=$('.open3d',hero);
 more.onclick=open;
 if(!can)box.hidden=true;else menu().then(M=>{if(opening)return;if(calm.matches||!M.strong()){more.hidden=false;return}
  const start=()=>idle(()=>{const io=new IntersectionObserver(s=>{if(s.some(x=>x.isIntersecting)){io.disconnect();open()}});io.observe(hero)});document.readyState==='complete'?start():addEventListener('load',start,{once:true})})}

/* ---------- the town. Its names are on the picture when somebody gets there, and the rest comes when they look at it. ---------- */
if(plan)new IntersectionObserver((l,io)=>{if(!l.some(x=>x.isIntersecting))return;io.disconnect();menu().then(M=>M.town(plan,$('img',plan))).then(t=>{city=t;share()}).catch(()=>{})},{rootMargin:'500px'}).observe(plan);

/* ---------- two designs for the same data center ---------- */
const duo=$('[data-duo]');
if(duo){
 const bar=$('input',duo),set=()=>{duo.style.setProperty('--cut',bar.value+'%');duo.classList.toggle('after',bar.value<50)};if(bar){bar.oninput=set;set()}
 const design=(M,text)=>{const d={...M.START.data};for(const [k,v] of new URLSearchParams(text))d[k]=v==='true'?true:v==='false'?false:v===''||isNaN(v)?v:+v;return d};
 const fill=()=>load(duo.dataset.scripts.split(' ')).then(()=>{const M=window.SystemModel;for(const side of $$('[data-design]',duo)){const d=design(M,side.dataset.design),o=M.RUN.data(d,M.climOf(d).hot),n=side.querySelectorAll('dd');
   n[0].textContent=Math.round(o.dbaHome)+' dBA';n[1].textContent=o.galYear>=1e5?(o.galYear/1e6).toFixed(1)+' million gallons a year':Math.round(o.galYear).toLocaleString('en-US')+' gallons a year';side.classList.add('read')}}).catch(()=>{});
 new IntersectionObserver((s,io)=>{if(s.some(x=>x.isIntersecting)){io.disconnect();fill()}},{rootMargin:'400px'}).observe(duo)}

/* ---------- one exam question ---------- */
const quiz=$('[data-one]');
if(quiz)quiz.addEventListener('click',e=>{const b=e.target.closest('button[value]');if(!b||b.disabled)return;const ok=b.value===quiz.dataset.c,why=$('.why',quiz);b.classList.add(ok?'right':'wrong');b.disabled=true;why.hidden=false;why.classList.toggle('no',!ok);
 $('b',why).textContent=ok?'Yes.':'Not quite.';$('span',why).textContent=b.dataset.say;window.FrostSound?.[ok?'good':'bad']?.();if(ok)$$('button[value]',quiz).forEach(x=>x.disabled=true)});
})();
