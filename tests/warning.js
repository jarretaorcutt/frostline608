/* The one warning about real equipment has to be on every page and in every 3D lesson, in the same words. Run: node tests/warning.js */
'use strict';
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');let bad=0,n=0;const ok=(v,m)=>{n++;if(!v){bad++;console.log('FAIL '+m)}};
const WARN=(read('make_site.py').match(/^WARN = '(.+)'$/m)||[])[1];ok(WARN,'make_site.py holds the warning');
for(const f of ['rig/play.js','faults/faults.js','exam/exam.js','system/system.js','menu.js','service.js'])ok(read(f).includes(WARN),f+' has it, word for word');
const pages=[...fs.readdirSync(root).filter(f=>f.endsWith('.html')),...fs.readdirSync(path.join(root,'course')).filter(f=>f.endsWith('.html')).map(f=>'course/'+f)].filter(f=>!/http-equiv="refresh"/i.test(read(f)));
/* The OSHA lessons are not about opening a unit. They have their own warning, from make_safety.py, on the page and in the 3D lesson. */
const OSHA=fs.existsSync(path.join(root,'safety/course.json'))?JSON.parse(read('safety/course.json')).lessons.map(x=>`course/${x.slug}.html`).filter(f=>fs.existsSync(path.join(root,f))):[],OWN=OSHA.length?(read('make_safety.py').match(/^WARN = '(.+?)'/m)||[])[1]:'';if(OSHA.length)ok(OWN,'make_safety.py holds the warning for the OSHA lessons');
const FRONT=['safety.html','safety-test.html'],MANY=OWN.replace('This lesson does','These lessons do');
for(const f of pages)if(OSHA.length&&FRONT.includes(f))ok(read(f).includes(MANY),f+' has the OSHA warning');else if(OSHA.includes(f))ok(read(f).split(OWN).length-1>=3,f+' has the OSHA warning: for the 3D lesson, at the top and in the footer');else ok(read(f).includes(WARN),f+' has it');
ok(read('rig/play.js').split('T(document.body.dataset.warn||WARN)').length===3,'a 3D lesson shows the warning of its page, or the one about real equipment');
for(const [f,k] of [['index.html',3],['course.html',2],['practice.html',2],['bench.html',3],['faults.html',2],['simulator.html',3]])ok(read(f).split(WARN).length-1>=k,`${f} has it ${k} times: at the top as well as in the footer`);
const play=read('rig/play.js');ok(/if\(!i&&kind==='lesson'\)body\.append\(h\('p','realWarn'/.test(play)&&/text\(L\.end,c\)\+`<p class="realWarn">/.test(play),'the first step and the last card of a 3D lesson show it');
ok(!read('index.data.js').includes(WARN),'the search does not carry a copy for every page');
console.log(`The warning: ${n-bad} of ${n} checks pass on ${pages.length} pages`);process.exitCode=bad?1:0;
