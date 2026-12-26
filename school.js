/* A page that was opened from a school's own system: Canvas, Moodle, Blackboard or Brightspace. record.js loads this file, and only then.
   There are two ways in, and the lesson cannot tell them apart:
     a link      The school's system signs the student in with our server. The server puts a pass after the # of the address. When the work is finished,
                 this file sends the pass and one number from 0 to 100 to the server, and the server puts it in the school's grade book.
     a package   The teacher uploaded a small file to the course (SCORM, made by pack.js). Its page stands around this one and wrote the pass. This file tells that page the number,
                 and where the student is, so they can go on at another computer. That page tells the school's system. No server of ours is asked.
   Nothing else goes out: no name. The school knows who opened the page, and the page does not.

   School.put(box,q)   what stands under finished work: that the score is in the grade book, or why it is not. after.js calls it */
(function(){
'use strict';
const R=window.Record,S=R?.school;if(!S)return;
const T=(t,s)=>window.T?window.T(t,s):s?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t,DAY=864e5,MARK='frostline-school-1';
const base=document.currentScript.src.replace(/school\.js.*$/,''),get=f=>new Promise((ok,no)=>{const s=h('script');s.src=base+f;s.onload=ok;s.onerror=no;document.head.append(s)});
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e},button=(text,f)=>{const b=h('button','afterGo',text);b.type='button';b.onclick=f;return b};

/* ---------- the two ways. Each says who this is and what was asked for, and has send(score, how long ago) ---------- */
/** {who: 's' a student, 't' a teacher, '' neither, key: 'lesson/cycle', graded, best: the best try counts, send} */
function link(p){
 const server=document.querySelector('meta[name="school"]')?.content||'',late=()=>({ok:false,say:T('This page was opened too long ago. Open it from your course again to send the score.')});
 return{who:p.w,key:String(p.k||''),graded:p.g===true&&/^https?:/.test(server),best:p.best!==false,
  // The time is counted on this computer's own clock, so a clock that is wrong does no harm. Text, so that the browser needs no second question first, and it goes out even when the page is closed.
  send:async(score,ago)=>Date.now()-S.at>DAY?late():(await fetch(server+'/lti/score',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({pass:p.p,score,ago}),credentials:'omit',keepalive:true})).json()}}
/** The same, with keep(text) for the open work, and why: 'browse' or 'review' when the school's system says that this visit does not count. Each message has a number, and the answer has the same one. */
function parcel(p){
 const page=window.parent!==window?window.parent:window.opener,to=/^https?:/.test(p.to)?p.to:'*',open=new Map;if(!page)return null;let n=Math.floor(Math.random()*1e9);
 addEventListener('message',e=>{const d=e.data,f=e.source===page&&d&&d.frostline===p.p&&open.get(d.n);if(f){open.delete(d.n);f(d)}});
 const ask=o=>new Promise((ok,no)=>{const k=++n;open.set(k,ok);page.postMessage({frostline:p.p,n:k,...o},to);setTimeout(()=>{if(open.delete(k))no(new Error('no answer'))},8000)});ask({what:'here'}).catch(()=>{});
 return{who:p.w,key:String(p.k||''),graded:p.g===true,best:p.best!==false,why:p.m,send:score=>ask({what:'score',score}),keep:async text=>(await ask({what:'keep',text})).ok===true}}
const way=S.p.to?parcel(S.p):S.p.k!==undefined||S.p.w!==undefined?link(S.p):null;if(!way)return;

/** Is this try the thing the teacher asked for? A mock exam has to have the same sections. The written questions of a lesson count only in a browser that cannot show its 3D. */
function fits(t){
 const [kind,ref]=way.key.split(/\/(.*)/s),call=/^call(?:-(\d+))?$/.exec(ref||''),sort=s=>s.split('+').sort().join();
 if(kind==='lesson'&&t.kind==='check')return t.ref===ref&&!!window.Rig&&!window.Rig.current;
 if(t.kind!==kind)return false;
 return kind==='fault'&&call?!t.ref.startsWith('system-')&&(!call[1]||t.place?.call===+call[1]):kind==='mock'?sort(t.ref)===sort(ref):t.ref===ref}

/** Is this the page the school's link led to? In the same tab a student can walk on to the next lesson, and nothing is sent from there. 'near': another part of the same page. */
const where=(()=>{if(!S.on)return'here';const a=new URL(S.on,location.href),b=new URL(S.here||location.href,location.href);
 return a.pathname!==b.pathname||[...a.searchParams].some(([k,v])=>b.searchParams.get(k)!==v)?'other':!a.hash||b.hash.startsWith(a.hash)?'here':'near'})();
/** Said once in this tab, not again on every page. */
const once=f=>{if(S.told)return;S.told=1;const {here,p,...keep}=S;try{sessionStorage.setItem('frostline-school',JSON.stringify(keep))}catch{}return f()};
const name=()=>Promise.all([window.Catalog||get('catalog.data.js'),window.Tally||get('tally.js')]).then(()=>window.Tally.full(way.key));

/* ---------- what is already in the grade book, so an old try is offered once ---------- */
const sent=()=>{try{const l=JSON.parse(localStorage.getItem(MARK));return Array.isArray(l)?l:[]}catch{return[]}},mark=id=>{try{localStorage.setItem(MARK,JSON.stringify([...new Set([...sent(),id])].slice(-200)))}catch{}};

/* ---------- sending: at once, again after 3 and 12 seconds, and then when the student presses ---------- */
let now=null,boxes=[],turn=0;   // now: {at:'going'|'sent'|'not', say, again}
const wait=ms=>new Promise(f=>setTimeout(f,ms)),show=s=>{now=s;boxes=boxes.filter(b=>b.isConnected);for(const b of boxes)fill(b);if(!boxes.length&&s.at!=='going')note(s.say,s.again?[[T('Send it again'),s.again]]:[]);else shut()};
async function deliver(t){
 const me=++turn,score=Math.round(t.score);show({at:'going',say:T('Sending your score to your course.')});let r=null;
 for(const pause of [0,3000,9000]){if(pause)await wait(pause);if(me!==turn)return;r=await way.send(score,Math.max(0,Date.now()-t.end)).catch(()=>({ok:false,again:true,say:T('There is no connection right now.')}));if(r.ok||!r.again)break}
 if(me!==turn)return;if(r.ok)mark(t.id);
 // With a package the school's system keeps every attempt and picks the one that counts, and it does not tell which. So nothing is said about the grade book there.
 const o={n:score,b:r.kept},best=r.kept>score;
 show(r.ok?{at:'sent',say:way.keep?best?T('You got {n} of 100. Your best, {b}, stays in your course.',o):T('{n} of 100 is saved in your course.',o):best?T('You got {n} of 100. Your best, {b}, stays in the grade book.',o):T('{n} of 100 is in your grade book.',o)}
  :{at:'not',say:(way.keep?T('Your score, {n} of 100, is not saved in your course yet.',o):T('Your score, {n} of 100, is not in the grade book yet.',o))+' '+(r.say||''),again:r.again?()=>deliver(t):null})}
if(way.graded)R.on('end',t=>{if(t.score!==null&&fits(t))deliver(t)});
/* A preview or a closed attempt takes no score. That stands under the finished work too, with the way to send it after all: hello() offers it the next time. */
if(way.why)R.on('end',t=>{if(t.score!==null&&fits(t))setTimeout(()=>show({at:'not',say:way.why==='review'?T('No score was sent, because this attempt is closed. Start a new attempt in your course, and you can send this score.'):T('No score was sent, because this was a preview. Open it in your course without the preview, and you can send this score.')}),300)});
addEventListener('beforeunload',e=>{if(now?.at==='not'&&now.again)e.preventDefault()});

/* ---------- a package: the open work goes along to the next computer. Work that is too long for it stays on this one ---------- */
if(way.keep&&way.graded){
 let late=0,last=S.p.had?null:'';const put=()=>{const t=R.tries().filter(t=>t.open&&fits(t)).at(-1),what=t?JSON.stringify([t.items,t.place]):'',text=t?R.save([t]):'';if(what===last||text.length>4000)return;last=what;way.keep(text).catch(()=>false).then(ok=>{if(!ok&&last===what)last=null})};
 R.on('change',()=>{clearTimeout(late);late=setTimeout(put,300)})}

/* ---------- on the page ---------- */
document.head.append(h('style','',`.afterSchool{margin:0 0 10px;padding:12px 14px;border-radius:10px;background:color-mix(in srgb,currentColor 9%,transparent);font-weight:650}.afterSchool p{margin:0}.afterSchool p+p{margin-top:3px;font-weight:450}.afterSchool .afterGo{margin-top:10px}.afterSchool.no{background:#ffc759;color:#1d1400}
.schoolNote{position:fixed;z-index:90;top:76px;left:12px;width:max-content;max-width:min(480px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px 12px 18px;border-radius:12px;background:#11293a;color:#edf6fb;box-shadow:inset 0 0 0 1px #55eafa80,0 18px 44px #000a;font:500 1rem/1.45 "Segoe UI",system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.schoolNote p{margin:0;flex:1 1 260px}.schoolNote div{display:flex;flex-wrap:wrap;gap:8px}.schoolNote .afterGo{min-height:42px;padding:7px 15px;border-radius:10px;border:1px solid #7fb4c6;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}.schoolNote .afterGo:focus-visible{outline:3px solid #ffc759;outline-offset:2px}@media print{.schoolNote{display:none}}`));
let card=null;const shut=()=>{card?.remove();card=null};
/** Puts the line where it covers no words and no buttons, as near to the top and the middle as that goes. A lesson, the bench, the exam and the lab all have their free space somewhere else.
    A line that stands well stays where it is. */
function place(){
 if(!card)return;const n=card,W=innerWidth,H=innerHeight,w=n.offsetWidth,h=n.offsetHeight,top=Math.max(0,document.querySelector('.mn,header')?.getBoundingClientRect().bottom||0)+12,full=[],add=r=>{if(r.width&&r.bottom>0&&r.top<H&&r.right>0&&r.left<W)full.push(r)};
 const seen=e=>e&&!n.contains(e)&&(!e.checkVisibility||e.checkVisibility({opacityProperty:true,visibilityProperty:true})),words=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),r=document.createRange();
 while(words.nextNode()){const t=words.currentNode;if(t.data.trim()&&seen(t.parentElement)){r.selectNodeContents(t);add(r.getBoundingClientRect())}}
 for(const e of document.querySelectorAll('button,input,select'))if(seen(e))add(e.getBoundingClientRect());
 const over=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c)),room=Math.max(0,W-w-24),xs=[.5,.4,.6,.3,.7,.2,.8,.1,.9,0,1].map(f=>12+room*f),covers=(x,y)=>full.reduce((s,q)=>s+over(x-6,x+w+6,q.left,q.right)*over(y-6,y+h+6,q.top,q.bottom),0);let best=null;
 const now=n.style.left&&n.getBoundingClientRect();if(now&&now.left>=0&&now.right<=W&&now.top>=top-1&&now.bottom<=H&&covers(now.left,now.top)<1)return;
 for(let y=top;y+h<=H-12;y+=12)for(const x of xs){const cost=covers(x,y);if(!best||cost<best.cost-1)best={x,y,cost}}
 if(best){n.style.left=best.x+'px';n.style.top=best.y+'px'}}
addEventListener('resize',place);
/** One line over the page, until it is closed, or the student goes on working. */
function note(text,acts=[],calm=false){
 shut();const n=card=h('div','schoolNote'),row=h('div'),off=()=>{if(card===n)shut()};n.setAttribute('role','status');n.append(h('p','',text),row);
 for(const [t,f] of acts)row.append(button(t,()=>{off();f?.()}));if(!acts.length)row.append(button(T('OK'),off));document.body.append(n);place();for(const ms of [500,1300,2600,4500])setTimeout(()=>{if(card===n)place()},ms);/* a lesson finds its shape while its machine loads */if(calm){const stop=R.on('answer',()=>{stop();off()})}}
function fill(b){b.className='afterSchool'+(now.at==='not'?' no':'');b.replaceChildren(h('p',now.at==='sent'?'afterYes':'',now.say));if(now.again)b.append(button(T('Send it again'),now.again));if(now.at==='sent')b.append(h('p','',window.top!==window?T('You can go on in your course.'):T('You can close this page and go back to your course.')))}
/* Under a lesson the box stands right below the score, where it is seen without scrolling. */
window.School={put(el){if(!now)return;const b=h('div'),score=el.closest('.play')?.querySelector('.tallyPlay');b.setAttribute('role','status');score?score.after(b):el.prepend(b);boxes.push(b);fill(b);shut()}};

/* ---------- the first word: whose page this is, and where the score goes ---------- */
function hello(){
 if(way.why)return where==='here'&&once(()=>note(way.why==='review'?T('This attempt is closed, so no score is sent. Start a new attempt in your course to send another one.'):T('This is a preview, so no score is sent.'),[],true));
 if(way.who==='t')return where==='here'&&once(()=>note(way.key?T('You opened this as a teacher, so no score is sent. Your students see the same page.'):T('You opened this as a teacher.'),[],true));
 if(!way.graded)return where==='here'&&way.who==='s'&&way.key&&note(T('This one is for practice. No score is sent to your course.'),[],true);
 if(where==='near')return;
 if(where==='other')return once(()=>name().then(n=>T('Your course asked for {name}. This page is extra, and no score is sent from here.',{name:n}),()=>T('This page is extra. Your course did not ask for it, and no score is sent from here.')).then(t=>note(t,[[T('Go back to it'),()=>{location.href=S.on}],[T('OK')]],true)));
 const had=R.tries().filter(t=>t.end&&!t.left&&t.score!==null&&fits(t)&&!sent().includes(t.id)),old=had.length?way.best?had.reduce((a,b)=>b.score>=a.score?b:a):had.at(-1):null;
 // Somebody finished this here before the school asked for it. On a shared computer that may have been someone else, so the student says.
 if(old)return note((R.when(old)?T('This was finished on this computer on {day}, with {n} of 100.',{day:new Date(R.when(old)).toLocaleDateString(document.documentElement.lang||'en-US',{month:'long',day:'numeric'}),n:old.score}):T('This was finished on this computer before, with {n} of 100.',{n:old.score}))+' '+T('Was that you?'),[[T('Yes, send my score'),()=>deliver(old)],[T('No')]]);
 note(way.keep?T('Your course opened this page. When you finish, your score goes back to it.'):T('Your course opened this page. When you finish, your score goes to the grade book.'),[],true)}
const soon=()=>setTimeout(hello,800);document.readyState==='complete'?soon():addEventListener('load',soon,{once:true});   // when the page has found its shape, so the line can keep off its words
})();
