/* What stands behind every question: a skill, sources, a deeper page and a follow-up (src/extra/*.json, src/exam/more.json, src/skills.json, src/sources.json).
   Run make_site.py first, then:  node tests/extra.js [--so-far] [slug ...]

   It fails when something is wrong: a title that is not a step of its lesson, a skill or a source that does not exist, a sum that does not work out, a wrong answer with no reason.
   It also fails when something is missing: a step with no source, no deeper page or no follow-up. While the lessons are still being written, --so-far lists those and passes.
   Whether a part is really in the machine, and whether a reading gives a number there, only shows in a browser. tests/play.py checks that. */
const fs=require('fs'),path=require('path'),{root,read,lesson,lessons,bench}=require('./load.js'),{sum}=require('../rig/deep.js');
require('../rig/chart.js');const {kinds,given}=globalThis.Rig.chart;
const args=process.argv.slice(2),soFar=args.includes('--so-far'),only=args.filter(a=>!a.startsWith('--')),dir=path.join(root,'src/extra'),json=f=>JSON.parse(read(f));
const Skills=Object.fromEntries(json('src/skills.json').skills.map(s=>[s.id,s])),Strands=new Set(json('src/skills.json').strands.map(s=>s.id)),Sources=json('src/sources.json'),Bank=json('src/exam/bank.json'),Lib=json('src/library.json'),Shelf=new Set([...Lib.books,...Lib.own,...Lib.public.flatMap(g=>g.items)].map(b=>b.id));
let checked=0;const wrong=[],missing=[];
const ok=(v,where,what)=>{checked++;if(!v)wrong.push(`${where}: ${what}`);return!!v},text=v=>typeof v==='string'&&!!v.trim(),words=t=>String(t).replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length;
/** A part of the site may keep lists of its own, such as src/sources/exam.json. The shared list wins, the same as in make_site.py. */
const parts=kind=>{const d=path.join(root,'src',kind);return fs.existsSync(d)?fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>json(`src/${kind}/${f}`)):[]};
for(const x of parts('sources'))for(const id in x)Sources[id]={...x[id],...Sources[id]};for(const x of parts('skills')){for(const s of x.strands)Strands.add(s.id);for(const s of x.skills)Skills[s.id]??=s}

/** Words a student reads: no long dashes, no tag left open, nothing unfinished. */
function copy(t,where,most){
 if(!ok(text(t),where,'it is empty'))return;ok(!/—|\s–\s/.test(t),where,'it has a long dash. Use a comma, a period or a colon');ok(!/\b(TODO|TBD|FIXME|lorem)\b/i.test(t),where,'it is not finished');ok(!/ {2}|\s$|^\s/.test(t),where,'it has stray spaces');
 const open=[];for(const [,end,tag] of t.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>/g))if(tag==='br')continue;else if(!end)open.push(tag);else if(open.pop()!==tag){open.push(tag);break}ok(!open.length,where,`a tag is not closed: ${open.join(', ')}`);
 if(most)ok(words(t)<=most,where,`${words(t)} words. ${most} is the most that stays readable here`);
 const long=t.replace(/<\/?(p|li|ul|ol|br)\b[^>]*>/g,'. ').split(/[.?!:]\s+/).map(s=>words(s)).sort((a,b)=>b-a)[0];ok(long<=32,where,`one sentence has ${long} words. Make two of it`)}
function cites(src,where,also={}){if(Array.isArray(src))ok(new Set(src.map(s=>[].concat(s).join())).size===src.length,where,'the same source twice');if(ok(Array.isArray(src)&&src.length,where,'it has no source'))for(const s of src){const [id,at='']=[].concat(s);ok(Sources[id]||also[id],where,`there is no source "${id}"`);ok(typeof at==='string',where,`the place in "${id}" has to be words, such as "p. 48"`)}}
/** A page or a follow-up names a skill of its own only when it is another one than the step's. */
const own=(o,where)=>{if('skill'in o)skill(o.skill,where)};
function skill(id,where){ok(text(id)&&Skills[id],where,id?`there is no skill "${id}"`:'it has no skill')}
/** A question from another angle: every wrong answer has its reason. */
function follow(m,where,also){
 copy(m.q,where+', question');const a=m.a||[];ok(a.length>=2&&a.length<=5,where,'give 2 to 5 answers');a.forEach((t,i)=>copy(t,`${where}, answer ${i+1}`));ok(new Set(a).size===a.length,where,'two answers are the same');
 ok(Number.isInteger(m.c)&&m.c>=0&&m.c<a.length,where,`"c" is ${m.c}, and it counts from 0`);const no=m.not||[];ok(no.length===a.length,where,'"not" needs one place for each answer');a.forEach((t,i)=>{if(i!==m.c)copy(no[i],`${where}, why answer ${i+1} is wrong`)});copy(m.why,where+', why',70);cites(m.src,where,also);own(m,where)}

/** The questions of one lesson together: a student should not be able to guess from where the right answer stands, or from how long it is. */
function guess(all,where){
 if(all.length<5)return;const at=[0,1,2,3,4].map(k=>all.filter(m=>m.c===k).length),most=Math.max(...at);ok(most<=all.length*.7,where,`the right answer is number ${at.indexOf(most)+1} in ${most} of ${all.length} follow-ups. Mix them`);
 const long=all.filter(m=>m.a.every((t,k)=>k===m.c||t.length*1.2<m.a[m.c].length)).length;ok(long<=all.length*.6,where,`the right answer is the longest in ${long} of ${all.length} follow-ups. Make the wrong ones as full, or the right ones shorter`)}

/** The live side of a deeper page. `reads` are the readings this lesson can show, `sets` the settings of its machine the page names. A chart and a sum take both. */
function chart(spec,where,reads,sets){
 const g=given(spec),name=k=>typeof k==='number'||reads[k]||sets.includes(k);if(!ok(kinds.includes(g.kind),where,`there is no chart "${g.kind}". There is ${kinds.join(', ')}`))return;if(g.fluid)ok(['R-410A','R-134a'].includes(g.fluid),where,`no numbers for ${g.fluid}`);
 for(const [k,v] of Object.entries(g.at||{}))ok(name(v),where,`"${k}" asks for a reading "${v}" that is not there`);
 for(const p of g.points||[]){copy(p.name,where+', point');for(const k of ['db','rh','wb','dew','grains'])if(k in p)ok(name(p[k]),where,`no reading "${p[k]}"`)}
 if(g.kind==='xy'){for(const k of ['x','y']){const [n,,a,b]=g[k]||[];ok(text(n)&&Number.isFinite(a)&&Number.isFinite(b)&&a<b,where,`"${k}" is [name, unit, smallest, largest]`)}copy(g.title,where+', title');ok(g.lines?.length>=1&&g.lines.length<=4,where,'draw 1 to 4 lines');
  for(const l of g.lines||[]){copy(l.name,where+', line');if(l.vary)ok(reads[l.read],where,`the line reads "${l.read}", which is not there`);else ok(l.pts?.length>=2&&l.pts.every(p=>p.length===2&&p.every(Number.isFinite))&&l.pts.every((p,i)=>!i||p[0]>l.pts[i-1][0]),where,`the points of "${l.name}" are numbers, with x going up`)}
  for(const k of g.dot||[])ok(name(k),where,`the dot asks for "${k}", which is not there`)}}
function works(q,where,reads,sets){
 copy(q.title,where+', title');const have={};for(const r of q.rows||[]){const [name,v,unit,id]=r;copy(name,where+', row');ok(typeof v==='number'||reads[v]||sets.includes(v),where,`there is no reading "${v}"`);ok(unit===undefined||typeof unit==='string',where,'the third thing in a row is its unit');have[id||v]=1+Object.keys(have).length}
 if(!q.eq){ok(q.rows?.length,where,'a sum with nothing in it');return}let s;try{s=sum(q.eq)}catch(e){ok(false,where,e.message);return}
 for(const k of s.names)if(!have[k]){ok(reads[k]||sets.includes(k),where,`the sum uses "${k}", which is not a row or a reading`);have[k]=2}ok(Number.isFinite(s.run(have)),where,`"${q.eq}" gives no number`);ok(Array.isArray(q.out)&&typeof q.out[0]==='string'&&(q.out[2]===undefined||Number.isInteger(q.out[2])),where,'"out" is [words, unit, digits]')}
function deeper(d,where,reads){
 copy(d.title,where+', title',9);copy(d.say,where+', say',140);if(d.job)copy(d.job,where+', job',75);if(d.rule)copy(d.rule,where+', rule',75);cites(d.src,where);own(d,where);const sets=[d.try?.key,...Object.keys(d.set||{}),...(d.chart?.lines||[]).map(l=>l.vary)].filter(Boolean);if(d.chart)chart(d.chart,where+', chart',reads,sets);if(d.sum)works(d.sum,where+', sum',reads,sets);
 if(d.view)ok(d.view.part||Array.isArray(d.view.at)&&d.view.at.length===3,where+', view','it needs a part, or a point in "at"');if(d.try)ok(text(d.try.key)&&text(d.try.label)&&d.try.min<d.try.max,where+', try','it needs key, label, min and max');for(const t of Object.values(d.tags||{}))if(t)copy(t,where+', tag',6);
 const known=['title','say','view','mark','tags','set','open','xray','air','only','chart','sum','try','job','rule','src','skill'];for(const k in d)ok(known.includes(k),where,`nothing reads "${k}"`)}

/* the lists themselves */
for(const [id,s] of Object.entries(Skills)){const at=`src/skills.json, ${id}`;ok(Strands.has(s.strand),at,`there is no strand "${s.strand}"`);copy(s.can,at);ok(!/\.$/.test(s.can||''),at,'"can" finishes a sentence, so it has no period');for(const [q] of s.src||[])ok(Sources[q],at,`there is no source "${q}"`)}
const KINDS=['law','government','standard','maker','research','book','trade','school'];for(const [id,s] of Object.entries(Sources)){const at=`src/sources.json, ${id}`;ok(text(s.title)&&text(s.by),at,'a source needs a title and who made it');ok(KINDS.includes(s.kind),at,`"${s.kind}" is not one of ${KINDS.join(', ')}`);ok(!s.url||/^https:\/\//.test(s.url),at,'the link has to start with https://');ok(s.url||(s.also||[]).some(a=>a.startsWith('library:')&&Shelf.has(a.slice(8))),at,'nobody can look it up: give it "url", or "also": ["library:..."] for a book on our library page')}

/* every lesson and every guided part of the bench */
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)),benches=bench(),players=[...lessons().filter(l=>l.live).map(l=>l.slug),...Object.keys(benches)],want=only.length?only:[...new Set([...players,...files])];let steps=0,full=0;
for(const slug of want){
 const file=`src/extra/${slug}.json`,has=files.includes(slug),x=has?json(file):{stops:{}},live=benches[slug]||(players.includes(slug)?lesson(slug):null),reads={...live?.Rig.READ,...live?.L.reads};if(has)ok(x.slug===slug,file,`"slug" says "${x.slug}"`);
 if(!live&&!has){wrong.push(`${slug}: there is no lesson and no file with that name`);continue}
 const titles=live?live.L.stops.map(s=>s.title):Object.keys(x.stops);if(live)for(const t in x.stops)ok(titles.includes(t),file,`"${t}" is not a step of this lesson. Its steps are: ${titles.filter(q=>!x.stops[q]).slice(0,5).join(' | ')}`);
 if(live){const ids=titles.map(live.Rig.slug);ok(new Set(ids).size===ids.length,file,'two steps have the same name, so a link cannot tell them apart')}
 for(const t of titles){steps++;const s=x.stops[t],at=`${file}, "${t}"`;if(!s){missing.push(`${slug}: ${t}`);continue}skill(s.skill,at);if('src'in s)cites(s.src,at);else missing.push(`${slug}: ${t}, no source`);
  if(s.deep)deeper(s.deep,at+', deeper',reads);else missing.push(`${slug}: ${t}, no deeper page`);if(s.more?.length)s.more.forEach((m,i)=>follow(m,`${at}, follow-up ${i+1}`));else missing.push(`${slug}: ${t}, no follow-up`);if(s.src&&s.deep&&s.more?.length)full++}
 guess(titles.flatMap(t=>x.stops[t]?.more||[]).filter(m=>m.a?.[m.c]),file)}

/* the practice exam: what is there has to be right, and every question has one more: a follow-up of a lesson, or one written for it in src/exam/more.json */
if(!only.length){
 const file='src/exam/more.json',More=json(file),told={},name=lesson(players[0]).Rig.slug,put=(id,where)=>{ok(Bank.questions.some(q=>q.id===id),where,`there is no exam question ${id}`);ok(!told[id],where,`${id} already has a follow-up`);told[id]=true},at={};
 for(const f of files)for(const [t,s] of Object.entries(json(`src/extra/${f}.json`).stops))at[`${f}#${name(t)}`]=s;
 for(const q of Bank.questions){const w=`src/exam/bank.json, ${q.id}`;skill(q.skill,w);cites(q.src,w)}
 for(const [id,place] of Object.entries(More.use)){const [,step,n]=/^([\w-]+#[\w-]+)\/([1-9])$/.exec(place)||[],w=`${file}, ${id}`;put(id,w);const m=at[step]?.more?.[n-1];if(ok(m,w,`"${place}" is not a follow-up of a lesson`))ok(m.a.length<=4,w,'the exam page has keys for 4 answers')}
 More.new.forEach((m,i)=>{const w=`${file}, new ${i+1} (${m.for})`;ok(m.for?.length,w,'it follows no question');for(const id of m.for||[])put(id,w);ok(text(m.skill),w,'it has no skill');follow(m,w);for(const k in m)ok(['for','skill','q','a','c','not','why','src'].includes(k),w,`nothing reads "${k}"`);
  const own=Bank.questions.filter(q=>m.for.includes(q.id));ok(own.every(q=>q.q!==m.q),w,'it is the same question again')});
 guess(More.new,file);for(const s of Bank.sections)guess(More.new.filter(m=>m.for[0].startsWith(s.key)),`${file}, ${s.key}`);
 const bare=Bank.questions.filter(q=>!told[q.id]).map(q=>q.id);if(bare.length)missing.push(`exam: ${bare.length} of ${Bank.questions.length} questions have no follow-up, ${bare.slice(0,9)}`)}

if(wrong.length){console.log(wrong.map(w=>'WRONG  '+w).join('\n'));console.log(`\n${wrong.length} wrong.`)}
if(missing.length){const by={};for(const m of missing)(by[m.split(':')[0]]||(by[m.split(':')[0]]=[])).push(m.split(': ').slice(1).join(': '));for(const k in by)console.log(`${soFar?'to do':'MISSING'}  ${k}: ${by[k].length>4&&soFar?by[k].length+' things':by[k].join(' | ')}`)}
console.log(`${full} of ${steps} steps are complete. ${checked} checks.`);
if(wrong.length||missing.length&&!soFar)process.exit(1);
