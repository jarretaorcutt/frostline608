// Checks the "Go deeper" text: every claim has a source, every source is real enough to open, and none is left over.
// Run: node tests/deeper.js [--publish] [file.json ...]   With no file it checks everything in src/deeper/.
// A source has "opened" (the page itself was read that day) or "excerpt" (only passages from it were seen).
// "recheck": true marks a page on a site this network refused, read through a search tool. It has to be opened directly.
// Run with --publish before it goes live: that fails until every source has been opened.
const fs=require('fs'),path=require('path'),M=require('../system/model.js'),dir=path.join(__dirname,'../src/deeper');
const args=process.argv.slice(2),PUBLISH=args.includes('--publish'),named=args.filter(a=>!a.startsWith('--'));
const files=named.length?named:fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(f=>path.join(dir,f));
const WHERE=['overview','substation','hall','racks','chillers','drycoolers','tower','water','generators','batteries','roof','fence','home','heatreuse','control'];
const KIND=['peer reviewed','preprint','research','government','standard','grid rules','law','industry','news'];
const DAY=/^\d{4}-\d\d-\d\d$/,LONG=300;          // A claim longer than this will not fit on a card.
let bad=0;const str=v=>typeof v==='string'&&v.trim().length>0;
const link=u=>{if(!str(u)||/\s/.test(u))return false;try{const x=new URL(u);return x.protocol==='https:'&&/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(x.hostname)&&!x.username}catch(e){return false}};
const day=s=>str(s)&&DAY.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
if(!files.length){bad++;console.log('FAIL no files in src/deeper')}
for(const file of files){
 const name=path.basename(file),fail=m=>{bad++;console.log(`FAIL ${name}: ${m}`)};let d;
 try{d=JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){fail('not valid JSON: '+e.message);continue}
 const src=d.sources||{},used=new Set();let claims=0;
 const cite=(c,at)=>{if(!Array.isArray(c)||!c.length)return fail(`${at} has no citation`);
  if(new Set(c).size<c.length)fail(`${at} cites one source twice`);
  for(const id of c){used.add(id);if(!Object.hasOwn(src,id))fail(`${at} cites "${id}", which is not in sources`)}};
 const claim=(o,at)=>{claims++;if(!o||!str(o.t))return fail(`${at} has no text`);if(o.t.length>LONG)fail(`${at} is ${o.t.length} characters, over ${LONG}`);cite(o.c,at)};
 const list=(a,at,least=1)=>{if(!Array.isArray(a)||a.length<least)return fail(`${at} needs at least ${least}`);a.forEach((o,i)=>claim(o,`${at}[${i}]`))};
 for(const k of ['title','intro','local'])if(!str(d[k]))fail(`${k} is missing`);
 if(!day(d.asof))fail('asof is not a date');
 // Chapters
 const ch=d.chapters||[],seen=new Set();if(ch.length<10||ch.length>14)fail(`${ch.length} chapters, want 10 to 14`);
 for(const c of ch){const at=c.key||'(no key)';if(!/^[a-z][a-z0-9-]*$/.test(c.key||''))fail(`${at}: bad key`);if(seen.has(c.key))fail(`${at}: key used twice`);seen.add(c.key);
  for(const k of ['title','worry','case','tryText'])if(!str(c[k]))fail(`${at}: ${k} is missing`);
  if(!WHERE.includes(c.where))fail(`${at}: where is "${c.where}"`);
  cite(c.caseC,`${at}: case`);
  for(const k of ['science','good','limits'])list(c[k],`${at}: ${k}`,2);
  list(c.law,`${at}: law`);for(const [i,l] of (c.law||[]).entries()){if(!str(l.place)||!str(l.status))fail(`${at}: law[${i}] needs a place and a status`);if(!Number.isInteger(l.year)||l.year<1970||l.year>2027)fail(`${at}: law[${i}] year is ${l.year}`)}
  claim(c.number,`${at}: number`);if(!str(c.number&&c.number.v))fail(`${at}: number has no value`);
  for(const k of [c.try,...(c.tryAlso||[])])if(!Object.hasOwn(M.START.data,k))fail(`${at}: "${k}" is not a setting on the data center page`);
  if(!Array.isArray(c.ask)||c.ask.length<2||c.ask.some(q=>!str(q)||!q.trim().endsWith('?')))fail(`${at}: ask needs two or more questions`)}
 // Dates and checklist
 list(d.nevada,'nevada');(d.nevada||[]).forEach((n,i)=>{if(!day(n.date))fail(`nevada[${i}] date is "${n.date}"`);if(i&&n.date<d.nevada[i-1].date)fail(`nevada[${i}] is out of order`);if(!!n.ahead!==(n.date>d.asof))fail(`nevada[${i}] "ahead" does not match its date`)});
 list(d.checklist,'checklist');const asked=new Set();   // Each line names its chapter, so the page can link the two.
 (d.checklist||[]).forEach((n,i)=>{asked.add(n.ch);if(!seen.has(n.ch))fail(`checklist[${i}] points to "${n.ch}", which is not a chapter`)});
 for(const k of seen)if(!asked.has(k))fail(`${k}: nothing on the checklist`);
 // Sources
 const toOpen=[];
 for(const [id,s] of Object.entries(src)){for(const k of ['title','by'])if(!str(s[k]))fail(`source ${id}: ${k} is missing`);
  if(!Number.isInteger(s.year)||s.year<1970||s.year>2027)fail(`source ${id}: year is "${s.year}"`);
  if(!link(s.url))fail(`source ${id}: "${s.url}" is not a working https link format`);if(!KIND.includes(s.kind))fail(`source ${id}: kind is "${s.kind}"`);
  const seenAs=['opened','excerpt'].filter(k=>k in s);if(seenAs.length!==1||!day(s[seenAs[0]]))fail(`source ${id}: needs one date, either opened or excerpt`);else if(seenAs[0]==='excerpt'||s.recheck)toOpen.push(id);
  if(!used.has(id))fail(`source ${id} is never used`)}
 const urls=Object.values(src).map(s=>s.url);urls.forEach((u,i)=>{if(urls.indexOf(u)!==i)fail(`two sources share ${u}`)});
 // House style: no em dashes, no empty strings, plain quotes only where the page expects them.
 (function walk(o,at){if(typeof o==='string'){if(/\u2014/.test(o))fail(`${at} has an em dash`);if(!o.trim())fail(`${at} is empty`);if(/ {2}|undefined|NaN|TODO|TKTK/.test(o))fail(`${at} looks unfinished: ${o.slice(0,60)}`)}
  else if(o&&typeof o==='object')for(const [k,v] of Object.entries(o))walk(v,at?`${at}.${k}`:k)})(d,'');
 if(PUBLISH)for(const id of toOpen)fail(`source ${id} has not been opened yet: ${src[id].url}`);
 console.log(`${name}: ${ch.length} chapters, ${claims} claims, ${Object.keys(src).length} sources`+(toOpen.length&&!PUBLISH?`, ${toOpen.length} still to open before it goes live`:''));
}
if(bad){console.log(`${bad} problem${bad===1?'':'s'}`);process.exit(1)}
console.log('Go deeper text passed.');
