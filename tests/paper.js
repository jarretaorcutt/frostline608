/* The paper test: the same number deals the same test, every section is covered, the key is right, and a wrong number is caught. Run: node tests/paper.js */
'use strict';
const assert=require('assert'),path=require('path');global.window={};require(path.join(__dirname,'../exam/bank.js'));const B=window.ExamBank,P=require('../paper.js');
const by=new Map(B.questions.map(q=>[q.id,q])),SECS=['core','type1','type2','type3'];let n=0;const ok=(v,m)=>{n++;assert.ok(v,m)},eq=(a,b,m)=>{n++;assert.deepStrictEqual(a,b,m)};
const counts=[0,0,0,0],used=new Set,codes=new Set;
for(let mask=1;mask<16;mask++)for(const per of [10,25,0])for(const seed of [0,1,7,417,4817,9999]){
 const secs=SECS.filter((_,i)=>mask>>i&1),t=P.make({secs,per,seed}),r=P.read(t.code);
 eq(r,{secs,per,seed,fits:true},t.code);eq(P.make(r),t,'the number alone brings it back');ok(!codes.has(t.code));codes.add(t.code);eq(t.secs.map(s=>s.key),secs);
 for(const s of t.secs){
  const all=B.questions.filter(q=>q.section===s.key&&!q.job);eq(s.list.length,per?Math.min(per,all.length):all.length);eq(new Set(s.list.map(q=>q.id)).size,s.list.length,'no question twice');
  const topics=new Set(s.list.map(q=>by.get(q.id).topic)),whole=new Set(all.map(q=>q.topic));eq(topics.size,Math.min(whole.size,s.list.length),'topics take turns');
  for(const q of s.list){const o=by.get(q.id);used.add(q.id);eq(q.a[q.c],o.a[o.c],q.id+' key');eq([...q.a].sort(),[...o.a].sort());eq(q.q,o.q);}}}
for(let seed=0;seed<300;seed++)for(const s of P.make({secs:SECS,per:25,seed}).secs)for(const q of s.list)counts[q.c]++;
ok(used.size===B.questions.filter(q=>!q.job).length,'every question can come up, but none about the AIM Act');const all=counts.reduce((a,b)=>a+b);for(const c of counts)ok(c/all>.22&&c/all<.28,'answers are spread over A, B, C and D: '+counts);
/* Two deals are different tests. */
const a=P.make({secs:['core'],per:25,seed:1}),b=P.make({secs:['core'],per:25,seed:2}),same=a.secs[0].list.filter(q=>b.secs[0].list.some(x=>x.id===q.id)).length;ok(same<16,same+' of 25 the same');
/* A number from an earlier day still opens the test it was printed with. One step back there were eight questions less, and before December 25, 2026, two steps back, there were AIM Act questions too. */
const NEW=[['core-80','core-81','core-82','type2-49','type3-42','type3-43','type3-44','type3-45'],['core-79','type3-40','type3-41']];
for(const old of [1,2])for(const secs of [['core'],['type3'],SECS])for(const per of [10,25,0])for(const seed of [2,417]){
 const t=P.make({secs,per,seed,old}),r=P.read(t.code);if([0,1,2].slice(0,old).some(k=>P.make({secs,per,seed,old:k}).code===t.code))continue;
 eq(r,{secs,per,seed,old,fits:true},t.code);eq(P.make(r),t);const ids=t.secs.flatMap(s=>s.list.map(q=>q.id));ok(!NEW.slice(0,old).flat().some(id=>ids.includes(id)),'nothing newer than the paper');
 if(old===1)ok(!ids.includes('core-30')&&(per||!secs.includes('type3')||ids.includes('type3-40')),'no AIM Act question, and the ones of that day');else if(!per&&secs.includes('core'))ok(ids.includes('core-30'),'the old questions are still in it')
 for(const s of t.secs)for(const q of s.list)if(q.id==='type3-27')ok(/small repair that is not a major one/.test(q.q),'in the words of that day');else if(q.id==='type2-17')ok(q.q.includes(old===2?'100 lb':'80 lb'),'and with its numbers')}
for(const id of NEW.flat())ok(B.questions.some(q=>q.id===id),'there is a question '+id);
/* What a person types. */
const code=P.make({secs:['core','type2'],per:25,seed:4817}).code;ok(/^E25-4817-[0-9A-F]{2}$/.test(code),code);
eq(P.read(code.toLowerCase().replace(/-/g,' ')).fits,true);eq(P.read(code.slice(0,-3)).fits,true,'without the check digits');for(const bad of ['','hello','P25-4817','E30-4817','E25-481','E25-4817-3FF',null,undefined,'<b>'])eq(P.read(bad),null,String(bad));
let caught=0,slips=0;for(let i=4;i<8;i++)for(let d=0;d<10;d++){const s=code.slice(0,i)+d+code.slice(i+1);if(s!==code){slips++;if(!P.read(s).fits)caught++}}ok(caught>=slips-1,`${caught} of ${slips} slips caught`);
/* A question edited later: the number still opens, and it says so. */
const q=by.get(P.make({secs:['core'],per:0,seed:3}).secs[0].list[0].id),c3=P.make({secs:['core'],per:0,seed:3}).code,was=q.q;q.q+=' ';eq(P.read(c3).fits,false);q.q=was;eq(P.read(c3).fits,true);
eq(P.make({secs:[],per:25,seed:1}).code,'');
console.log(`paper tests: ${n} checks passed. Letters ${counts.join(', ')}. ${code}`);
