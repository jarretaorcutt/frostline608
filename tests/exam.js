/* Checks the Section 608 question bank: src/exam/bank.json, with the skills it names and the sources it stands on. Run: node tests/exam.js
   Add --pairs to list the ten most similar pairs of questions. */
const assert=require('assert'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),file=path.join(root,'src/exam/bank.json');
const text=fs.readFileSync(file,'utf8'),bank=JSON.parse(text),{test,sections,questions}=bank,json=f=>JSON.parse(fs.readFileSync(path.join(root,'src',f),'utf8'));
// Sources the shared list does not have yet wait in the lists of the lessons and of the exam. Where two have one, the shared list wins, the same as in make_site.py.
const own=json('sources/exam.json'),shared=json('sources.json'),drawers=fs.readdirSync(path.join(root,'src/sources')).filter(f=>f.endsWith('.json')).map(f=>json('sources/'+f)),sources=Object.assign({},...drawers,own);for(const k in shared)sources[k]={...own[k],...shared[k]};
const skills=Object.fromEntries(json('skills.json').skills.map(k=>[k.id,k])),assign=json('assign.json');
const say=x=>typeof x==='string'&&x.trim()===x&&x.length>0,num=x=>typeof x==='number'&&isFinite(x),count=(list,f)=>list.reduce((m,x)=>(m[f(x)]=(m[f(x)]||0)+1,m),{});

// The head of the file.
assert(/^20\d\d-\d\d-\d\d$/.test(bank.asof),'asof is not a date');
assert.strictEqual(test.perSection,25);assert.strictEqual(test.pass,18,'70 percent of 25 is 17.5, so 18');assert(test.notes.length&&test.notes.every(say)&&test.src.length);
const cited=new Set([...test.src,...questions.flatMap(q=>q.src)].map(([k])=>k)),KINDS=['law','government','standard','maker','research','book','trade','school'];
for(const k of cited){const s=sources[k];assert(s,'there is no source '+k);assert(say(s.title)&&say(s.by)&&KINDS.includes(s.kind),'source '+k);assert(/^https:\/\/[^\s"<>]+$/.test(s.url),'source link '+k)
 if('opened' in s)assert(/^\d{4}-\d\d-\d\d$/.test(s.opened)&&s.opened<=bank.asof,'source '+k+': date opened');
 if(/ecfr\.gov|\.epa\.gov/.test(s.url))assert(s.opened,'source '+k+': open the rule or the EPA page and date it')}
for(const k in own)assert(cited.has(k),'nobody cites source '+k);
assert.deepStrictEqual(sections.map(s=>s.key),['core','type1','type2','type3']);
const topics={};for(const s of sections){assert(say(s.title)&&say(s.who)&&s.topics.length);for(const t of s.topics){assert(say(t.key)&&say(t.title)&&!topics[t.key],'topic '+t.key);topics[t.key]=s.key}}

// Every scene, the settings it takes and what they may hold. This is the list the exam page draws from.
const one=(...v)=>x=>v.includes(x),lists=f=>x=>Array.isArray(x)&&x.length>0&&x.every(f),yes=x=>typeof x==='boolean',range=(a,b)=>x=>num(x)&&x>=a&&x<=b,level=x=>num(x)&&x>=-30&&x<=700;
const SCENES={
 loop:{focus:one('compressor','coil','evaporator','condenser','txv','drier','liquidLine','suctionLine','dischargeLine','liquidValve','suctionValve','lineLiquid','lineSuction','bulb','filter','blower','fan'),fault:one('leak','over','filter','condenser','drier','valves','air','bulb'),set:x=>x&&typeof x==='object',xray:yes,air:yes},
 gauges:{low:level,high:level,vacuum:yes,temp:range(-60,250)},
 cylinder:{fill:range(0,1),limit:range(.5,1),temp:range(-60,200),color:say,swap:yes},
 recovery:{mode:one('vapor','liquid','pushpull'),running:yes,focus:one('machine','hoses','cylinder','unit')},
 vacuum:{microns:range(10,760000),trend:one('pulling','holds','leak','moisture')},
 level:{need:range(0,29.9),have:range(0,29.9),rows:lists(r=>r.length===3&&r.every(say)),pick:num},
 leak:{kind:one('comfort','commercial','process'),charge:range(1,1e5),lost:range(0,1e5),days:range(1,366)},
 bars:{items:lists(i=>say(i.name)&&num(i.odp)&&num(i.gwp)),metric:one('odp','gwp','atoms'),pick:num},
 sky:{show:one('uv','chlorine','layer')},
 matter:{state:one('saturated','superheated','subcooled','mixed'),temp:range(-60,250)},
 hazard:{kind:one('oxygen','burst','frostbite','suffocate','phosgene','power','heat','flame')},
 chiller:{focus:one('purge','rupture','tubes','evaporator','condenser','oil','water','compressor'),low:yes},
 fridge:{focus:one('tube','pierce','compressor','capillary','door')},
 paper:{doc:one('card','log','invoice','sign','label','letter'),title:say,lines:lists(say),pick:num},
 timeline:{marks:lists(m=>num(m.year)&&say(m.text)),pick:num},
 glide:{blend:say,show:one('leak','charge')}};
const NEED={gauges:['low','high'],level:['need','rows','pick'],leak:['kind','charge','lost','days'],bars:['items','metric','pick'],paper:['doc','title','lines','pick'],timeline:['marks','pick'],vacuum:['microns','trend'],recovery:['mode'],sky:['show'],hazard:['kind'],matter:['state','temp'],glide:['blend','show'],cylinder:['fill']};
const course=new Set(fs.readdirSync(path.join(root,'course')).filter(f=>f.endsWith('.html')).map(f=>f.slice(0,-5)));

// Every question.
const ids=new Set;
for(const q of questions){const at=q.id;
 assert(/^(core|type[123])-\d\d$/.test(at)&&!ids.has(at),'id '+at);ids.add(at);
 assert(at.startsWith(q.section+'-')&&topics[q.topic]===q.section,at+': section or topic');
 assert(say(q.q)&&q.q.length<260&&/[?.]$/.test(q.q),at+': question');
 assert(q.a.length===4&&q.a.every(say)&&new Set(q.a.map(x=>x.toLowerCase())).size===4,at+': needs four different answers');
 assert(Number.isInteger(q.c)&&q.c>=0&&q.c<4,at+': right answer');
 assert(q.not.length===4&&q.not.every((x,i)=>i===q.c?x==='':say(x)),at+': one line for each wrong answer, in order');
 assert(say(q.why)&&say(q.remember)&&q.remember.length<=80,at+': why or remember');
 assert(skills[q.skill],at+': skill '+q.skill);assert.strictEqual(q.skill,assign['exam/'+at],at+': src/assign.json names another skill');assert(q.src.length&&q.src.length<=4&&q.src.every(s=>Array.isArray(s)&&s.length===2&&typeof s[1]==='string')&&new Set(q.src.map(s=>s[0])).size===q.src.length,at+': source');
 // An answer stands on a law, a government page, a standard, a maker's document, a book or research. What a training school or a trade group says can only be added to that.
 assert(q.src.some(([k])=>!/trade|school/.test(sources[k].kind)),at+': it needs a source that is not a trade group or a school');
 for(const [k,place] of q.src)if(/ecfr\.gov/.test(sources[k].url))assert(/\([a-z]\)|“|[Tt]able|app|\d\.\d/.test(sources[k].short+sources[k].title+place),`${at}: ${k} has to name the paragraph, the defined word, the table or the appendix`);
 assert(q.lesson===undefined||course.has(q.lesson),at+': lesson '+q.lesson);
 // Four answers of about the same length, so the long one is not a hint. Short answers such as numbers are left alone.
 const len=q.a.map(x=>x.length),long=Math.max(...len);assert(long<24||long/Math.min(...len)<=1.6||/\d/.test(q.a[len.indexOf(Math.min(...len))]),at+': answers too uneven '+len);
 assert(!/\b(all|none|both) of the above\b/i.test(q.a.join(' ')),at+': of the above');
 const {scene,say:cap,...set}=q.see,takes=SCENES[scene];assert(takes,at+': scene '+scene);assert(say(cap)&&cap.length<260,at+': caption');
 for(const k in set)assert(takes[k]&&takes[k](set[k]),`${at}: ${scene} setting ${k} is ${JSON.stringify(set[k])}`);
 for(const k of NEED[scene]||[])assert(k in set,`${at}: ${scene} needs ${k}`);
 const row=set.rows||set.items||set.lines||set.marks;if(row)assert(Number.isInteger(set.pick)&&set.pick>=0&&set.pick<row.length,at+': pick');
 if(scene==='gauges'&&set.vacuum)assert(set.low<=29.9&&set.high<=29.9,at+': a vacuum is 0 to 29.9 inches of mercury');
}

// Every topic on EPA's list has a question here, and src/skills.json says which ones they are. The pages say so too.
const epa=json('skills.json').standards.epa608;for(const t in epa.items)assert((epa.asks[t]||[]).some(a=>a.startsWith('exam/')&&ids.has(a.slice(5))),'no question here on the EPA topic '+t);
for(const [t,list] of Object.entries(epa.asks)){assert(epa.items[t],'EPA has no topic '+t);for(const a of list)assert(!a.startsWith('exam/')||ids.has(a.slice(5)),`${t}: there is no question ${a}`)}
assert.deepStrictEqual(epa.holes,{},'the pages say that every topic is asked');

// One more on each question. tests/extra.js looks at how they are built. The ones written for the exam stand on the same ground as the bank.
const moreText=fs.readFileSync(path.join(root,'src/exam/more.json'),'utf8'),more=JSON.parse(moreText),every=Object.assign({},...drawers,shared);
assert.deepStrictEqual([...Object.keys(more.use),...more.new.flatMap(m=>m.for)].sort(),[...ids].sort(),'src/exam/more.json: every question has one more, and only one');
// The first question is gone from the desk when the follow-up comes, so each one has to stand on its own.
for(const [at,q] of [...Object.entries(more.ask),...more.new.map(m=>['one more on '+m.for.join(' and '),m.q])])assert(!/^(That|This|Those|These|Same|The same|Another|Now|Next|Say|Here|There|At the|On the next|On another|The next)\b/.test(q)&&!/(?<!about )\b(the|that) same\b/i.test(q),at+' leans on the question before it: '+q);
for(const [at,q] of Object.entries(more.ask)){assert(Object.values(more.use).includes(at),'nobody borrows '+at);assert(say(q)&&q.length<260&&/[?.]$/.test(q),at+': '+q)}
for(const m of more.new){const at='one more on '+m.for.join(' and ');
 assert(m.src.length&&m.src.length<=4&&m.src.every(([k])=>every[k]),at+': source');assert(m.src.some(([k])=>!/trade|school/.test(every[k].kind)),at+': it needs a source that is not a trade group or a school');
 for(const [k,place=''] of m.src){const s=every[k];assert(s.opened&&s.opened<=bank.asof,`${at}: open ${k} and date it`);if(/ecfr\.gov/.test(s.url))assert(/\([a-z]\)|“|[Tt]able|app|\d\.\d/.test(s.short+s.title+place),`${at}: ${k} has to name the paragraph, the defined word, the table or the appendix`)}
 assert(!/\b(all|none|both) of the above\b/i.test(m.a.join(' ')),at+': of the above')}
// Yes, no, no: the answer that stands alone is right about one time in three, so it tells nothing.
{const verdict=a=>(/^(yes|no)\b/i.exec(a)||[''])[0].toLowerCase(),yn=more.new.filter(m=>m.a.every(verdict)),alone=yn.filter(m=>m.a.filter(a=>verdict(a)===verdict(m.a[m.c])).length===1);assert(yn.length<9||alone.length/yn.length<.6,`the answer that stands alone is right in ${alone.length} of ${yn.length} yes and no questions`);
 for(const [w,name] of [[1,'longest'],[-1,'shortest']]){const n=more.new.filter(q=>q.a.every((x,i)=>i===q.c||w*(q.a[q.c].length-x.length)>0)).length;assert(n/more.new.length<.45,`one more: the right answer is the ${name} in ${n} of ${more.new.length}`)}}

// Enough of everything, and no giveaway in the letters or the lengths.
const per=count(questions,q=>q.section),byTopic=count(questions,q=>q.topic),scenes=count(questions,q=>q.see.scene);
for(const s of sections){assert(per[s.key]>=30,`${s.key} has ${per[s.key]} questions`);const n=count(questions.filter(q=>q.section===s.key),q=>q.c);for(const i of [0,1,2,3])assert(n[i]/per[s.key]>.19&&n[i]/per[s.key]<.31,`${s.key}: letter ${'ABCD'[i]} is right ${n[i]} times`)}
for(const t in topics)assert(byTopic[t]>=2,`topic ${t} has ${byTopic[t]||0} questions`);
for(const s in SCENES)assert(scenes[s]>=2&&scenes[s]<=questions.length/10,`scene ${s} is used ${scenes[s]||0} times`);   // no scene explains more than one question in ten
// Someone who always takes the longest answer, or always the shortest, does no better than someone who guesses.
for(const s of sections){const list=questions.filter(q=>q.section===s.key),most=w=>list.filter(q=>q.a.every((x,i)=>i===q.c||w*(q.a[q.c].length-x.length)>0)).length;for(const [w,name] of [[1,'longest'],[-1,'shortest']])assert(most(w)/list.length<.3,`${s.key}: the right answer is the ${name} in ${most(w)} of ${list.length} questions`)}

// Questions about the AIM Act say so, and the mock exam leaves them out. It has every other topic, whichever way the cards fall.
const {deal}=require('../exam/exam.js'),job=questions.filter(q=>q.job).map(q=>q.id);
assert.deepStrictEqual(job,['core-30','core-31','core-32','type2-10','type2-13','type2-14','type2-19'],'the questions about the AIM Act');
for(const q of questions){assert(!('job' in q)||q.job===true,q.id+': job')}
let seed=1;const roll=()=>(seed=seed*48271%2147483647)/2147483647,shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(roll()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
for(const s of sections){const list=questions.filter(q=>q.section===s.key),may=list.filter(q=>!q.job),want=new Set(may.map(q=>q.topic)),came=new Set;assert(may.length>=test.perSection&&want.size<=test.perSection,s.key+': enough for a mock exam');
 for(let n=0;n<400;n++){const d=deal(list,test.perSection,shuffle);assert.strictEqual(new Set(d.map(q=>q.id)).size,test.perSection,s.key+': 25 different questions');assert(d.every(q=>q.section===s.key&&!q.job),s.key+': no AIM Act question in the mock');assert.strictEqual(new Set(d.map(q=>q.topic)).size,want.size,s.key+': every topic comes up');for(const q of d)came.add(q.id)}
 assert.strictEqual(came.size,may.length,s.key+': every question can come up')}

// Wording and privacy.
for(const [name,t] of [['the bank',text],['one more',moreText],['the exam’s sources',JSON.stringify(own).replace(/https:[^"]+/g,'')]]){assert(!/[\u2013\u2014]|--/.test(t),'no em or en dashes in '+name);assert(!/[a-z]'[a-z]/.test(t),'use a curly apostrophe in '+name)}
for(const [name,bad] of Object.entries({email:/[\w.+-]+@[\w-]+\.\w+/,phone:/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/,'local path':/\/(home|tmp|root|Users)\/|scratchpad|localhost/i,'note to self':/\b(TODO|FIXME|WIP|TBD|lorem)\b|claude|\bagent\b/i})){const m=(text+moreText+JSON.stringify(own)).replace(/https:[^"]+/g,'').match(bad);assert(!m,name+' in the bank: '+m)}

// Two questions that ask the same thing. Compares the words that matter in the question and its right answer.
const dull=new Set('a an the of to in on at is are was it its you your do does did what which how why when where who that this and or for from with by be has have can may must not no yes if as so out up down first after before about there than then into one'.split(' '));
const words=q=>new Set((q.q+' '+q.a[q.c]).toLowerCase().replace(/[^a-z0-9-]+/g,' ').split(' ').filter(w=>w.length>1&&!dull.has(w))),bag=questions.map(words),pairs=[];
for(let i=0;i<bag.length;i++)for(let j=i+1;j<bag.length;j++){let both=0;for(const w of bag[i])if(bag[j].has(w))both++;pairs.push([both/(bag[i].size+bag[j].size-both),questions[i].id,questions[j].id])}
pairs.sort((a,b)=>b[0]-a[0]);if(process.argv.includes('--pairs'))for(const p of pairs.slice(0,10))console.log(p[0].toFixed(2),p[1],p[2]);
assert(pairs[0][0]<.5,`${pairs[0][1]} and ${pairs[0][2]} look like the same question`);
console.log(`Exam bank passed. ${questions.length} questions: ${sections.map(s=>s.key+' '+per[s.key]).join(', ')}. ${more.new.length} new ones to go on with, ${Object.keys(more.use).length} from the lessons. ${Object.keys(topics).length} topics, ${Object.keys(SCENES).length} scenes, ${cited.size} sources, ${new Set(questions.map(q=>q.skill)).size} skills.`);
