/* The search. Find.open(button, text) shows the panel, Find.close() puts it away, Find.search(text) gives the hits, best first,
   and Find.ready() loads the list ahead of time. "/" and Ctrl K open it on every page.

   The list is index.data.js. make_index.py writes it from the site itself, so it is always up to date, and src/slang.json adds what people really type.
   It is only loaded when somebody opens the search. Nothing that is typed leaves the device.

   How the list is laid out
   rows   one line for each thing: name|what it is|address|where it belongs|other names|what goes with it. They stand in the order of kinds.
          An address starting with "=" is a step of a lesson by number, and "~3" is the start of an address from starts.
   words  every word on the site in order of the alphabet. Each one begins with how many letters it shares with the word before it,
          and after the ":" come the places it stands in: number of the thing times 4, plus 0 for its name, 1 for what people type, 2 for where it belongs, 3 for its text.
          The numbers are the steps from one to the next, in letters (see DIGITS).
   marks  what people type for a thing, each phrase boiled down to five letters by mark(). */
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):String(s).replace(/\{(\w+)\}/g,(m,k)=>v&&k in v?v[k]:m);
const HERE=typeof document!=='undefined'&&document.currentScript?document.currentScript.src.replace(/find\.js.*$/,''):'';

/* ---------- words ---------- */
// make_index.py does the same to every word on the list. tests/find.js checks that the two agree.
const DIGITS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',VALUE={};for(let i=0;i<64;i++)VALUE[DIGITS[i]]=i;
const STOP=new Set('a an the is are was be am my our your i im me we you he it its this that these those there of to in on at by for from with and or as if so do does did how what whats when where which who why can could should would will need want find show tell about please get got have has just really thing stuff some any el la los las un una de del al que es como para en por con y se mi donde cual'.split(' '));
const PART={'¼':'1/4','½':'1/2','¾':'3/4','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
const words=s=>s.replace(/[¼½¾⅛⅜⅝⅞]/g,c=>PART[c]).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’‘]/g,'').replace(/\ba\/c\b/g,'ac').replace(/\bt\s?(?:&|and|\+)\s?p\b/g,'tp').replace(/\bp\s?[-–/]\s?t\b/g,'pt').replace(/\bt[- ]stat/g,'tstat').replace(/\br\s?[-–]?\s?(\d{2,4}[a-z]{0,2})\b/g,'r$1').replace(/\btype i(?=$|\s*(?:questions?|test|exam)\b)/g,'type 1').replace(/(\d),(\d{3})\b/g,'$1$2').replace(/\b(\d+)\s?-?\s?(?:v|vac|volts?)\b/g,'$1 volt').replace(/[^a-z0-9/.]+/g,' ').replace(/(^|\s)[./]+|[./]+(?=\s|$)/g,' ').split(' ').filter(Boolean);
const root=w=>w.length<4||/\d/.test(w)?w:w.replace(/ies$/,'y').replace(/([^s])s$/,'$1').replace(/(.{3,})(ing|ed)$/,'$1').replace(/(.{3,})e$/,'$1');
const real=w=>{const r=w.filter(x=>!STOP.has(x));return r.length?r:w};
/** A phrase as five letters: its words without the small ones, one or many, in any order. */
function mark(w){let n=2166136261;const s=[...new Set(real(w).map(root))].sort().join(' ');for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619)>>>0;let o='';for(let i=0;i<5;i++)o+=DIGITS[n>>>6*i&63];return o}
const plainDash=t=>t.toLowerCase().replace(/<[^>]+>|['’]/g,'').replace(/&amp;/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/** How many slips apart two words are. Two neighbors swapped is one slip. Gives up past max. With open, the second word may go on: "capasit" is one slip from the start of "capacitor". */
function slips(a,b,max,open){const n=a.length,m=b.length;if(n-m>max||!open&&m-n>max)return 9;let p2=[],p=[],c;for(let j=0;j<=m;j++)p.push(j);
 for(let i=1;i<=n;i++){c=[i];let low=i;const from=Math.max(1,i-max),to=Math.min(m,i+max);for(let j=1;j<from;j++)c[j]=9;for(let j=from;j<=to;j++){let v=Math.min((p[j]??9)+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);c[j]=v;if(v<low)low=v}for(let j=to+1;j<=m;j++)c[j]=9;if(low>max)return 9;p2=p;p=c}
 if(!open)return p[m];let best=9;for(let j=Math.max(0,n-max);j<=Math.min(m,n+max);j++)best=Math.min(best,p[j]);return best}
const letters=w=>{let m=0;for(let i=0;i<w.length;i++)m|=1<<(w.charCodeAt(i)-97&31);return m},bits=n=>{let c=0;while(n){n&=n-1;c++}return c};

/* ---------- the list ---------- */
let L=null;
const number=s=>{let n=0;for(const c of s){const v=VALUE[c];n=n*32+(v&31)}return n};
/** "BcAd" → the numbers in it. The last letter of each number is from the first half of DIGITS. */
const numbers=s=>{const o=[];let n=0;for(let i=0;i<s.length;i++){const v=VALUE[s[i]];n=n*32+(v&31);if(v<32){o.push(n);n=0}}return o};
function unpack(D){
 const V=[],P=[],kind=[],first={},count={},M=new Map();let w='',n=0;
 for(const x of D.words.split(' ')){const c=x.indexOf(':');w=w.slice(0,+x[0])+x.slice(1,c);V.push(w);P.push(x.slice(c+1))}
 for(const [k,c] of D.kinds){first[k]=n;count[k]=c;for(let i=0;i<c;i++)kind.push(k);n+=c}
 for(const g of D.marks.split(' ')){const c=g.indexOf(':'),i=number(g.slice(0,c));for(let j=c+1;j<g.length;j+=5){const m=g.substr(j,5),l=M.get(m);l?l.push(i):M.set(m,[i])}}
 const lesson=[];D.steps.forEach(([slug,c],l)=>{for(let i=0;i<c;i++)lesson.push(l)});
 return {D,V,P,M,kind,first,count,lesson,slug:D.steps.map(s=>s[0]),rows:D.rows.split('\n'),seen:[],got:[],named:[],where:[],once:new Map,size:n}}
/** Where a word stands on the list, or where it would. */
const place=w=>{let a=0,b=L.V.length;while(a<b){const m=a+b>>1;L.V[m]<w?a=m+1:b=m}return a};
const has=w=>L.V[place(w)]===w;
/** The things a word stands in: number times 4 plus field. */
const stands=v=>L.got[v]||(L.got[v]=(()=>{let n=0;return numbers(L.P[v]).map(d=>n+=d)})());
/** One thing on the list, spelled out. */
function hit(i){
 if(L.seen[i])return L.seen[i];const [n,s='',a='',p='',also='',more='']=L.rows[i].split('|'),k=L.kind[i],o=L.seen[i]={i,k,n,s,where:p?L.D.places[+p]:'',also:also?also.split(','):[],more};
 if(k==='step'){const j=i-L.first.step,l=L.lesson[j];o.l=l;o.no=j-L.D.steps.slice(0,l).reduce((t,x)=>t+x[1],0)+1;o.of=L.D.steps[l][1];o.where=hit(L.first.lesson+l).n;o.id=L.slug[l]+'#'+plainDash(n);o.h=`course/${L.slug[l]}.html#${plainDash(n)}`}
 else if(k==='question'){o.id=L.D.ask[i-L.first.question];o.h='exam.html#q='+o.id}
 else if(a[0]==='='){o.at=L.first.step+ +a.slice(1);o.h=hit(o.at).h}
 else o.h=a[0]==='~'?L.D.starts[+a[1]]+a.slice(2):a;
 if(!o.id)o.id=k==='lesson'?o.h.slice(7,-5):o.h;
 if(o.at&&!o.where)o.where=hit(o.at).where;return o}

/* ---------- the search ---------- */
const WEIGHT=[10,8,3,2],LIFT={page:9,lesson:9,symptom:3,fault:5,part:7,word:6,building:7,call:2,equip:0,room:2,bench:4,topic:3,question:-2,skill:-2,library:-3,source:-6,dc:3,lab:3,job:1,step:1};
const BIG={lesson:14,page:14,building:12};
const NAME={page:44,lesson:44,symptom:46,fault:40,part:46,word:42,building:44,call:12,equip:20,room:26,bench:30,topic:24,question:10,skill:10,library:16,source:14,dc:26,lab:26,job:20,step:22};
/** One typed word → the words on the list it can mean, each with how sure we are (0 to 1). */
function look(t,last,alone){
 const got=new Map(),out={got,note:null,fixed:null,to:null},add=(v,q)=>{if((got.get(v)||0)<q)got.set(v,q)};
 /** The word itself, one or many, done or doing. */
 const same=(w,q)=>{const r=root(w),y=r.endsWith('y')?r.slice(0,-1):r;let any=false;for(let i=place(y);i<L.V.length&&L.V[i].startsWith(y);i++)if(L.V[i]===w){add(i,q);any=true}else if(root(L.V[i])===r){add(i,q*.95);any=true}return any};
 const via=(k,q)=>{const s=L.D.says[k],e=L.D.es[k],x=s?s[0]:e;if(!x)return false;x.split('|').forEach(a=>words(a).forEach(w=>same(w,q)));if(s&&s[1])out.note={say:s[1],from:k};else if(e&&!has(k)&&e!==k)out.note={es:e.split('|')[0],from:k};out.to=x.split('|')[0];return true};
 same(t,1);const known=got.size,said=via(t,.93);
 if(/^\d+[a-z]{0,2}$/.test(t))for(let i=place('r'+t);i<L.V.length&&L.V[i].startsWith('r'+t);i++)add(i,L.V[i]==='r'+t?(alone||/[a-z]/.test(t)?1:.8):alone?.95:.6);
 // One letter after other words begins half of the list, and says nothing yet.
 if(t.length>1||last&&alone)for(let i=place(t);i<L.V.length&&L.V[i].startsWith(t);i++)if(L.V[i].length>t.length)add(i,(last?.88:.7)-.3*(1-t.length/L.V[i].length));
 // Not a word we know, or one that only stands in a list of what people type: look for one that is a slip or two away.
 const odd=()=>{let n=0;for(const v of got.keys())for(const x of stands(v))if((x&3)!==1||++n>3)return false;return true};
 if(!said&&t.length>3&&!/^\d+$/.test(t)&&odd()){
  const max=t.length>6?2:1,m=letters(t);let best=9,near=[];
  if(!L.masks){L.masks=L.V.map(letters);L.extra=[...Object.keys(L.D.says),...Object.keys(L.D.es)].filter(k=>k.length>3).map(k=>[k,letters(k)])}
  const weigh=(w,wm,v)=>{if(w.length<4||w===t||bits(m&~wm)>max)return;const c=w.charCodeAt(0);if(c<97)return;let d=slips(t,w,max);if(d>max&&last&&t.length>4&&w.length>t.length){d=slips(t,w,1,true);if(d>1)return;d+=.6}if(d>max)return;if(w[0]!==t[0])d+=.5;near.push([w,d,v]);if(d<best)best=d};
  L.V.forEach((w,i)=>weigh(w,L.masks[i],i));L.extra.forEach(([w,wm])=>weigh(w,wm,-1));
  let top=-1;for(const [w,d,v] of near)if(d<=best+.4){const q=.84-.16*d;if(v>=0){same(w,q);const f=stands(v),worth=(d===best?1e4:0)+f.filter(x=>(x&3)<2).length*20+f.length;if(worth>top){top=worth;out.fixed=w}}else{via(w,q);if(d===best&&top<1e4){top=1e4;out.fixed=w}}}}
 out.known=known>0;return out}
/** "sightglass" → "sight glass", when both halves are words we know. */
function halves(w){if(w.length<7||has(w)||L.D.says[w]||L.D.es[w])return null;let best=null,most=0;for(let c=3;c<=w.length-3;c++){const a=place(w.slice(0,c)),b=place(w.slice(c));if(L.V[a]===w.slice(0,c)&&L.V[b]===w.slice(c)){const n=Math.min(stands(a).length,stands(b).length);if(n>most){most=n;best=[w.slice(0,c),w.slice(c)]}}}return best}
/** The hits for a text, best first. The list also carries notes (what a word means here), count (how many of each kind), total, and part (true when not every word was found). */
function search(text,o={}){
 if(!L)return Object.assign([],{notes:[],words:[],typed:[],count:{},total:0});const one=text.length===1&&!o.only&&text.toLowerCase();if(!one)return find(text,o);
 let r=L.once.get(one);if(!r)L.once.set(one,r=find(one,o));return r}
const TOPIC={sh:'superheat',sc:'subcooling',pt:'pressure',chart:'pressure'};
function find(text,{here='',only=null,most=60}){
 const best=quick(text);if(best&&/\d/.test(text))text=`${best.a.ref} ${TOPIC[best.a.why]} `;
 const none=Object.assign([],{notes:[],words:[],typed:[],count:{},total:0});
 const asked=/^\s*(core|type ?[123])\s*-?\s*(\d+)\s*$/i.exec(text),ask=asked?L.D.ask.indexOf(`${asked[1].toLowerCase().replace(' ','')}-${asked[2].padStart(2,'0')}`):-1;if(ask>=0)return Object.assign([hit(L.first.question+ask)],{notes:[],words:[],typed:[],count:{question:1},total:1});
 let q=words(text);if(!q.length)return none;const typing=!/\s$/.test(text);
 q=q.flatMap((w,k)=>k===q.length-1&&typing&&L.V[place(w)]?.startsWith(w)?[w]:halves(w)||[w]);
 const t=real(q),notes=[],lit=new Set(),S=new Map(),swap=[];if(t.length===1&&t[0].length===1&&typing&&text!==t[0]&&!only)return search(t[0],{here});   // "why is my s" is kept too
 t.forEach((w,k)=>{
  const r=look(w,k===t.length-1&&typing,t.length===1),pair=k<t.length-1&&place(w+t[k+1]),back=k>0&&place(t[k-1]+w);
  if(pair&&L.V[pair]===w+t[k+1])r.got.set(pair,1);if(back&&L.V[back]===t[k-1]+w)r.got.set(back,1);
  if(r.note&&!notes.some(n=>n.from===r.note.from))notes.push(r.note);if(r.fixed)notes.push({fixed:r.fixed,from:w});
  swap.push(r.fixed&&L.D.says[r.fixed]?words(L.D.says[r.fixed][0].split('|')[0]):r.fixed?[r.fixed]:!r.known&&r.to?words(r.to):[w]);
  const h=new Map();for(const [v,sure] of r.got){lit.add(L.V[v]);const l=stands(v),rare=.62+.38*Math.min(1,Math.log(L.size/l.length)/5.5);for(const x of l){const i=x>>2,f=x&3,s=WEIGHT[f]*sure*rare,o=h.get(i);if(!o)h.set(i,[s,f===0?sure:0]);else{if(s>o[0])o[0]=s;if(f===0&&sure>o[1])o[1]=sure}}}
  for(const [i,[s,n]] of h){const o=S.get(i);if(o){o.s+=s;o.m++;o.n+=n}else S.set(i,{s,m:1,n,b:0})}});
 // What people type for a thing, whole: "low on gas". A part of the search can match too: "why is my superheat so high today".
 const tries=[t.map(w=>[w])];if(notes.length)tries.push(swap);
 if(typing&&(t.length<2||t[t.length-1].length>1)){const w=t[t.length-1],full=[];for(let i=place(w);i<L.V.length&&L.V[i].startsWith(w)&&full.length<400;i++)if(L.V[i]!==w){const l=stands(i);let n=0;for(const x of l)if((x&3)<2)n++;if(n)full.push([n,L.V[i]])}
  full.sort((a,b)=>b[0]-a[0]).slice(0,8).forEach(([,v])=>tries.push(Object.assign(t.map((x,k)=>[k===t.length-1?v:x]),{half:1})))}
 for(const list of tries)for(let a=0;a<list.length;a++)for(let b=a+1;b<=Math.min(list.length,a+6);b++){const w=list.slice(a,b).flat(),share=(b-a)/list.length;if(share<1&&b-a<2&&w[0].length<3||list.half&&b<list.length)continue;for(const i of L.M.get(mark(w))||[]){const o=S.get(i)||S.set(i,{s:0,m:b-a,n:0,b:0}).get(i);o.b=Math.max(o.b,(NAME[L.kind[i]]||20)*(list.half?.62:.94)*Math.pow(share,b-a>1?.75:1.5)+(/ !( pic:\d+)?$/.test(L.rows[i])?16*share:0))}}
 const need=t.length<3?t.length:Math.ceil(t.length*.6);let whole=false;for(const o of S.values())if(o.m>=need||o.b>20){whole=true;break}
 const out=[];for(const [i,o] of S){if(whole&&o.m<need&&o.b<20)continue;const k=L.kind[i];o.t=o.s*Math.pow(o.m/t.length,1.4)/Math.sqrt(t.length)*1.5+(k==='page'&&L.rows[i].includes('|lab-sheets.html#')?3:LIFT[k])+o.b;out.push([i,o])}
 out.sort((a,b)=>b[1].t-a[1].t);const total=out.length;
 const count={};for(const [i] of out)count[L.kind[i]]=(count[L.kind[i]]||0)+1;
 // The names are only compared for the best of them.
 const mine=[new Set(t.map(root)),new Set(swap.flat().map(root))];
 const top=(only?out.filter(([i])=>only(L.kind[i])):out).slice(0,most+30);
 for(const [i,o] of top){const n=L.named[i]||(L.named[i]=real(words(L.rows[i].split('|',1)[0])).map(root)),k=L.kind[i];let b=0;for(const m of mine){const inside=n.filter(w=>m.has(w)).length;if(inside===n.length)b=Math.max(b,NAME[k]*Math.pow(n.length/Math.max(m.size,n.length),n.length>1?.8:1.6))}
  // "school boiler", "hospital operating room": the place and the thing in it. That is more exact than the place alone.
  if(/^(equip|room|dc)$/.test(k)&&t.length>1){const w=L.where[i]||(L.where[i]=real(words(hit(i).where)).map(root)),all=mine.some(m=>[...m].every(x=>n.includes(x)||w.includes(x))),both=mine.some(m=>n.some(x=>m.has(x)&&!w.includes(x))&&w.some(x=>m.has(x)&&!n.includes(x)));if(all&&both)b=Math.max(b,58)}
  if(!b&&n.length>=t.length&&t.every((w,j)=>n[j]===root(w)||swap[j]&&n[j]===root(swap[j][0])))b=(BIG[k]||5)+o.b;
  o.t+=Math.max(0,b-o.b)+9*o.n/Math.max(n.length,t.length)}
 if(here)for(const [i,o] of top){const k=L.kind[i];if(k==='step'&&L.slug[L.lesson[i-L.first.step]]===here)o.t+=4}
 top.sort((a,b)=>b[1].t-a[1].t||L.rows[a[0]].length-L.rows[b[0]].length);
 // Somebody else's document is never the best match while something of ours fits just as many of the words.
 const book=([i])=>/^(source|library)$/.test(L.kind[i]);if(top.length&&book(top[0])&&!only){const n=top[0][1].m,x=top.findIndex(h=>!book(h)&&h[1].m>=n&&h[1].t>20);if(x>0)top.unshift(...top.splice(x,1))}
 return Object.assign([...best&&!only?[best]:[],...top.slice(0,most).map(([i,o])=>Object.assign(Object.create(hit(i)),{score:o.t}))],{notes:best?[]:notes,words:[...lit],typed:t,count,total:total+(best&&!only?1:0),part:!whole})}

/* ---------- a pressure, a temperature, or both ---------- */
// "410a 118 psi", "r22 at 40 degrees", "410a 118 psi 52 f", "134a chart". The numbers come with the list: see charts() in make_index.py.
const AIR=14.696,lnp=p=>Math.log(p+AIR),inv=t=>1/(t+459.67),fahr=t=>(Math.round(t)<0?'\u2212':'')+Math.abs(Math.round(t))+'°F',psi=p=>p<-.5?T('{n} inches of vacuum',{n:Math.round(-p*2.036)}):T('{n} psig',{n:Math.max(0,Math.round(p))});
/** The boiling line of one refrigerant: at(°F) gives psig, back(psig) gives °F. A blend boils over a few degrees, so its vapor side has a line of its own. */
function boils(name,vapor){
 const g=L.D.charts.gas[name],t=g.t||L.D.charts.t,p=(vapor&&g.v||g.p||g.v).map(x=>x-AIR),n=p.length,seek=(a,x)=>{let i=1;while(i<n-1&&a[i]<x)i++;return i};
 return{lo:t[0],hi:t[n-1],min:p[0],max:p[n-1],only:!g.p,own:g.own,at:x=>{const i=seek(t,x);return Math.exp(lnp(p[i-1])+(lnp(p[i])-lnp(p[i-1]))*(inv(x)-inv(t[i-1]))/(inv(t[i])-inv(t[i-1])))-AIR},
  back:x=>{const i=seek(p,x);return 1/(inv(t[i-1])+(inv(t[i])-inv(t[i-1]))*(lnp(x)-lnp(p[i-1]))/(lnp(p[i])-lnp(p[i-1])))-459.67}}}
/** The refrigerant a text is about, and the text without it. A bare 22 or 32 is only a number, so those need their R. */
function gasIn(t){
 for(const [k,name] of Object.entries(L.D.charts.said)){const m=new RegExp(`\\b${k}\\b`).exec(t);if(m)return[name,t.replace(m[0],' ')]}
 for(const sure of [1,0])for(const name in L.D.charts.gas){const [,d,x]=/^R-(\d+)(\w*)$/.exec(name);if(!sure&&!x)continue;
  const m=new RegExp((sure?'\\b(?:r|hfc|hcfc|hfo|freon)[ -]*':'\\b')+d+(x?`(?:[ -]?${x.toLowerCase()})?`:'')+'(?![\\da-z.])(?! ?(?:psi|lb|pound|#|°|deg|f\\b))').exec(t);if(m)return[name,t.replace(m[0],' ')]}
 return null}
/** The answer to a text with a refrigerant and one or two readings in it. Null when it is about something else. */
function quick(text){
 if(!L.D.charts||!/\d|chart|tabla/i.test(text))return null;
 let t=' '+text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2212–]/g,'-').replace(/(\d),(\d{3})\b/g,'$1$2').replace(/[?!]/g,' ')+' ';
 const bare=/^\s*(?:(?:p[-\/ ]?t|pressure|pressures|pressure[- ]temperature|temperature[- ]pressure|refrigerant pressure|saturation) (?:chart|table)|tabla de presion(?:es)?)\s*$/.test(t),g=bare?['R-410A',' chart ']:gasIn(t);if(!g)return null;const [ref,rest]=g;t=rest;
 if(/\d ?(?:tons?|seer2?|v|vac|volts?|%|oz|ounces?|mfd|uf|microns?|cfm|amps?|hp|btus?|years?|inch|inches|ft|feet|gal|gallons?|")(?![a-z])/.test(t))return null;
 const c=boils(ref),nums=[];t.replace(/(^|[^\d.])(-?\d+(?:\.\d+)?)(?: ?(psia|psig|psi|#|lbs?(?![a-z])|pounds?|libras?|°? ?f(?![a-z])|°|degrees?|deg(?![a-z])|grados?))?/g,(m,a,v,u,i)=>{const w=[...t.slice(Math.max(0,i-18),i+1).matchAll(/(press\w*|presion|gauge|suction|succion|head|discharge|low side|high side)|(line|pipe|clamp|temp\w*|linea|tubo|liquid|liquido)/g)].pop();nums.push({v:+v-(u==='psia'?AIR:0),u:u?/^(psi|#|lb|pound|libra)/.test(u)?'p':'t':w?w[1]?'p':'t':'',lb:/^(lb|pound|libra)/.test(u||'')});return m});
 // Pounds can be a weight too.
 if(nums.some(n=>n.lb)&&/\b(charg\w*|weigh\w*|add\w*|recover\w*|cylinder|tank|scale|holds?|how (?:much|many)|carga|peso)\b/.test(t))return null;
 const hot=x=>x>=c.lo&&x<=c.hi,tight=x=>x>=c.min&&x<=c.max,C=L.D.charts,made=(why,n,s,a)=>({k:'answer',i:-1,n,s,h:hit(C[why==='sh'?'super':why==='sc'?'sub':'learn'][0]).h,where:'',also:[],more:'',a:{why,ref,...a}});
 const both=(p,x)=>({gas:ref,p:psi(p),t:fahr(x)}),boilsAt=(p,x)=>T('{gas} boils and condenses at {t} when it is at {p}.',both(p,x));
 if(!nums.length){
  if(t.replace(/\b(chart|table|tabla|pt|p-t|p\/t|pressures?|presion(?:es)?|temperatures?|temps?|saturation|sat|boiling|boils?|point|normal|operating|running|working|what|is|are|the|my|should|be|of|for|on|at|de|del|la|el|cual|es|a|an|in)\b|\//g,' ').trim()||!/chart|table|tabla|p[-\/ ]?t\b|press|presion|temp|satur|\bsat\b|boil/.test(t))return null;
  const x=Math.max(c.lo,Math.min(c.hi,40)),p=c.at(x);return made('chart',T('{gas} pressure chart',{gas:ref}),T('There is no one right pressure. It follows the temperature: {p} is {t}.',both(p,x)),{t:x,p})}
 if(nums.length===1){const {v,u}=nums[0],asP=u!=='t'&&tight(v),asT=u!=='p'&&hot(v);
  if(asP&&asT){const x=c.back(v),p=c.at(v);return made('pt',T('{p} is {t}, and {t2} is {p2}',{p:psi(v),t:fahr(x),t2:fahr(v),p2:psi(p)}),T('Where {gas} boils and condenses. Add psi or degrees to get just one.',{gas:ref}),{t:x,p:v,t2:v,p2:p})}
  if(asP){const x=c.back(v);return made('pt',T('{t} at {p}',both(v,x)),boilsAt(v,x),{t:x,p:v})}
  if(asT){const p=c.at(v);return made('pt',T('{p} at {t}',both(p,v)),boilsAt(p,v),{t:v,p})}
  return null}
 if(nums.length>2)return null;
 let [a,b]=nums;const far=(p,x)=>tight(p)?Math.abs(x-c.back(p)):1e9;if(a.u&&a.u===b.u)return null;if(a.u==='t'||b.u==='p'||!a.u&&!b.u&&far(b.v,a.v)<far(a.v,b.v))[a,b]=[b,a];
 if(!tight(a.v)||far(a.v,b.v)>110)return null;let sat=c.back(a.v);if(b.v>sat&&!c.only)sat=boils(ref,true).back(a.v);
 const n=Math.round((b.v-Math.round(sat))*10)/10,x={...both(a.v,sat),line:fahr(b.v),n:Math.abs(n)},y={t:sat,p:a.v,line:b.v};
 if(n>0)return made('sh',T('{n}°F of superheat',x),T('{gas} at {p} boils at {t}. The line is {line}, so the vapor has warmed {n} degrees past that.',x),y);
 if(c.only&&n<0)return null;
 return n?made('sc',T('{n}°F of subcooling',x),T('{gas} at {p} condenses at {t}. The line is {line}, so the liquid has cooled {n} degrees below that.',x),y)
  :made('pt',T('No superheat and no subcooling'),T('{gas} at {p} boils at {t}, and that is what the line reads. Liquid and vapor are in the pipe together.',x),y)}

/** More things than the list came with: new rows (sources), and other names for the ones there are (another language). [number, text, field] for each. */
function learn(kind,rows,said){
 const from=L.size,more=new Map;if(rows.length){L.first[kind]=from;L.count[kind]=rows.length;for(const r of rows){L.rows.push(r);L.kind.push(kind)}L.size+=rows.length}
 for(const [i,text,f] of said)for(const w of new Set(words(text)))if(f<2||!STOP.has(w)&&w.length>1){const l=more.get(w),x=(rows.length?from+i:i)*4+f;l?l.push(x):more.set(w,[x])}
 const add=[...more.keys()].sort(),V=[],P=[],got=[];let a=0,b=0;
 while(a<L.V.length||b<add.length){const v=L.V[a],w=add[b];if(b>=add.length||v<w){if(L.got[a])got[V.length]=L.got[a];V.push(v);P.push(L.P[a++])}else{const o=v===w?[...stands(a),...more.get(w)].sort((x,y)=>x-y):more.get(w);if(v===w)a++;got[V.length]=o;V.push(w);P.push('');b++}}
 Object.assign(L,{V,P,got,masks:null});L.once.clear()}

const Find={search,use(D){L=unpack(D);return L},learn,words,root,mark,slips,hit,get list(){return L}};
if(typeof module!=='undefined')module.exports=Find;
if(typeof window!=='undefined')window.Find=Find;
if(typeof document==='undefined'||!document.body)return;

/* ================================================== the panel ================================================== */
const doc=document,top=doc.documentElement,R=()=>window.Record,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slim=matchMedia('(max-width:53.75em)'),slug=/course\/([\w-]+)\.html/.exec(location.pathname)?.[1]||'';
const ICON={find:'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.500 15.500l5 5',wipe:'M6 6l12 12M18 6 6 18',back:'M20 12H4M10 6l-6 6 6 6',go:'M4 12h15M13 6l6 6-6 6',
 page:'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3',lesson:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',step:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M10 9l2-1.500V16',bench:'M4 15a8 8 0 1 1 16 0M12 15l4-5M4 19h16',skill:'M4 12l5 5L20 6',
 symptom:'M12 4 2.500 20h19zM12 10v5M12 17.500v.5',fault:'M14.500 6.500a4 4 0 0 1 5.300-3l-2.600 2.700 1.500 1.600L21.300 5a4 4 0 0 1-5.400 5L8 18a2.100 2.100 0 0 1-3-3z',call:'M6 4h4l2 5-2.500 1.500a11 11 0 0 0 4 4L15 12l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 4 6a2 2 0 0 1 2-2',
 question:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.700M12 16.500v.5',part:'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',building:'M4 21V8l8-5 8 5v13M9 21v-5h6v5M8 11h2M14 11h2',room:'M6 21V4h12v17M4 21h16M14 12.500v.5',
 word:'M4 18 8.500 6 13 18M5.500 14h6M20 18v-7M20 14.500a3 3 0 1 0-6 0 3 3 0 1 0 6 0',library:'M5 4h9a3 3 0 0 1 3 3v14H8a3 3 0 0 1-3-3zM5 18a3 3 0 0 1 3-3h9'};
const same={answer:'bench',topic:'question',job:'call',equip:'part',dc:'building',lab:'building',source:'library'},ic=(k,c='fdIc')=>`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]||ICON[same[k]]||ICON.page}"/></svg>`;
// What a kind is called, and the group it is listed in.
const KIND={answer:['Quick answer','answer'],page:['Page','pages'],lesson:['Lesson','learn'],step:['Step','learn'],bench:['Recovery bench','learn'],skill:['Skill','learn'],symptom:['Problem','fix'],fault:['Fault','fix'],call:['Service call','fix'],job:['Simulator','fix'],
 question:['Exam question','exam'],topic:['Exam topic','exam'],part:['Part','parts'],equip:['Equipment','places'],building:['Building','places'],room:['Room','places'],dc:['Data center','places'],lab:['Lab design','places'],word:['Word','read'],library:['Library','read'],source:['Source','read']};
const CHIP={parts:'Parts',learn:'Lessons',fix:'Problems',exam:'Exam',places:'Buildings',read:'Words',pages:'Pages'},GROUP={parts:'Parts',learn:'Lessons and steps',fix:'Problems and calls',exam:'Exam',places:'Buildings',read:'Words and sources',pages:'Pages'};
const ORDER=Object.keys(GROUP),SHOW={parts:4,learn:4,fix:3,exam:3,places:3,read:3,pages:3};
const label=h=>h.k==='step'?T('Step {n} of {of}',{n:h.no,of:h.of}):T(KIND[h.k][0]);

/* ---------- loading: the list only when somebody opens the search ---------- */
const got={};
const bring=f=>got[f]||(got[f]=new Promise((yes,no)=>{const s=doc.createElement('script');s.src=HERE+f;s.onload=yes;s.onerror=()=>{delete got[f];s.remove();no(new Error(f))};doc.head.append(s)}));
const look2=new Promise(yes=>{const l=doc.createElement('link');l.rel='stylesheet';l.href=HERE+'find.css';l.onload=l.onerror=()=>{styled=true;yes()};doc.head.append(l)});let styled=false;
const idle=f=>(window.requestIdleCallback||(g=>setTimeout(g,60)))(f,{timeout:900});
let listed=null;
/** Loads the list. The first search is always the slow one, so one is run here before anybody types. */
function ready(){return listed||(listed=(window.FindIndex?Promise.resolve():bring('index.data.js')).then(()=>{
  L=unpack(window.FindIndex);search('the high superhea capasitor',{here:slug});
  if(!/^en/i.test(top.lang||'en'))learn('',[],L.rows.flatMap((r,i)=>{const n=r.split('|',1)[0],t=T(n);return t===n?[]:[[i,t,0]]}));
  idle(more);const abc=[...'tcsrlhepfwagbmdionvuk'];const next=()=>{const c=abc.shift();if(c&&!L.once.has(c))search(c);if(abc.length)idle(next)};setTimeout(()=>idle(next),250)}).catch(e=>{listed=null;throw e}))}
/** What can wait: the sources, and what the record needs to say what was missed. */
function more(){
 const src=()=>{const l=Object.entries(window.Sources||{});if(!l.length||L.first.source)return;const c=s=>String(s??'').replace(/[|\n]/g,' ');
  learn('source',l.map(([id,s])=>`${c(s.short||s.title)}|${c([s.by,s.year].filter(Boolean).join(', ')+(s.note?'. '+s.note:''))}|${L.D.sources?'sources.html#'+id:c(s.url)}||${s.short&&s.short!==s.title?c(s.title).replace(/,/g,' '):''}|`),l.flatMap(([,s],i)=>[[i,`${s.short||''} ${s.title}`,0],[i,`${s.by||''} ${s.year||''} ${s.kind||''} ${s.note||''}`,3]]));if(on&&field.value.trim())draw()};
 (window.Sources?Promise.resolve():bring('sources.data.js')).then(src,()=>{});
 (window.Catalog?Promise.resolve():bring('catalog.data.js')).then(()=>window.Tally||bring('tally.js')).then(()=>{if(on&&!field.value.trim())draw()},()=>{})}

/* ---------- pieces ---------- */
const clean=new Map,tidy=w=>{let n=clean.get(w);if(!n){const l=w.toLowerCase();n=/^[a-z]+$/.test(l)?[l]:words(w);clean.set(w,n)}return n};
/** A text with the letters that were typed lit up. */
function glow(text,r){const q=r?.typed||[];if(!q.length)return esc(text);const lit=r.lit||(r.lit=new Set(r.words));
 return String(text).split(/([\p{L}\d][\p{L}\d'’./-]*)/u).map((w,i)=>{if(!(i%2))return esc(w);const n=tidy(w),a=n.length>1?n.join(''):n[0]||'';for(const t of q)if(t.length>1&&a.startsWith(t)){let at=0,k=0;while(at<w.length&&k<t.length)if(/[\p{L}\d/.]/u.test(w[at++]))k++;return`<b>${esc(w.slice(0,at))}</b>${esc(w.slice(at))}`}return n.some(x=>x.length>2&&lit.has(x))?`<b>${esc(w)}</b>`:esc(w)}).join('')}
const kin=h=>{const g=h.more.split(' ');return Object.fromEntries(['step','question','part','fault'].map((k,i)=>[k,g[i]&&g[i]!=='-'?numbers(g[i]).map(n=>hit(L.first[k]+n)):[]]))};
const pictured=h=>h.k==='part'&&L.D.pics?.[h.i-L.first.part]==='x';
/** The part whose picture goes with a part: its own, or the machine it sits on. */
const poses=h=>{const m=h.k==='part'&&!pictured(h)&&/pic:(\d+)/.exec(h.more);return m?hit(+m[1]):h};
const thumb=o=>{const h=poses(o);return pictured(h)?`<img class="fdThumb" src="${HERE}assets/find/small/${plainDash(h.n)}.webp" alt="" width="96" height="96" loading="lazy">`:ring(o)};
/** The round glass at the start of a row. A step carries its number, a lesson its place on the path, or a tick when it is done. */
const FACE=[[/^exam/,'question'],[/^faults|calls$/,'fault'],[/^bench|#pt$/,'bench'],[/^system|^inside|^data-center/,'building'],[/^library|^sources/,'library'],[/^course|^instructor|^class/,'lesson']];
function ring(h){const d=done(),n=h.k==='step'?h.no:h.k==='lesson'&&h.i-L.first.lesson<L.D.hvac?h.i-L.first.lesson+1:0,ok=h.k==='lesson'&&d.has(h.id);return`<span class="fdRing${ok?' fdOk':''} k-${h.k}">${ok?ic('skill'):n?n:ic(h.k==='page'&&FACE.find(f=>f[0].test(h.h))?.[1]||h.k)}</span>`}
let had=null;const done=()=>had||(had=new Set((()=>{try{return R()?R().tries():[]}catch{return[]}})().filter(t=>/^(lesson|check)$/.test(t.kind)&&!t.open&&!t.left).map(t=>t.ref)));
const away=h=>/^https?:/.test(h.h||''),link=h=>away(h)?h.h:HERE+(h.h||''),out=h=>away(h)?' target="_blank" rel="noopener"':'';
const PIC={data:'play/data-first',hospital:'play/hospital',mine:'play/mine',kitchen:'play/kitchen',cold:'play/cold',shop:'play/shop',house:'system-house',school:'system-school',all:'system-all',park:'system-all'};
/** The picture beside a hit, or nothing. */
function picture(h){
 if(pictured(h))return{src:`find/${plainDash(h.n)}`,alt:T('{part}, lit up on its machine',{part:T(h.n)}),lit:1};
 const seen=/pic:(\d+)/.exec(h.more);if(seen){const p=hit(+seen[1]);if(pictured(p))return{...picture(p)}}
 const s=h.k==='lesson'?h.id:h.k==='step'?L.slug[h.l]:h.at?L.slug[L.lesson[h.at-L.first.step]]:/^course\/([\w-]+)\.html/.exec(h.h||'')?.[1];if(s)return{src:(L.slug.indexOf(s)>=L.D.hvac?'../safety/':'play/')+s,alt:''};
 const b=/^system\.html#([a-z]+)/.exec(h.h||''),i=/inside=(\w+)/.exec(h.h||'');if(b)return{src:i&&/data|hospital|mine/.test(b[1])?`play/inside-${b[1]}`:PIC[b[1]]||PIC.all,alt:''};
 return/^bench/.test(h.h||'')?{src:'machine',alt:''}:/^design/.test(h.h||'')?{src:'lab-hero',alt:''}:/^data-center/.test(h.h||'')?{src:'play/data-first',alt:''}:/^inside/.test(h.h||'')?{src:'play/inside-mine',alt:''}:null}

/* ---------- one hit, up close ---------- */
const stepRow=h=>`<li><a href="${esc(link(h))}"><span class="fdRing">${h.no}</span><span><b>${esc(T(h.n))}</b><small>${esc(T(h.where))}</small></span></a></li>`;
const plainRow=h=>`<li><a href="${esc(link(h))}"${out(h)}>${ring(h)}<span><b>${esc(T(h.n))}</b><small>${esc(h.k==='question'?label(h):T(/^(equip|room)$/.test(h.k)&&h.s||h.where||h.s)||label(h))}</small></span></a></li>`;
const block=(t,inner,c='')=>inner?`<section class="${c}"><h3>${esc(T(t))}</h3>${inner}</section>`:'';
const rowsOf=(l,n)=>l.length?`<ul>${l.slice(0,n).map(h=>h.k==='step'?stepRow(h):plainRow(h)).join('')}</ul>`:'';
const aims=h=>h.more.split(' ').map(x=>x[0]==='='?hit(L.first.step+ +x.slice(1)):/^(fault|bench|page):/.test(x)?hit(+x.split(':')[1]):null).filter(Boolean);
/** The rooms and the machines of a building. They stand on the list under its name. */
const within=h=>{const at=x=>x.h.split('?')[0],of=k=>Array.from({length:L.count[k]||0},(_,i)=>hit(L.first[k]+i)).filter(x=>at(x)===at(h));return{rooms:of('room'),gear:of('equip')}};
const nextTo=h=>{const l=Array.from({length:L.count[h.k]},(_,i)=>hit(L.first[h.k]+i)).filter(x=>x.where===h.where),i=l.findIndex(x=>x.i===h.i),from=Math.max(0,Math.min(l.length-9,i-4));return l.slice(from,from+9).filter(x=>x.i!==h.i)};
const urgent=h=>h.k==='symptom'&&/ !/.test(h.more);
function about(h){
 if(h.k==='answer')return answer(h);
 const gas=gasWord(h),p=picture(h),g=h.k==='part'?kin(h):null;let verb='Open it',parts='',tail='';
 if(g){const s=g.step[0];verb=s?T('Work on it: step {n}',{n:s.no}):/^bench/.test(h.h)?T('See it on the bench'):T('See it on the machine');tail=s?s.where:h.where;
  parts=block('Where you work on it',rowsOf(g.step.slice(0,4).sort((a,b)=>a.i-b.i),4))+block('Goes with',g.part.length?`<div class="fdWith">${g.part.slice(0,6).map(x=>`<button type="button" data-to="${esc(x.n)}">${thumb(x)}<span>${esc(T(x.n))}</span></button>`).join('')}</div>`:'')+block('When it goes wrong',rowsOf(g.fault,3))+block('On the exam',rowsOf(g.question,3))}
 else if(h.k==='symptom'){const l=aims(h),go=l[0],can=l.filter(x=>x.k==='fault'),see=l.filter(x=>x.k!=='fault');tail=go?.k==='step'?go.where:go?.s||'';verb=go?.k==='step'?T('See it on the machine: step {n}',{n:go.no}):go?.k==='bench'?T('Try it on the bench'):T('Find it on a sick system');parts=block('What it can be',rowsOf(can,5))+block(can.length?'Where you learn it':'Where you learn to fix it',rowsOf(see,5))}
 else if(h.k==='fault'){verb=T('Find it on a sick system');parts=h.more?block('What fixes it',`<p>${esc(T(h.more.replace(/ ?pic:\d+/,'')))}</p>`):''}
 else if(h.k==='lesson'){const open=stopped(h.id),n=L.D.steps[h.i-L.first.lesson][1],at=L.first.step+L.D.steps.slice(0,h.i-L.first.lesson).reduce((t,x)=>t+x[1],0);verb=open?T('Keep going: step {n} of {of}',{n:open.step,of:n}):done().has(h.id)?T('Do it again'):T('Start: {n} steps',{n});parts=block('The steps',`<ol class="fdAll2">${Array.from({length:n},(_,i)=>stepRow(hit(at+i))).join('')}</ol>`,'fdWide')}
 else if(h.k==='step'){verb=T('Go to step {n}',{n:h.no});const l=[h.no>1&&hit(h.i-1),h.no<h.of&&hit(h.i+1)].filter(Boolean);parts=block('Before and after it',rowsOf(l,2))}
 else if(h.k==='question')verb=T('Answer it');
 else if(h.k==='word')verb=h.at?T('See it in the lesson'):T('Open the lesson');
 else if(h.k==='source')verb=away(h)?T('Open the source'):T('See where it is used');
 else if(h.k==='building'){const {rooms,gear}=within(h);verb=T('Open the building');parts=block('Walk through it',rowsOf(rooms,6))+block('What is in it',rowsOf(gear,rooms.length?6:12),rooms.length?'':'fdWide fdTwoUp')}
 else if(h.k==='room'||h.k==='equip'){verb=h.k==='room'?T('Walk in'):T('See it in the building');const l=nextTo(h);parts=block(h.k==='room'?'Other places in here':'Also in this building',rowsOf(l,8),'fdWide fdTwoUp')}
 else if(h.k==='call'||h.k==='job')verb=T('Take the call');
 else verb=T('Open it');
 const line=h.k==='question'?'':h.s,where=g||h.k==='symptom'?tail:h.k==='word'?h.at?hit(h.at).where:'':h.where||(h.at?hit(h.at).where:'');
 return`${p?`<figure class="fdPic${p.lit?' fdLit':''}"><img src="${HERE}assets/${p.src}.webp" alt="${esc(p.alt)}" width="720" height="450"></figure>`:''}<div class="fdSay${p?'':' fdBare'}${urgent(h)?' fdNow':''}"><p class="fdKind">${ic(h.k)}${esc(label(h))}</p><h2${h.n.length>46?' class="fdLong"':''}>${esc(T(h.n))}</h2>${line?`<p class="fdLine">${esc(T(line))}</p>`:''}${h.also.length&&h.k!=='source'?`<p class="fdAlso">${esc(T('Also called {names}',{names:h.also.slice(0,4).map(x=>T(x)).join(', ')}))}</p>`:''}
 <p class="fdActs"><a class="fdGo" href="${esc(link(h.k==='symptom'?aims(h)[0]||h:h))}"${out(h)}>${esc(verb)}${ic('go')}</a>${where&&where!==h.n?`<small>${esc(T(where))}</small>`:''}</p></div>${gas?dial(gas):''}${parts?`<div class="fdParts">${parts}</div>`:''}`}
/* ---------- a pressure answer, up close: the boiling line, with a reading you can slide ---------- */
let A=null;   // the reading that is on show
/** Gets a reading ready to draw: how wide the chart is, and how high. */
function chartOf(a){const c=boils(a.ref,a.why==='sh'),far=[a.t,a.line??a.t,a.t2??a.t],lo=Math.min(...far),hi=Math.max(...far),win=c.hi-c.lo<60?[c.lo,c.hi]:hi<96?[Math.max(c.lo,Math.min(-20,Math.floor(lo/10)*10-10)),110]:lo>54?[Math.min(40,Math.floor(lo/10)*10-10),Math.max(c.hi,Math.ceil(hi/10)*10+10)]:[Math.max(c.lo,Math.min(-20,lo-10)),Math.max(c.hi,hi+10)];
 if((a.line??0)>win[1]-8)win[1]=Math.ceil(a.line/10)*10+10;return{...a,win,from:Math.max(c.lo,win[0]),to:Math.min(c.hi,win[1])}}
/** Left of the line the refrigerant is liquid, right of it vapor. On the line it boils. */
function graph(a){
 const c=boils(a.ref,a.why==='sh'),W=720,H=372,l=104,r=26,t=16,b=48,[x0,x1]=a.win,y0=Math.min(0,c.at(a.from)),y1=c.at(a.to)*1.08,X=v=>l+(v-x0)/(x1-x0)*(W-l-r),Y=p=>H-b-(p-y0)/(y1-y0)*(H-t-b),n=v=>v.toFixed(1);
 let d='',g='';for(let i=0;i<=48;i++){const v=a.from+(a.to-a.from)*i/48;d+=(i?'L':'M')+n(X(v))+' '+n(Y(c.at(v)))}
 const spots=[[a.t,a.p],...a.t2!=null?[[a.t2,a.p2]]:[]],near1=v=>spots.some(q=>Math.abs(Y(v)-Y(q[1]))<30),near2=v=>spots.some(q=>Math.abs(X(v)-X(q[0]))<62);
 const sx=x1-x0>50?20:5,sy=[5,10,20,25,50,100,200].find(v=>(y1-y0)/v<=6)||200;
 for(let v=Math.ceil(x0/sx)*sx;v<x1;v+=sx)g+=`<path d="M${n(X(v))} ${t}V${H-b}"/>`+(near2(v)?'':`<text x="${n(X(v))}" y="${H-b+30}">${v<0?'\u2212'+-v:v}°</text>`);
 for(let v=Math.ceil(y0/sy)*sy;v<y1;v+=sy)g+=`<path d="M${l} ${n(Y(v))}H${W-r}"/>`+(near1(v)?'':`<text class="y" x="${l-12}" y="${n(Y(v)+7)}">${v<0?'\u2212'+-v:v}</text>`);
 const tag=(x,y,s,k)=>{const w=s.length*12.4+22;return`<g class="fdTag ${k}"><rect x="${n(Math.max(2,Math.min(W-w-2,x-w/2)))}" y="${n(Math.max(0,Math.min(H-34,y-17)))}" width="${n(w)}" height="34" rx="17"/><text x="${n(Math.max(2,Math.min(W-w-2,x-w/2))+w/2)}" y="${n(Math.max(0,Math.min(H-34,y-17))+24)}">${esc(s)}</text></g>`};
 const spot=(x,p,k='')=>`<path class="fdLead" d="M${l} ${n(Y(p))}H${n(X(x))}V${H-b}"/><circle class="fdHalo" cx="${n(X(x))}" cy="${n(Y(p))}" r="20"/><circle class="fdDot ${k}" cx="${n(X(x))}" cy="${n(Y(p))}" r="9"/>`;
 const gap=(m,x,y)=>{const s=T(m>0?'{n}° of superheat':'{n}° of subcooling',{n:Math.abs(m)}),w=s.length*12.4+22;return m>0?x+w+24<W?tag(x+24+w/2,y,s,'fdWarm'):tag(W-r-w/2,y+40,s,'fdWarm'):tag(Math.max(l+w/2+8,X(a.t)-w/2-24),y-38,s,'fdCold')};
 let over=a.t2!=null?spot(a.t2,a.p2,'two'):'';over+=spot(a.t,a.p);
 if(a.line!=null){const m=Math.round((a.line-Math.round(a.t))*10)/10,x=X(a.line),y=Y(a.p);over+=`<path class="fdSpan" d="M${n(X(a.t))} ${n(y)}H${n(x)}"/><circle class="fdDot fdLineDot" cx="${n(x)}" cy="${n(y)}" r="9"/>`+(m?gap(m,x,y):'')}
 const low=p=>p<-.5?`${Math.round(-p*2.036)} in. Hg`:`${Math.max(0,Math.round(p))} psig`;
 over+=tag(l-4,Y(a.p),low(a.p),'fdOn')+tag(X(a.t),H-b+20,fahr(a.t),'fdOn');
 if(a.t2!=null)over+=tag(l-4,Y(a.p2),low(a.p2),'')+tag(X(a.t2),H-b+20,fahr(a.t2),'');
 return`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="fd-hot" gradientUnits="userSpaceOnUse" x1="${n(X(20))}" x2="${n(X(120))}"><stop class="fdC0" offset="0"/><stop class="fdC1" offset="1"/></linearGradient></defs><g class="fdGrid">${g}</g><text class="fdSide" x="${l+18}" y="${t+34}">${esc(T('Liquid'))}</text><text class="fdSide end" x="${W-r-14}" y="${H-b-18}">${esc(T('Vapor'))}</text><path class="fdGlow" d="${d}"/><path class="fdCurve" d="${d}"/>${over}</svg>`}
const heard=a=>T('{t}, {p}',{t:fahr(a.t),p:psi(a.p)});
/** The chart and its slider. */
const dial=a=>{A=chartOf(a);const c=boils(a.ref);return`<figure class="fdGraph"><div>${graph(A)}</div><label><input type="range" style="--a:${((104+(A.from-A.win[0])/(A.win[1]-A.win[0])*590)/7.2).toFixed(2)}%;--w:${((A.to-A.from)/(A.win[1]-A.win[0])*590/7.2).toFixed(2)}%" min="${Math.ceil(A.from)}" max="${Math.floor(A.to)}" step="1" value="${Math.round(a.t)}" aria-valuetext="${esc(heard(a))}"><span>${esc(T('Slide it, and watch the pressure follow'))}</span></label><figcaption>${esc(c.own?T('This is the rounded chart the lessons use. On a job, use the chart for the refrigerant on the data plate.'):c.only?T('Vapor pressure from the makers’ chart, 32 to 60°F.'):T('Worked out from the published equation for {gas}, at sea level.',{gas:a.ref}))}</figcaption></figure>`};
function slide(e){if(!A||e.target.type!=='range')return;const c=boils(A.ref,A.why==='sh');A.t=+e.target.value;A.p=c.at(A.t);delete A.t2;$('.fdGraph>div',pane).innerHTML=graph(A);e.target.setAttribute('aria-valuetext',heard(A))}
/** The word for a refrigerant brings its chart. */
const gasWord=h=>h.k==='word'&&L.D.charts?.gas[h.n]?{ref:h.n,why:'chart',t:40,p:boils(h.n).at(40)}:null;
function answer(h){
 const a=h.a,C=L.D.charts,l=(a.why==='sh'?C.super:a.why==='sc'?C.sub:C.learn).map(hit),ask=n=>a.why==='chart'?`${n} chart`:a.line!=null?`${n} ${Math.round(a.p)} psi ${a.line} f`:/^\d+°F|^−/.test(h.n)&&a.t2==null?`${n} ${Math.round(a.p)} psi`:`${n} ${Math.round(a.t2??a.t)} f`,more=Object.keys(C.gas).filter(n=>n!==a.ref&&quick(ask(n)));
 return`<div class="fdSay fdBare"><p class="fdKind">${ic('bench')}${esc(label(h))}<b>${esc(a.ref)}</b></p><h2${h.n.length>32?' class="fdLong"':''}>${esc(h.n)}</h2><p class="fdLine">${esc(h.s)}</p></div>${dial(a)}<div class="fdParts">${block(a.why==='chart'?'Another refrigerant':'The same reading on another refrigerant',`<p class="fdGas">${more.map(n=>`<button type="button" data-to="${esc(ask(n))}">${esc(n)}</button>`).join('')}</p>`,'fdWide')}${block('Where you learn it',rowsOf(l.filter(x=>x.k!=='symptom'),3))}${block('When it is too high or too low',rowsOf(l.filter(x=>x.k==='symptom'),2))}</div>`}
/** The step of a lesson they left open. */
const stopped=ref=>{let t=null;try{t=R()?.open('lesson',ref)}catch{}return t&&Number.isInteger(t.place?.step)&&t.place.step>0?{step:t.place.step+1,t}:null};

/* ---------- the panel ---------- */
let box=null,field,list,pane,chips,note,live,wipe,opener=null,on=false,cur=-1,hits=[],found=null,only='',deep=false,shown=null,late=0,busy=0,near=null,rest=null,wait=0,soon=0,moved=false;
const emit=n=>doc.dispatchEvent(new CustomEvent(n)),$=(s,r=box)=>r.querySelector(s),$$=(s,r=box)=>[...r.querySelectorAll(s)];
function build(){
 box=doc.createElement('div');box.className='fdBox';box.hidden=true;box.tabIndex=-1;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',T('Find anything'));
 box.innerHTML=`<div class="fdTop"><button type="button" class="fdBack" data-do="back" aria-label="${esc(T('Back'))}">${ic('back')}</button><div class="fdField">${ic('find')}<input type="text" role="combobox" aria-expanded="true" aria-controls="fd-list" aria-autocomplete="list" aria-label="${esc(T('Find anything'))}" aria-describedby="fd-safe" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(T('A part, a problem, a lesson'))}"><button type="button" class="fdWipe" data-do="wipe" aria-label="${esc(T('Clear'))}" hidden>${ic('wipe')}</button></div><button type="button" class="fdShut" data-do="shut">${esc(T('Close'))}<kbd>Esc</kbd></button></div>
 <div class="fdLeft"><div class="fdChips" role="group" aria-label="${esc(T('Show only'))}"><button type="button" data-only="" aria-pressed="true">${esc(T('All'))} <i></i></button>${ORDER.map(k=>`<button type="button" data-only="${k}" aria-pressed="false" hidden>${esc(T(CHIP[k]))} <i></i></button>`).join('')}</div><div class="fdNote"></div><div class="fdList" id="fd-list" role="listbox" aria-label="${esc(T('What was found'))}"></div></div>
 <div class="fdPane" role="region" aria-label="${esc(T('More about it'))}"></div>
 <div class="fdFoot"><span class="fdKeys"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd>${esc(T('Move'))}</span><span><kbd>Enter</kbd>${esc(T('Open'))}</span><span><kbd>&rarr;</kbd>${esc(T('Look inside'))}</span></span><span id="fd-safe">${esc(T('Nothing you type leaves this device.'))}</span></div><p class="fdLive" role="status"></p>`;
 field=$('input');list=$('.fdList');pane=$('.fdPane');chips=$$('.fdChips button');note=$('.fdNote');live=$('.fdLive');wipe=$('.fdWipe');
 field.addEventListener('input',()=>{only='';busy=0;draw()});
 box.addEventListener('keydown',keys);box.addEventListener('click',press);
 // A row lights up when the pointer moves over it, not when a new list appears under a pointer that stands still.
 list.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||slim.matches)return;const a=e.target.closest('.fdHit');if(!a||+a.dataset.i===cur)return;clearTimeout(near);near=setTimeout(()=>{if(on&&a.isConnected)pick(+a.dataset.i,false)},45)});
 list.addEventListener('pointerleave',()=>clearTimeout(near));list.addEventListener('scroll',()=>{moved=true},{passive:true});
 // The page under the panel stays where it is.
 box.addEventListener('wheel',e=>{if(!e.target.closest('.fdList,.fdPane'))e.preventDefault()},{passive:false});
 pane.addEventListener('input',slide);
 pane.addEventListener('error',e=>{if(e.target.tagName==='IMG')(e.target.closest('figure')||e.target).remove()},true);list.addEventListener('error',e=>{if(e.target.tagName==='IMG')(e.target.closest('.fdShot')||e.target).classList.add('fdGone')},true)}

/** Shows the panel. `from` gets the focus back when it closes. */
function open(from,text=''){
 if(on){if(!box.hidden)Menu.typed();if(text){field.value=text;only='';draw()}field.focus();return Promise.resolve()}
 opener=from&&from.focus?from:doc.activeElement;on=true;had=null;if(!box)build();
 // A lesson in full screen would cover the search, so that ends first.
 const full=doc.fullscreenElement&&Promise.resolve(doc.exitFullscreen()).catch(()=>{});
 return styled&&!full?Promise.resolve(show(text)):Promise.all([look2,full]).then(()=>{if(on)show(text)})}
function show(text){
 top.append(box);Menu.cover('find',true);emit('find:open');box.hidden=false;
 const k=Menu.typed();text+=k.t;busy=k.go&&text.trim()?1:0;   // what they typed on the way here
 only='';undeep();field.value=text;field.focus({preventScroll:true});if(text)field.setSelectionRange(text.length,text.length);
 cur=-1;shown=null;if(L)draw();else{list.innerHTML=`<p class="fdWait">${esc(T('Getting the list'))}</p>`;pane.innerHTML=''}
 ready().then(()=>{if(on){draw();if(busy){busy=0;choose()}}},()=>{if(on)list.innerHTML=`<p class="fdNone"><b>${esc(T('The list did not load.'))}</b> <a href="${HERE}course.html">${esc(T('See all the lessons'))}</a></p>`})}
/** Puts it away. `quiet`: the focus is going somewhere else. */
function close(quiet){
 if(!on)return;on=false;clearTimeout(late);clearTimeout(near);busy=0;if(!box||box.hidden)Menu.typed();
 if(box){box.hidden=true;live.textContent=''}Menu.cover('find',false,quiet===true);
 emit('find:close');if(quiet!==true&&opener?.isConnected)opener.focus({preventScroll:true})}
doc.addEventListener('menu:open',()=>close(true));

/* ---------- drawing ---------- */
const shot=h=>{const p=/^(part|symptom|word|fault)$/.test(h.k)&&picture(h);if(p&&p.lit)return`<span class="fdShot"><img src="${HERE}assets/${p.src}.webp" alt="" width="720" height="450"></span>`;
 // On a phone the answer itself is in the row, so nobody has to press to see it.
 const a=slim.matches&&(h.a||gasWord(h));return a?`<span class="fdShot fdMini fdGraph">${graph(chartOf(a)).replace(/fd-hot/g,'fd-hot2')}</span>`:''};
/** The page they are on, down to the step of the lesson. */
const here=h=>{const a=Menu.here(),b=h.h||'';return b&&(h.k==='step'?b.split('#')[0]===a.h&&h.no===a.step:b===a.h)};
/** One row. big: the best hit. */
function row(h,big,mute){
 const i=hits.push(h)-1,at=here(h)&&`<i class="fdHere">${esc(T('You are here'))}</i>`,sub=h.k==='question'?'':h.k==='step'||h.k==='equip'||h.k==='room'||h.k==='call'?T(h.where):h.s?T(h.s):h.where?T(h.where):'';
 return`<a role="option" class="fdHit${big?' fdBig':''}${h.k==='question'?' fdTwo':''}${urgent(h)?' fdNow':''}${/^(symptom|word|fault)$/.test(h.k)?' fdSays':''}" id="fd-${i}" data-i="${i}" aria-selected="false" tabindex="-1" href="${esc(link(h.k==='symptom'?aims(h)[0]||h:h))}"${out(h)}>${big&&shot(h)||thumb(h)}<span class="fdT"><b>${glow(T(h.n),found)}</b>${sub?`<small>${big?esc(sub):glow(sub,found)}</small>`:''}${mute&&at||''}</span>${mute?'':at||`<i>${esc(label(h))}</i>`}</a>`}
const group=(k,title,inner)=>`<div role="group" aria-labelledby="fd-g-${k}"><h3 id="fd-g-${k}">${esc(T(title))}</h3>${inner}</div>`;
function draw(){
 const text=field.value;wipe.hidden=!text;if(!L)return;box.classList.toggle('fdIdle',!text.trim());hits=[];cur=-1;rest=null;clearTimeout(wait);
 if(!text.trim()){home();return}
 const r=found=search(text,{here:slug,only:only?k=>KIND[k][1]===only:null,most:only?80:48}),n={};for(const k in r.count){const g=KIND[k][1];n[g]=(n[g]||0)+r.count[k]}
 for(const b of chips){const k=b.dataset.only,c=k?n[k]||0:r.total;b.hidden=!c;b.setAttribute('aria-pressed',String(k===only));b.lastElementChild.textContent=c||''}
 if(r.length&&!only&&WHERE.test(text)){const b=lately();r.unshift(b);n[KIND[b.k][1]]=(n[KIND[b.k][1]]||0)+1}
 const lost=r.length&&!only&&!r.part&&text.trim().length>4&&(r[0].score??99)<5||r.part&&(r[0]?.score??99)<5;   // something was found, but none of it is about this
 const m=r.notes.filter(x=>x.say)[0],e=/^en/i.test(top.lang||'en')&&r.notes.filter(x=>x.es)[0],f=r.notes.filter(x=>x.fixed)[0];
 note.innerHTML=m?esc(T(m.say)):e?esc(T('“{a}” is “{b}” in English.',{a:e.from,b:e.es})):f&&r.length?esc(T('Showing “{a}”. You typed “{b}”.',{a:f.fixed,b:f.from})):'';
 if(!r.length||lost){found=null;list.innerHTML=`<div class="fdNone"><b>${esc(T(lost?'Not sure what you mean by “{text}”.':'Nothing here is called “{text}”.',{text:text.trim()}))}</b><p>${esc(T('Try one word, or the name on the part. Slang works too.'))}</p></div>`+tilesOf()+(slim.matches?gallery(4):'');pane.innerHTML=slim.matches?'':gallery(9);shown=null;clearTimeout(soon);for(const b of chips)b.hidden=true;tell(T('Nothing found.'));return}
 // The rows in sight come first, the rest and the close-up a moment later. Another letter in between, and they are never made.
 const parts=[];
 if(only)for(let i=0;i<r.length;i+=9)parts.push(()=>r.slice(i,i+9).map((h,j)=>row(h,!i&&!j)).join(''));
 else{parts.push(()=>group('best','Best match',row(r[0],true)));const by=new Map;for(const h of r.slice(1)){const g=KIND[h.k][1];by.has(g)?by.get(g).push(h):by.set(g,[h])}
  if(r[0].k==='building'&&by.has('places')){const l=by.get('places');by.delete('places');const rest=[...by];by.clear();by.set('places',l);for(const [g,x] of rest)by.set(g,x)}
  for(const [g,l] of by)parts.push(()=>{const some=l.slice(0,SHOW[g]).map(h=>row(h)).join(''),left=n[g]-(KIND[r[0].k][1]===g?1:0);return group(g,GROUP[g],some+(left>SHOW[g]?all(g,n[g]):''))})}
 let now='';while(parts.length&&hits.length<6)now+=parts.shift()();
 list.innerHTML=only?group('only',GROUP[only],now):now;if(moved){list.scrollTop=0;moved=false}
 pick(0,false,true);if(parts.length)rest=()=>{rest=null;clearTimeout(wait);const more=parts.map(f=>f()).join('');(only?list.firstElementChild:list).insertAdjacentHTML('beforeend',more)};wait=setTimeout(()=>rest?.(),45);
 tell(r.total===1?T('One thing found: {name}, {kind}. Enter opens it.',{name:T(r[0].n),kind:label(r[0])}):T('{n} things found. First: {name}, {kind}. Enter opens it.',{n:r.total,name:T(r[0].n),kind:label(r[0])}))}
function all(g,n){const i=hits.push({all:g})-1;return`<div role="option" class="fdHit fdEvery" id="fd-${i}" data-i="${i}" aria-selected="false">${esc(T('Show all {n}',{n}))}</div>`}
/** Said once the typing stops, so a screen reader is not talked over. */
function tell(t){clearTimeout(late);late=setTimeout(()=>{live.textContent=t},700)}
/** Lights up a row and shows it on the right. first: the list is new, so the reader has not moved to it yet. */
function pick(i,scroll=true,first){
 const a=list.querySelector(`#fd-${i}`);if(!a)return;list.querySelector('[aria-selected=true]')?.setAttribute('aria-selected','false');a.setAttribute('aria-selected','true');cur=i;
 if(first)field.removeAttribute('aria-activedescendant');else field.setAttribute('aria-activedescendant',a.id);if(scroll)a.scrollIntoView({block:'nearest'});
 const h=hits[i];if(slim.matches||h.all||h===shown)return;shown=h;const put=()=>{if(shown===h&&on){pane.innerHTML=h.html||about(h);pane.scrollTop=0}};clearTimeout(soon);first?soon=setTimeout(put,60):put()}
const move=d=>{rest?.();if(hits.length)pick(cur<0?0:Math.max(0,Math.min(hits.length-1,cur+d)))};

/* ---------- before anything is typed ---------- */
const tries=()=>{try{return R()?R().tries():[]}catch{return[]}};
const own=(k,n,s,h,x={})=>Object.assign(Object.create({k,n,s,h,where:'',also:[],more:'',i:-1}),x);
const WHERE=/\b(leave|left) off\b|^\s*(continue|resume|keep going|continuar|seguir|where was i)\b/i;
/** The place where they stopped, or what comes next, as a row. */
function lately(){
 const to=Menu.go(),ref=to.ref||/course\/([\w-]+)\.html/.exec(to.h)?.[1],i=L.slug.indexOf(ref);
 return Object.assign(own(i>=0?'lesson':'page',T(to.t),to.step?T(to.ask?'Question {n} of {of}':'Step {n} of {of}',{n:to.step,of:to.of}):i>=0?T('{n} steps on a machine you can run',{n:L.D.steps[i][1]}):'',to.h,i>=0?{i:L.first.lesson+i,id:ref}:{}),{to})}
function home(){
 found=null;note.textContent='';for(const b of chips)b.hidden=true;const l=tries(),back=lately(),to=back.to,why=Menu.why(to);
 let html=group('back',why,row(back,true,true).replace(/<\/span><\/a>$/,`${to.step&&to.of?`<span class="fdDone" style="--p:${to.step/to.of}"></span>`:''}</span></a>`));
 if(window.Tally&&window.Catalog){let weak=[],miss=0;try{weak=Tally.skills(l).filter(s=>s.level==='weak'&&(s.learn||s.drill)).slice(0,3);miss=Tally.missed(l).length}catch{}
  const rows=weak.map(s=>{const a=s.learn||s.drill;return row(own('skill',s.name,T('{r} of {n} right the first time',{r:s.right,n:s.seen}),a.h),false,true)});if(miss)rows.unshift(row(own('question',miss===1?T('One exam question you missed'):T('{n} exam questions you missed',{n:miss}),'','exam.html#misses'),false,true));
  if(rows.length)html+=group('miss','What you missed lately',rows.slice(0,3).join(''))}
 html+=tilesOf();
 list.innerHTML=html+tryThese()+(slim.matches?gallery(4):'');list.scrollTop=0;field.removeAttribute('aria-activedescendant');cur=-1;shown=null;clearTimeout(late);
 if(!slim.matches)pane.innerHTML=gallery(9)}
const tilesOf=()=>group('most','Most people want',`<div class="fdTiles" role="presentation">${(L.D.want||[]).map(n=>row(own(...['k','n','s','h'].map(k=>k==='s'?'':hit(n)[k])),false,true)).join('')}</div>`);
const tryThese=()=>`<div class="fdTry"><h3>${esc(T('Type it the way you say it'))}</h3>${['low on gas','why is my superheat high','capasitor','410','swamp cooler'].map(t=>`<button type="button" data-to="${esc(T(t))}">${esc(T(t))}</button>`).join('')}</div>`;
const gallery=n=>L.D.show?.length?`<div class="fdWall"><h2>${esc(T('Any part, lit up on its machine'))}</h2><div>${L.D.show.slice(0,n).map(p=>hit(p)).filter(pictured).map(h=>`<button type="button" data-to="${esc(T(h.n))}"><img src="${HERE}assets/find/${plainDash(h.n)}.webp" alt="" width="720" height="450" loading="lazy"><span>${esc(T(h.n))}</span></button>`).join('')}</div></div>`:'';

/* ---------- pressing things ---------- */
const plain=e=>!(e&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0));
const SEE=/^(answer|part|symptom|word|fault|source|equip|question)$/;   // on a phone these are read here first. Everything else opens
const visit=u=>Menu.visit(u);
function choose(e){
 if(cur<0&&!field.value.trim())return;   // nothing typed and nothing picked: Enter opens nothing
 if(!L){busy=1;return}const h=hits[cur<0?0:cur];if(!h)return;if(h.all){narrow(h.all);return}
 if(slim.matches&&!e&&SEE.test(h.k)){dive(h);return}const u=link(h.k==='symptom'?aims(h)[0]||h:h);if(away(h)||e&&!plain(e))window.open(u,'_blank','noopener');else visit(u)}
function narrow(k){only=k;draw();field.focus({preventScroll:true})}
/** On a phone: one hit takes the whole screen. */
function dive(h){deep=true;box.classList.add('fdDeep');pane.innerHTML=about(h);pane.scrollTop=0;shown=h;const t=$('h2',pane);t.tabIndex=-1;t.focus({preventScroll:true})}
function undeep(){if(!deep)return false;deep=false;box.classList.remove('fdDeep');pane.innerHTML='';shown=null;const a=list.querySelector('[aria-selected=true]');a?.scrollIntoView({block:'nearest'});(a||field).focus({preventScroll:true});return true}   // back on the row they came from
function press(e){
 const b=e.target.closest('button,a,.fdHit');if(!b)return;const act=b.dataset.do;
 if(act==='shut')close();else if(act==='back')deep?undeep():close();else if(act==='wipe'){field.value='';only='';draw();field.focus()}
 else if(b.dataset.only!==undefined)narrow(b.dataset.only);
 else if(b.dataset.to){undeep();only='';field.value=b.dataset.to;draw();slim.matches?list.scrollTop=0:field.focus({preventScroll:true})}
 else if(b.classList.contains('fdHit')){const h=hits[+b.dataset.i];if(h.all){e.preventDefault();narrow(h.all);return}if(!plain(e)||away(h)&&!slim.matches)return;e.preventDefault();cur=+b.dataset.i;if(slim.matches&&SEE.test(h.k)&&!h.html)dive(h);else visit(b.href)}
 else if(b.tagName==='A'&&plain(e)&&b.target!=='_blank'){e.preventDefault();visit(b.href)}}

/* ---------- keys ---------- */
const stops=()=>$$('input,button,a[href]:not([role=option])').filter(e=>e.getClientRects().length);
function keys(e,t=e.target){
 const k=e.key;if(e.isComposing)return;e.stopPropagation();   // the machine under the panel listens to the arrows too
 if(k==='Escape'){e.preventDefault();deep?undeep():close();return}
 if(k==='Tab'){const l=stops(),i=l.indexOf(t),to=e.shiftKey?i<=0?l[l.length-1]:null:i===l.length-1||i<0?l[0]:null;if(to){e.preventDefault();to.focus()}return}
 if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='k'){e.preventDefault();field.focus();field.select();return}
 // The focus is on the panel itself after a click on plain text in it, and on a row when they come back from a hit on a phone. The keys go on as if it were in the field.
 if(t===box||t.classList.contains('fdHit')&&/^Arrow|^Page/.test(k)){if(/^(Shift|Control|Alt|Meta|Enter| )$/.test(k))return;field.focus({preventScroll:true});if(k.length===1&&k!=='/')return;t=field}
 if(k==='/'&&t===field&&e.target!==field){e.preventDefault();return}
 if(t===field){
  if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();move(k==='ArrowDown'?1:-1)}else if(k==='PageDown'||k==='PageUp'){e.preventDefault();move(k==='PageDown'?6:-6)}
  else if(k==='Enter'){e.preventDefault();choose(plain(e)?null:e)}
  else if(k==='ArrowRight'&&!e.shiftKey&&!slim.matches&&t.selectionStart===t.value.length&&t.selectionEnd===t.value.length){const a=$('a,button,input',pane);if(a){e.preventDefault();a.focus()}}
  return}
 if(k==='/'){e.preventDefault();field.focus();return}
 if(!/^Arrow/.test(k)||t.type==='range')return;const l=stops().filter(x=>x.parentElement===t.parentElement||pane.contains(t)&&pane.contains(x)),i=l.indexOf(t);
 if(pane.contains(t)&&k==='ArrowLeft'&&!t.closest('.fdWith,.fdWall')){e.preventDefault();field.focus();return}
 const to=l[i+(k==='ArrowDown'||k==='ArrowRight'?1:-1)];if(to){e.preventDefault();to.focus()}else if(k==='ArrowUp'||k==='ArrowLeft'){e.preventDefault();field.focus()}else if(!pane.contains(t)&&k==='ArrowDown'){e.preventDefault();field.focus();move(0)}}
/* While the search is open the page behind has none of the keys, wherever the focus went. With the focus on the bar, Tab, Enter and the arrows work there. */
addEventListener('keydown',e=>{
 if(!on||!box||box.hidden||window.mnKeys||e.ctrlKey||e.metaKey||e.altKey||box.contains(e.target))return;const inBar=e.target.closest?.('.mn');e.stopImmediatePropagation();
 if(!inBar||e.key==='Escape'||e.key.length===1&&e.key!==' ')keys(e,box)},true);
Object.assign(Find,{open,close,ready,up:()=>deep&&undeep()});Object.defineProperty(Find,'on',{get:()=>on});
})();
