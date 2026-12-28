/* The lab sheets (src/sheets/*.json): every text, sum, skill, source and number on a picture.
   Run make_site.py first, then:  node tests/sheets.js [--so-far] [slug ...]
   It fails when something on a sheet is wrong. Without --so-far it also fails when a hands-on skill that has a lesson is on no sheet. */
'use strict';
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),L=require('../sheets.js');
const args=process.argv.slice(2),soFar=args.includes('--so-far'),only=args.filter(a=>!a.startsWith('--')),json=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const skills=json('src/skills.json').skills,Skills=new Map(skills.map(s=>[s.id,s])),Sources=json('src/sources.json');
for(const f of fs.readdirSync(path.join(root,'src/sources')))for(const [k,v] of Object.entries(json('src/sources/'+f)))Sources[k]={...v,...Sources[k]};
const lessons=fs.readdirSync(path.join(root,'course/play')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)),page=fs.readFileSync(path.join(root,'lab-sheets.html'),'utf8');
let checks=0;const wrong=[],ok=(v,where,what)=>{checks++;if(!v)wrong.push(`${where}: ${what}`);return!!v};
const POWER=['none','off','low','covers','flame'],KEYS=['name','goal','min','team','power','lesson','ahead','skills','need','first','pic','do','sum','ask','teacher','src'],RULE=/^(<|>)-?[a-z\d]\w*(\.\d+)?$|^-?[a-z\d]\w*(\.\d+)?\.\.-?[a-z\d]\w*(\.\d+)?$/;
const names=of=>of.match(/[a-z]\w*/g)||[];

/** Words on paper: short, finished, in the site's own signs. most = letters. */
function copy(t,where,most){
 if(!ok(typeof t==='string'&&t.trim(),where,'it is empty'))return;
 ok(t.length<=most,where,`${t.length} letters, and ${most} fit: "${t}"`);ok(!/[–—]|--/.test(t),where,'it has a long dash: '+t);ok(!/'|"/.test(t),where,'use curly quotes: '+t);ok(!/ {2}|^\s|\s$/.test(t),where,'it has stray spaces: '+t);ok(!/[<>&]/.test(t),where,'write < > & in words: '+t);ok(!/\b(TODO|TBD|FIXME)\b/.test(t),where,'it is not finished');
 for(const s of t.split(/[.?!:]\s+/))ok(s.split(/\s+/).length<=24,where,`a sentence of ${s.split(/\s+/).length} words: ${s}`)}
function rules(list,where,known){for(const r of list){ok(r.length===(known.sum?2:3),where,'a rule has the wrong shape: '+JSON.stringify(r));const [test,text]=r.slice(-2);ok(RULE.test(test),where,'cannot read the test '+test);for(const n of names(test))ok(known.has(n),where,`the test ${test} names "${n}", and no reading is called that`);copy(text,where,130)}}

const every=fs.readdirSync(path.join(root,'src/sheets')).filter(f=>f.endsWith('.json')).map(f=>({slug:f.slice(0,-5),...json('src/sheets/'+f)}));
for(const s of every){
 if(only.length&&!only.includes(s.slug))continue;const at=s.slug;
 for(const k of Object.keys(s))ok(k==='slug'||KEYS.includes(k),at,`nothing reads "${k}"`);
 ok(lessons.includes(s.lesson||s.slug),at,'there is no lesson '+(s.lesson||s.slug));ok(page.includes(`<article class="lab" id="${s.slug}"`),at,'it is not on lab-sheets.html. Run make_site.py');
 copy(s.name,at+', name',44);copy(s.goal,at+', goal',90);copy(s.team,at+', team',34);ok(!/[.]$/.test(s.name+s.team),at,'the name and the team have no period');ok(s.min%5===0&&s.min>=15&&s.min<=120,at,'minutes in steps of 5, from 15 to 120');ok(POWER.includes(s.power),at,'power is one of '+POWER);
 ok(s.skills.length>=1&&s.skills.length<=4,at,'1 to 4 skills');for(const k of s.skills)ok(Skills.has(k),at,'there is no skill '+k);ok(new Set(s.skills).size===s.skills.length,at,'a skill twice');
 ok(s.need.length>=2&&s.need.length<=6,at,'you need: 2 to 6 things');s.need.forEach(t=>{copy(t,at+', you need',84);ok(!/\.$/.test(t),at,'a thing has no period: '+t)});
 ok(s.first.length>=2&&s.first.length<=4,at,'before you start: 2 to 4 lines');s.first.forEach(t=>copy(t,at+', before you start',118));
 /* the steps and their readings */
 const fields=new Map;ok(s.do.length>=4&&s.do.length<=8,at,'4 to 8 steps');
 s.do.forEach(([text,list,see],i)=>{const w=`${at}, step ${i+1}`;copy(text,w,150);ok(Array.isArray(list)&&list.length<=4,w,'at most 4 readings');
  for(const f of list||[]){ok(f.length===3&&/^[a-z]\w*$/.test(f[0]),w,'a reading is [key, name, unit]: '+JSON.stringify(f));ok(!fields.has(f[0]),w,`"${f[0]}" is there twice`);ok(!['name','date','unit'].includes(f[0])&&!/^ask/.test(f[0]),w,`"${f[0]}" is taken`);copy(f[1],w,26);ok(f[2].length<=9,w,'a unit is short: '+f[2]);fields.set(f[0],f);
   /* Nobody but the teacher puts a meter on more than 24 volts. A plate or a label may be read by anybody. */
   if(/^V\b/.test(f[2]))ok(s.power==='low'||/your teacher/i.test(text)||/\b(plate|label|nameplate|tools)\b/i.test(text),w,'volts on a sheet that is not a 24 volt one: the step has to say that the teacher reads them')}
  if(see){ok(see.length&&see.every(r=>r.length===3),w,'each check is [sum, test, words]');for(const [of] of see)for(const n of names(of))ok(fields.has(n),w,`the check ${of} names "${n}" before anybody wrote it down`);rules(see,w,fields)}});
 /* the sums */
 const sample=k=>12+7*[...fields.keys()].indexOf(k),used=new Set;ok(s.sum.length>=1&&s.sum.length<=4,at,'1 to 4 sums');
 for(const [key,name,of,unit,see=[],dp=0] of s.sum){const w=`${at}, sum ${name}`;copy(name,w,30);ok(/^[a-z]\w*$/.test(key)&&!fields.has(key),w,`"${key}" is taken`);ok([0,1,2,3].includes(dp),w,'0 to 3 places');ok(typeof unit==='string'&&unit.length<=9,w,'a unit is short');
  const list=names(of);ok(list.length,w,'it uses no reading');for(const n of list){used.add(n);ok(fields.has(n)&&fields.get(n)[2]!=='',w,`it uses "${n}", and no number is called that`)}
  ok(!of.replace(/[a-z]\w*|\d+(?:\.\d+)?|[-+*/()]/g,'').trim(),w,'only names, numbers and + - * / ( ): '+of);ok(Number.isFinite(L.work(of,sample)),w,'it gives no number: '+of);ok(Number.isNaN(L.work(of,k=>k===list[0]?NaN:sample(k))),w,'a missing reading has to stop it');
  known(see,w)}
 function known(see,w){const k=new Set(fields.keys());k.sum=true;for(const r of see)if(!ok(r.length===2,w,'a rule is [test, words]: '+JSON.stringify(r)))return;rules(see,w,k)}
 /* the questions, and the page for the teacher */
 ok(s.ask.length===2,at,'two questions');s.ask.forEach(([q,a],i)=>{copy(q,`${at}, question ${i+1}`,175);ok(/\?$/.test(q),at,'a question ends with a question mark: '+q);copy(a,`${at}, answer ${i+1}`,260)});
 for(const [k,a,b] of [['set',2,4],['good',1,4],['watch',2,4]]){const l=s.teacher[k]||[];ok(l.length>=a&&l.length<=b,at,`teacher, ${k}: ${a} to ${b} lines`);l.forEach(t=>copy(t,`${at}, teacher, ${k}`,200))}
 /* the sources: there, and really opened */
 ok(s.src.length>=2,at,'at least two sources');ok(new Set(s.src.map(x=>x[0])).size===s.src.length,at,'a source twice');for(const [k,place] of s.src){if(ok(Sources[k],at,'there is no source '+k))ok(Sources[k].opened,at,`nobody has opened "${k}" yet, so a sheet cannot rest on it`);ok(typeof place==='string',at,'the place in '+k+' is words')}
 /* what each kind of work needs */
 const all=[...s.first,...s.do.map(x=>x[0]),...s.teacher.set].join(' '),students=[...s.need,...s.first,...s.do.map(x=>x[0])].join(' ');
 if(s.power==='flame')ok(/extinguisher/i.test(s.need.join(' ')),at,'an open flame needs a fire extinguisher under "You need"');
 if(/\bhoses?\b/i.test(students))ok(/\b(card|trainer|empty|certified)\b/i.test(all),at,'hoses go on: say who may connect them');
 if(/nitrogen/i.test(students))ok(/regulator/i.test(students),at,'nitrogen comes through a regulator');
 /* the picture, and every number on it */
 const said=new Set([...students.matchAll(/\((\d)\)/g)].map(m=>+m[1]));
 if(ok(s.pic,at,'it has no picture')){const dots=new Set((s.pic.dots||[]).map(d=>d[0])),f=path.join(root,'assets/sheets',s.slug+'.webp');
  if(ok(fs.existsSync(f),at,'the picture is missing. Run src/sheets.py'))ok(fs.statSync(f).size<=130e3,at,`the picture has ${Math.round(fs.statSync(f).size/1e3)} KB, and 130 are enough`);ok(fs.existsSync(path.join(root,'assets/sheets/small',s.slug+'.webp')),at,'the small picture for the list is missing. Run src/sheets.py --small');
  copy(s.pic.alt,at+', words for the picture',240);ok(dots.size&&s.pic.at.length===dots.size,at,'run src/sheets.py again: the numbers changed');for(const n of said)ok(dots.has(n),at,`(${n}) is not on the picture`);for(const n of dots)ok(said.has(n),at,`the picture shows ${n}, and no line says (${n})`);
  for(const d of s.pic.dots||[])ok(d[1]>=4&&d[1]<=96&&d[2]>=6&&d[2]<=94,at,`number ${d[0]} hangs over the edge of the picture`);
  const D=s.pic.dots||[];for(const a of D)for(const b of D)if(a[0]<b[0])ok(Math.hypot((a[1]-b[1])*1.5,a[2]-b[2])>=11,at,`numbers ${a[0]} and ${b[0]} touch when it is printed`)}}

/* sheets.js itself: sums, tests and what people type */
const g=k=>({a:12,b:4,tol:6})[k]??NaN;for(const [of,want] of [['a-b',8],['a-b-b',4],['(a+b)/b',4],['100*(a-b)/b',200],['-a+b',-8],['a/b/b',.75],['2*(a-(b+1))',14]])ok(Math.abs(L.work(of,g)-want)<1e-9,'sheets.js',`${of} is ${want}`);
for(const [v,rule,want] of [[-1,'<0',1],[0,'<0',0],[3,'-3..3',1],[-3.1,'-3..3',0],[5,'>3',1],[6,'-tol..tol',1],[-7,'-10..-tol',1],[-5,'-10..-tol',0],[7,'>tol',1],[34.7-31.7,'>3',0],[.34-.12,'>0.22',0],[NaN,'<5',0]])ok(L.fits(v,rule,g)===!!want,'sheets.js',`${v} against ${rule}`);
for(const [t,want] of [['1,200',1200],['−4.5°F',-4.5],['.5',.5],[' 42 F',42],['-3',-3]])ok(L.num(t)===want,'sheets.js',`"${t}" is ${want}`);for(const t of ['','OL','abc',null,undefined])ok(Number.isNaN(L.num(t)),'sheets.js',`"${t}" is no number`);
ok(L.near(10,10.2,0)&&!L.near(10,12,0)&&L.near(1.05,1.0,1)&&!L.near(5,-5,0),'sheets.js','how close an answer has to be');ok(L.show(-3.04,1)==='−3.0'&&L.show(1234.5,0)==='1,235'&&L.show(-.2,0)==='0','sheets.js','how a number is shown');

/* every hands-on skill that has a lesson has a line to sign */
const on=new Set(every.flatMap(s=>s.skills)),open=skills.filter(s=>s.hands&&!s.gap&&!on.has(s.id)).map(s=>s.id),late=lessons.filter(l=>!fs.existsSync(path.join(root,'safety',l+'.json'))&&!every.some(s=>(s.lesson||s.slug)===l));
if(!soFar&&!only.length){ok(!open.length,'src/sheets','no sheet has a line for '+open.join(', '));ok(!late.length,'src/sheets','no sheet yet for '+late.join(', '))}
wrong.forEach(w=>console.log('WRONG',w));console.log(`lab sheets: ${every.length} sheets, ${checks} checks${wrong.length?`, ${wrong.length} wrong`:' passed'}.${soFar&&(open.length||late.length)?` Still open: skills ${open.join(' ')||'none'}; lessons ${late.join(' ')||'none'}`:''}`);process.exit(wrong.length?1:0);
