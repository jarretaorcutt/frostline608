// Checks every building in system/park/. Zero buildings is fine. Run: node tests/system_park.js
const fs=require('fs'),path=require('path'),M=require('../system/model.js'),dir=path.join(__dirname,'../system/park');
for(const f of (fs.existsSync(dir)?fs.readdirSync(dir):[]).filter(f=>f.endsWith('.model.js')).sort())require(path.join(dir,f));
let bad=0;const fail=m=>{bad++;console.log('FAIL',m)};
const bust=v=>typeof v==='number'?!Number.isFinite(v):/NaN|undefined/.test(String(v));
const keys=M.KEYS.filter(k=>M.GROUP[k]==='park');
for(const k of keys){
 const items=d=>[...M.TEST[k](d),...(M.TEST2[k]?M.TEST2[k](d):[])],start=M.START[k],good=M['GOOD_'+k];
 if(items(start).filter(t=>!t.ok).length<3)fail(k+': START fails fewer than 3 tests');
 if(!good)fail(k+': no M.GOOD_'+k);else for(const t of items(good))if(!t.ok)fail(`${k}: GOOD fails "${t.id}"`);
 const check=d=>{for(const t of [0,50,95,105]){const o=M.RUN[k](d,t);for(const x of ['kw','cost'])if(bust(o[x]))fail(`${k}: ${x} is ${o[x]} at ${t}F`)}
  for(const t of items(d))if(bust(t.say))fail(`${k}: test "${t.id}" says NaN or undefined`)};
 check(start);if(good)check(good);
 for(const [id,vals] of Object.entries(M.RANGES[k]||{}))for(const v of vals)check({...(good||start),[id]:v});
 console.log(k,'ok');
}
console.log(keys.length+' park building(s) checked'+(bad?', '+bad+' problem(s)':''));process.exit(bad?1:0)
