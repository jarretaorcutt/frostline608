/* A made-up class, so a teacher can try the class page before anyone hands in a file. No real people, and the same ones every time.
   Sample.files(now)  gives [{name,text}], record files like the ones students save.  Sample.list  is the list this class was given.  tests/ and the demo use it too. */
(function(root){
'use strict';
const list=['lesson/heat','lesson/cycle','lesson/superheat','lesson/recovery','exam/core','bench/bench-recover','fault/call-109','mock/core+type2'];
/* name, how often they are right at first, how much better they get, how many of the list they did, minutes away from done, what they find hard */
const WHO=[['Ana Reyes',.86,.1,8,['core.law']],['Ben Carter',.71,.16,8,['core.recover','type2.hp-leaks','lesson/superheat']],['Chris Doan',.55,.2,6,['core.recover','core.rules','lesson/superheat']],['Dana Whitfield',.9,.06,8,[]],['Eli Okafor',.64,.12,7,['core.recover','core.dryout','lesson/superheat']],['Fay Lindqvist',.58,.05,3,['core.recover','core.ozone','lesson/superheat']],['Gus Moreno',.78,.1,8,['core.recover']],['Hana Kim',.69,.2,5,['core.recover','core.rules','lesson/recovery']]];
/** The same numbers in the same order from the same seed. */
const dice=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function one([name,at,gain,much,hard],k,now){
 const r=dice(77+k*31),C=root.Catalog,A=root.Asks,tries=[],day0=now-(20+k%3)*864e5;let n=0,when=day0,id=0;
 const right=(p,tag)=>r()<Math.min(.98,Math.max(.05,p-(hard.includes(tag)?.42:0)+(hard.includes(tag)?0:.06)));
 const push=(kind,ref,items,more={})=>{when+=(.4+r()*1.7)*864e5*(20/Math.max(11,much*2.2))*.62;const start=Math.min(when,now-36e5*(9-Math.min(8,n*.2))),used=Math.round((more.min||10)*60*(.7+r()*.7));tries.push({id:`made-up-${k}-${id++}`,kind,ref,title:C[kind+'/'+ref]?.t||'',of:items.length,start:Math.round(start),end:Math.round(start+used*1000),used,n:++n,items,...(more.score!==undefined?{score:more.score}:{}),...(more.place?{place:more.place}:{})})};
 /** The real steps of a lesson or a bench part, when the site knows them (src/assign.json), so the made-up class has real skills. */
 const steps=(ref,n)=>{const l=Object.values(root.Assign||{}).flatMap(x=>x.split(' ')).filter(x=>x.startsWith(ref+'/')&&!/\/(more|check)-\d+$/.test(x));return l.length?l:Array.from({length:n||10},(_,i)=>`${ref}/step-${i+1}`)};
 const lesson=(ref,p)=>push('lesson',ref,steps(ref,C['lesson/'+ref].n).map(id=>({id,skill:'',ok:right(p,'lesson/'+ref),tries:1})),{min:C['lesson/'+ref].m||10});
 const ask=(sec,count,p,kind,ref)=>{const all=Object.keys(A).filter(q=>sec.includes(q.split('-')[0])).map(q=>[r(),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),take=sec.flatMap(s=>all.filter(q=>q.startsWith(s+'-')).slice(0,count));push(kind,ref,take.map(q=>({id:'exam/'+q,skill:'',ok:right(p,A[q][1]),tries:1})),{min:sec.length*count*.7})};
 for(let i=0;i<much;i++){const [kind,ref]=list[i].split('/');
  if(kind==='lesson'){lesson(ref,at);if(r()<.4)lesson(ref,at+gain)}
  else if(kind==='bench'){const c=C[list[i]];push('bench',ref,steps(ref,c.n||9).map(id=>({id,skill:'',ok:right(at,ref),tries:1})),{min:c.m||12})}
  else if(kind==='fault')push('fault','leak',['name','proof','repair'].map(x=>({id:'fault/leak/'+x,skill:'',ok:right(at,'fault'),tries:1})),{min:9,score:0,place:{call:109}});
  else if(kind==='exam'){ask(['core'],50,at-.06,'exam','core');ask(['core'],50,at+gain,'exam','core')}
  else{ask(['core','type2'],25,at-.04,'mock','core+type2');ask(['core','type2'],25,at+gain,'mock','core+type2')}}
 for(const t of tries)if(t.kind==='fault')t.score=Math.round(t.items.filter(i=>i.ok).length*100/3);
 const body={frostline:'record',about:'A made-up student.',v:1,saved:now-36e5*(k+1),who:{name,class:'HVAC 101'},tries};return{name:`frostline-${name.toLowerCase().replace(/\W+/g,'-')}.txt`,text:JSON.stringify({...body,sum:root.Record.sum(JSON.stringify(body))})}}
root.Sample={list,files:(now=Date.now())=>WHO.map((w,k)=>one(w,k,now))};if(typeof module==='object'&&module.exports)module.exports=root.Sample;
})(typeof window!=='undefined'?window:globalThis);
