/* The small file for a school's own system (pack.js): the zip, its manifest, and the script of its one page, against a stand-in for SCORM 1.2 that refuses what the strictest real one refuses.
   Run: node tests/pack.js      The same page with a real lesson in it: python tests/school_page.py package */
'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib');
let checks=0;const ok=(v,m)=>{checks++;assert.ok(v,m)},home=x=>x&&typeof x==='object'?structuredClone(x):x,eq=(a,b,m)=>{checks++;assert.deepStrictEqual(home(a),home(b),m)};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),plain=x=>JSON.parse(JSON.stringify(x)),SITE='https://jarretaorcutt.github.io/frostline608/',SCHOOL='https://learn.example.edu';

/** The class page, as far as pack.js needs one. */
function page(at=SITE+'class.html',canonical=''){
 const saved=[],w={location:new URL(at),document:{documentElement:{lang:'en'},querySelector:()=>canonical?{href:canonical}:null,createElement:()=>({click(){saved.push({name:this.download,bytes:w.last})}})},Blob:class{constructor([b]){w.last=b}},URL:Object.assign(class extends URL{},{createObjectURL:()=>'blob:1',revokeObjectURL(){}}),TextEncoder,setTimeout:()=>0,console};
 w.window=w;vm.createContext(w);vm.runInContext(read('catalog.data.js'),w);vm.runInContext(read('pack.js'),w);return Object.assign(w,{saved})}

/** Reads a zip by its list at the end, the way every program does, and holds each file against its sum. */
function unzip(b){
 b=Buffer.from(b);const end=b.lastIndexOf(Buffer.from([0x50,0x4b,5,6]));ok(end>0,'the end of the zip');const n=b.readUInt16LE(end+10),files={};let p=b.readUInt32LE(end+16);eq(p+b.readUInt32LE(end+12),end,'the list stands right before the end');
 for(let i=0;i<n;i++){
  eq(b.readUInt32LE(p),0x02014b50);const [flags,way,sum,size,big]=[b.readUInt16LE(p+8),b.readUInt16LE(p+10),b.readUInt32LE(p+16),b.readUInt32LE(p+20),b.readUInt32LE(p+24)],len=b.readUInt16LE(p+28),at=b.readUInt32LE(p+42),name=b.toString('utf8',p+46,p+46+len);
  eq([flags,way,size],[0x0800,0,big],'plain, and the names are UTF-8');eq(b.readUInt32LE(at),0x04034b50);eq(b.toString('utf8',at+30,at+30+b.readUInt16LE(at+26)),name,'both names agree');
  const from=at+30+b.readUInt16LE(at+26)+b.readUInt16LE(at+28),d=b.subarray(from,from+size);eq(zlib.crc32(d),sum,name);ok(!(name in files),'no name twice');files[name]=d;p+=46+len+b.readUInt16LE(p+30)+b.readUInt16LE(p+32)}
 eq(p,end);return files}

/** A school's system: SCORM 1.2 at its strictest. Whatever it refuses is written down. */
function system({mode='normal',credit='credit',data={},down=false}={}){
 const S={data:{'cmi.core.lesson_status':'not attempted','cmi.core.score.raw':'','cmi.suspend_data':'',...data,'cmi.core.lesson_mode':mode,'cmi.core.credit':credit,'cmi.core.student_name':'Ruiz, Ana'},kept:null,wrong:[],asked:[],on:false,down,commits:0,over:0};
 const num=v=>/^\d{1,3}(\.\d{1,2})?$/.test(v)&&+v<=100,rule={'cmi.core.lesson_status':v=>['passed','completed','failed','incomplete','browsed'].includes(v),'cmi.core.score.raw':num,'cmi.core.score.min':num,'cmi.core.score.max':num,'cmi.core.session_time':v=>/^\d{2,4}:[0-5]\d:[0-5]\d(\.\d{1,2})?$/.test(v),'cmi.core.exit':v=>['suspend','','logout','time-out'].includes(v),'cmi.suspend_data':v=>v.length<=4096};
 const no=t=>{S.wrong.push(t);return'false'};
 S.API={LMSInitialize:a=>S.on||a!==''?no('initialize'):(S.on=true,'true'),
  LMSGetValue:k=>{S.asked.push(k);if(!S.on)return no('get after the end: '+k)&&'';if(!(k in S.data)||/exit$|session_time$/.test(k))return no('get '+k)&&'';return S.data[k]},
  LMSSetValue:(k,v)=>!S.on?no('set after the end: '+k):typeof v!=='string'||!rule[k]?.(v)?no(`set ${k} ${typeof v} ${String(v).slice(0,40)}`):(S.data[k]=v,'true'),
  LMSCommit:a=>{if(!S.on||a!=='')return no('commit');S.commits++;if(S.down)return'false';S.kept={...S.data};return'true'},LMSFinish:a=>!S.on||a!==''?no('finish'):(S.over++,S.on=false,'true'),LMSGetLastError:()=>'0'};
 return S}

/** The page of the package, opened. `where`: which window has the school's system. */
function open(html,{sys=null,where='parent',origin=SCHOOL,opens=true}={}){
 const code=/<script>\n([\s\S]*)<\/script>/.exec(html)[1],hear={},timers=[],said=[],windows=[];let now=Date.UTC(2027,0,20,17);
 const span={textContent:''},but={textContent:'',onclick:null},line={hidden:true,firstChild:span,lastChild:but},inside={name:'lesson',postMessage:(m,to)=>said.push({to:inside,m:plain(m),origin:to})},frame={src:'',contentWindow:inside};
 const D=class extends Date{static now(){return now}},w={document:{querySelector:s=>s==='iframe'?frame:null,getElementById:i=>i==='line'?line:null},location:{origin,reload(){w.again=true}},crypto:{getRandomValues:a=>{for(let i=0;i<a.length;i++)a[i]=(i*37+11)%256}},Uint8Array,URL,JSON,Math,Date:D,Number,String,isFinite,encodeURIComponent,unescape,btoa,
  addEventListener:(k,f)=>{(hear[k]??=[]).push(f)},setTimeout:(f,ms)=>{timers.push([ms,f])},open:(u)=>{if(!opens)return null;const o={name:'own',src:u,postMessage:(m,to)=>said.push({to:o,m:plain(m),origin:to})};windows.push(o);return o}};
 w.window=w;w.parent=w;w.top=w;const other={};other.parent=other;other.top=other;const shut={get API(){throw new Error('blocked')}};
 if(where==='parent'){other.API=sys?.API;w.parent=other;w.top=other}if(where==='far'){const mid={parent:other};other.API=sys?.API;w.parent=mid;w.top=other}if(where==='own')w.API=sys?.API;if(where==='opener'){other.API=sys?.API;w.opener=other}if(where==='blocked'){shut.parent=shut;w.parent=shut;w.top=shut}
 vm.createContext(w);vm.runInContext(code,w);
 const at=()=>{const m=/^([^#]*)#school=([\w-]+)(?:~([^]*))?$/.exec(frame.src);return{page:m[1],pass:JSON.parse(Buffer.from(m[2],'base64url').toString('utf8')),part:m[3]||''}};
 const tell=(m,{from=inside,origin:o='https://jarretaorcutt.github.io'}={})=>{const before=said.length;for(const f of hear.message)f({data:m,source:from,origin:o});return said.slice(before)};
 const ask=(what,more={},from)=>{const n=++open.n,a=tell({frostline:at().pass.p,n,what,...more},{from});eq(a.length,1,what+' is answered');eq([a[0].m.frostline,a[0].m.n],[at().pass.p,n],'with the same word and number');eq(a[0].origin,'https://jarretaorcutt.github.io','and only to the site');const {frostline,n:_,...r}=a[0].m;return r};
 return{w,frame,line,said,windows,at,tell,ask,later:ms=>{now+=ms;for(const [t,f] of timers.splice(0))t<=ms?f():timers.push([t-ms,f])},leave:()=>{for(const f of hear.pagehide||[])f({})},back:()=>{for(const f of hear.pageshow||[])f({persisted:true})},press:()=>but.onclick(),inside}}
open.n=0;

const P=page().Package,html=(key,o)=>P.make(key,o).files.find(f=>f.name==='index.html').text;

/* ---------- the zip ---------- */
{
 const w=page(),p=w.Package.make('lesson/cycle',{name:'Follow the refrigerant'});eq(p.name,'frostline-lesson-cycle.zip');eq(p.files.map(f=>f.name),['imsmanifest.xml','index.html'],'the manifest stands at the top');
 const f=unzip(w.Package.zip(p.files,new Date(2027,0,20,9,30,8)));eq(Object.keys(f),['imsmanifest.xml','index.html']);eq(f['index.html'].toString('utf8'),p.files[1].text);
 const b=Buffer.from(w.Package.zip([{name:'Größe 日本.txt',text:'°F → 72'},{name:'leer.txt',text:''}],new Date(2027,0,20,9,30,8))),u=unzip(b);eq(Object.entries(u).map(([k,v])=>[k,v.toString('utf8')]),[['Größe 日本.txt','°F → 72'],['leer.txt','']]);
 eq([b.readUInt16LE(10),b.readUInt16LE(12)],[9<<11|30<<5|4,47<<9|1<<5|20],'the hour and the day');eq(Object.keys(unzip(w.Package.zip([]) .length===22?w.Package.zip([{name:'a',text:'b'}]):[])),['a']);
 // one is one file, several come in one zip that says what to do with them
 eq(w.Package.save('lesson/cycle',{names:{'lesson/cycle':'Follow the refrigerant'}}),'frostline-lesson-cycle.zip');eq(w.saved.length,1);ok(unzip(w.saved[0].bytes)['imsmanifest.xml']);
 eq(w.Package.save(['lesson/cycle','bench/bench-recover','exam/core.hfc'],{names:{},best:false}),'frostline-for-your-course.zip');const all=unzip(w.saved[1].bytes);eq(Object.keys(all),['READ ME FIRST.txt','frostline-lesson-cycle.zip','frostline-bench-bench-recover.zip','frostline-exam-core.hfc.zip']);
 for(const k of Object.keys(all).slice(1))eq(Object.keys(unzip(all[k])),['imsmanifest.xml','index.html'],k);ok(/one at a time/.test(all['READ ME FIRST.txt'].toString()));
}

/* ---------- what stands in the manifest and on the page, for every piece of work there is ---------- */
{
 const w=page(),names=new Set,ids=new Set;let n=0;
 for(const key of Object.keys(plain(w.Catalog))){
  const evil=`${key} "quotes" & <tags> </script> \u2028 °F`,p=w.Package.make(key,{name:evil}),m=p.files[0].text,h=p.files[1].text;n++;
  ok(/^frostline-[a-z][\w.-]*\.zip$/.test(p.name),p.name);ok(!names.has(p.name.toLowerCase()),'no two files with the same name: '+p.name);names.add(p.name.toLowerCase());
  const list=[...m.matchAll(/ identifier="([^"]*)"/g)].map(x=>x[1]);eq(new Set(list).size,list.length,'each identifier once');for(const i of list)ok(/^[A-Za-z_][\w.-]*$/.test(i),'a name the schema takes: '+i);ids.add(list[0]);
  ok(m.includes('adlcp:scormtype="sco"')&&m.includes('<schemaversion>1.2</schemaversion>')&&m.includes('href="index.html"')&&!/masteryscore|dataFromLMS/i.test(m));ok(m.includes('&quot;quotes&quot; &amp; &lt;tags&gt;'),'the name cannot break the manifest');
  eq((h.match(/<script/g)||[]).length,1);eq((h.match(/<\/script/g)||[]).length,1,'the name cannot end the script');ok(!/\u2028/.test(/<script>([\s\S]*)<\/script>/.exec(h)[1]));ok(!/https?:\/\/(?!jarretaorcutt\.github\.io\/frostline608\/)/.test(h),'no other address');
  const o=open(h,{sys:system()}),a=o.at(),c=w.Catalog[key];eq(a.page+(a.part?'#'+a.part:''),SITE+c.h,'it opens the right page');eq([a.pass.k,a.pass.w,a.pass.g,a.pass.best,a.pass.to],[key,'s',true,true,SCHOOL])}
 ok(n>100,n+' pieces of work');eq(ids.size,n);
 for(const bad of ['lesson/nothing','toString','__proto__',''])assert.throws(()=>w.Package.make(bad),/no such lesson/);checks+=4;
 // a copy on a disk still makes packages that open the public site
 ok(open(page('file:///C:/frostline/class.html',SITE+'class.html').Package.make('lesson/cycle').files[1].text).frame.src.startsWith(SITE+'course/cycle.html'));assert.throws(()=>page('file:///C:/frostline/class.html').Package.make('lesson/cycle'),/no address/);checks++;
 ok(html('lesson/cycle',{site:'https://example.edu/hvac/'}).includes('https://example.edu/hvac/'));
}

/* ---------- a student does the work ---------- */
for(const where of ['parent','far','own','opener']){
 const sys=system(),o=open(html('lesson/cycle'),{sys,where});eq(sys.wrong,[]);eq([sys.data['cmi.core.lesson_status'],sys.data['cmi.core.exit']],['incomplete','suspend'],where+': begun, and not finished');ok(sys.commits===1&&sys.kept,'written down at once');ok(o.line.hidden);
 eq(o.ask('here'),{ok:true});eq(o.ask('keep',{text:'{"a":"°"}'}),{ok:true});eq(sys.kept['cmi.suspend_data'],'{"a":"°"}');o.later(312000);eq(o.ask('score',{score:87}),{ok:true,score:87});
 eq(['lesson_status','score.raw','score.min','score.max','session_time'].map(k=>sys.kept['cmi.core.'+k]),['completed','87','0','100','00:05:12']);eq(o.ask('keep',{text:''}),{ok:true});eq(sys.kept['cmi.suspend_data'],'','finished work leaves no place to go back to');
 o.later(60000);o.leave();eq(sys.over,1);eq(sys.kept['cmi.core.session_time'],'00:06:12','the whole time');o.leave();eq(sys.over,1,'ended once');eq(sys.wrong,[]);eq(sys.asked.filter(k=>/student/.test(k)),[],'it never asks who the student is');o.back();ok(o.w.again,'brought back from the browser’s memory, it starts new')}
{// better and worse, and a school that counts the newest
 const run=(old,best,score)=>{const sys=system({data:old===null?{}:{'cmi.core.score.raw':String(old),'cmi.core.lesson_status':'completed'}}),r=open(html('lesson/cycle',{best}),{sys}).ask('score',{score});eq(sys.wrong,[]);return[r,sys.data['cmi.core.score.raw'],sys.data['cmi.core.lesson_status']]};
 eq(run(null,true,0),[{ok:true,score:0},'0','completed'],'nothing right is a score too');eq(run(80,true,62),[{ok:true,score:62,kept:80},'80','completed']);eq(run(80,true,80),[{ok:true,score:80,kept:80},'80','completed']);eq(run(80,true,93),[{ok:true,score:93},'93','completed']);eq(run(80,false,62),[{ok:true,score:62},'62','completed']);eq(run(79.5,true,79),[{ok:true,score:79,kept:80},'79.5','completed']);
 const half=system({data:{'cmi.core.score.raw':'40','cmi.core.lesson_status':'incomplete'}});eq(open(html('lesson/cycle'),{sys:half}).ask('score',{score:20}),{ok:true,score:20},'a number from work that never ended does not stand in the way');
 for(const score of [101,-1,NaN,Infinity,'x',null,undefined,{}]){const sys=system(),r=open(html('lesson/cycle'),{sys}).ask('score',{score});eq([r.ok,sys.data['cmi.core.score.raw'],sys.wrong],[score===null,score===null?'0':'',[]],'only a number from 0 to 100: '+score)}}
{// what was kept comes back, whole
 const text=JSON.stringify({tries:['°F “a” 日本',"it's & <b>"]}),o=open(html('lesson/cycle'),{sys:system({data:{'cmi.suspend_data':text,'cmi.core.lesson_status':'incomplete'}})});eq(o.at().pass.had,text);eq(o.at().page,SITE+'course/cycle.html');
 const sys=system(),p=open(html('lesson/cycle'),{sys});eq(p.ask('keep',{text:'x'.repeat(4000)}),{ok:true});eq(p.ask('keep',{text:'y'.repeat(4001)}),{ok:false},'too long is not sent');eq(p.ask('keep',{text:{a:1}}),{ok:false});eq(sys.kept['cmi.suspend_data'].length,4000);eq(sys.wrong,[])}

/* ---------- visits that do not count ---------- */
for(const [how,why] of [[{mode:'browse'},'browse'],[{mode:'review',data:{'cmi.core.score.raw':'70','cmi.core.lesson_status':'completed','cmi.suspend_data':'old'}},'review'],[{credit:'no-credit'},undefined]]){
 const sys=system(how),was=plain(sys.data),o=open(html('lesson/cycle'),{sys}),a=o.at().pass;eq([a.w,a.g,a.m,a.had],['s',false,why,undefined]);eq(o.ask('here'),{ok:true});eq(o.ask('score',{score:90}),{ok:false});eq(o.ask('keep',{text:'x'}),{ok:false});o.leave();
 const look=why==='browse';eq(plain(sys.data),look?{...was,'cmi.core.lesson_status':'browsed'}:was,'nothing is written, but that somebody looked');eq([sys.commits,sys.over,sys.wrong],[+look,1,[]])}
{// a preview of work that is begun or done leaves its mark alone
 for(const at of ['incomplete','completed','passed','failed','browsed']){const sys=system({mode:'browse',data:{'cmi.core.lesson_status':at,'cmi.core.score.raw':'70'}}),o=open(html('lesson/cycle'),{sys});o.leave();eq([sys.data['cmi.core.lesson_status'],sys.data['cmi.core.score.raw'],sys.commits],[at,'70',0])}}

/* ---------- no school, no network, no patience ---------- */
for(const where of ['none','blocked']){
 const o=open(html('lesson/cycle'),{where}),a=o.at().pass;eq([a.w,a.g],['',false]);ok(!o.line.hidden&&/no course around this page/.test(o.line.firstChild.textContent));eq(o.ask('score',{score:90}),{ok:false});ok(!o.line.hidden,'the line stays');o.press();ok(o.line.hidden);o.leave()}
{const sys=system(),o=open(html('lesson/cycle'),{sys});o.ask('here');o.later(15000);ok(o.line.hidden,'it answered, so nothing is said')}
{// the page did not open inside the course: in its own window it does, and its score arrives
 const sys=system(),o=open(html('lesson/cycle'),{sys});o.later(14000);ok(o.line.hidden);o.later(1000);ok(!o.line.hidden&&/needs the internet/.test(o.line.firstChild.textContent)&&/own window/.test(o.line.lastChild.textContent));o.press();eq(o.windows.length,1);eq(o.windows[0].src,o.frame.src);ok(o.line.hidden);
 eq(o.ask('here',{},o.windows[0]),{ok:true});eq(o.ask('score',{score:55},o.windows[0]),{ok:true,score:55});eq(sys.kept['cmi.core.score.raw'],'55');
 const p=open(html('lesson/cycle'),{sys:system(),opens:false});p.later(15000);p.press();ok(!p.line.hidden,'a browser that opens no window: the line stays')}
{// the school's system is down, and comes back
 const sys=system({down:true}),o=open(html('lesson/cycle'),{sys});eq(o.ask('score',{score:70}),{ok:false,again:true});sys.down=false;eq(o.ask('score',{score:70}),{ok:true,score:70},'the same score, sent again, is new to it');eq(sys.kept['cmi.core.score.raw'],'70');
 const two=system({down:true}),p=open(html('lesson/cycle'),{sys:two});p.ask('score',{score:70});two.down=false;eq(p.ask('score',{score:50}),{ok:true,score:50,kept:70},'the better one that could not be sent goes out with the next');eq(two.kept['cmi.core.score.raw'],'70');
 const new_=system({down:true}),q=open(html('lesson/cycle',{best:false}),{sys:new_});q.ask('score',{score:70});new_.down=false;eq(q.ask('score',{score:50}),{ok:true,score:50});eq(new_.kept['cmi.core.score.raw'],'50');
 const end=system({down:true}),r=open(html('lesson/cycle'),{sys:end});r.ask('score',{score:64});end.down=false;r.leave();eq(end.kept['cmi.core.score.raw'],'64','leaving saves it once more')}
{// strangers
 const sys=system(),o=open(html('lesson/cycle'),{sys}),word=o.at().pass.p;ok(word.length>=18,'a word nobody guesses');for(const m of [null,undefined,'x',7,{},{frostline:'guess',n:1,what:'score',score:100},{n:1,what:'score',score:100}])eq(o.tell(m),[]);
 eq(o.tell({frostline:word,n:1,what:'score',score:100},{from:{postMessage(){throw new Error('answered a stranger')}}}),[],'the right word from another window');eq(sys.data['cmi.core.score.raw'],'');eq(o.ask('what is this'),{ok:true},'a word from a newer lesson does no harm');eq(sys.wrong,[]);
 const q=o.tell({frostline:word,n:5,what:'here'},{origin:'null'});eq(q[0].origin,'*','a lesson without an address of its own still gets its answer')}

console.log(`The file for a school's own system: ${checks.toLocaleString('en-US')} checks pass`);
