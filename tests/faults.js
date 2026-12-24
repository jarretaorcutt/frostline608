/* Checks "Find the fault": every case can be solved from its evidence, and every wrong name is answered fairly.  node tests/faults.js */
'use strict';
const assert=require('assert'),path=require('path'),C=require('../rig/cycle.js');
const X=require('../faults/cases.js'),all=X.CHECKS.map(c=>c.key);let n=0;const ok=(v,...m)=>{n++;assert(v,m.join(' '))};
assert.deepStrictEqual(X.KEYS,Object.keys(C.FAULTS));
const least={};
for(const key of X.KEYS)for(let seed=1;seed<=160;seed++){
 const c=X.make(key,seed),where=`${key} ${seed}`;
 // The same number always gives the same call.
 if(seed<4)ok(JSON.stringify(X.make(key,seed).now)===JSON.stringify(c.now),where,'changes between runs');
 for(const k of ['suction','head','suctionT','liquidT','amps','split'])ok(Number.isFinite(c.now[k])&&c.now[k]>0,where,k);
 ok(c.now.suction>30&&c.now.head<650,where,'pressures no one would see',c.now.suction,c.now.head);
 // With everything checked only one answer is left, and it is the right one.
 const left=X.fits(c,all);ok(left.length===1&&left[0]===key,where,'all checks leave',left.join());
 const b=X.best(c);ok(b.length<=4,where,'needs',b.join());(least[key]=least[key]||new Set()).add(b.join('+'));
 ok(X.judge(c,b,key).right&&X.judge(c,b,key).sure,where,'best checks do not prove it');
 // The proof picked out of a student's own checks really proves it, and never leans on more than it has to.
 const own=X.prove(c,all);ok(own.length===b.length,where,'prove and best disagree');ok(X.prove(c,[])===null,where,'nothing proves nothing');if(key==='bulb')ok(!own.includes('filter')&&own.includes('drier')&&own.includes('high'),where,'credits the wrong check:',own.join());if(key==='over')ok(own.includes('settle')&&own.includes('high'),where,'credits the wrong check:',own.join());
 // The true fault always fits whatever has been checked so far.
 for(let i=1;i<=all.length;i++)ok(X.fits(c,all.slice(0,i)).includes(key),where,'ruled itself out after',all.slice(0,i).join());
 // A wrong name gets an answer that names a real difference, or a check that would show one.
 for(const g of X.KEYS)if(g!==key){for(const t of [[],['gauges'],['gauges','low','high'],all]){const j=X.judge(c,t,g);ok(!j.right&&j.say.length>20&&!/undefined|NaN/.test(j.say),where,g,j.say);if(j.next)ok(!t.includes(j.next),where,g,'sent to a check already taken')}
  ok(X.judge(c,all,g).clash,where,'nothing speaks against',g)}
 ok(X.stars(c,b,0)===3&&X.stars(c,all,2)===1,where,'stars')}
// The readings point the way the table in the written lesson says they do.
const TABLE={leak:['low','low','high','low'],filter:['low','low','normal','normal'],condenser:['normal','high','normal','normal'],over:['normal','high','normal','high'],air:['normal','high','normal','high']};
for(const k in TABLE)for(let s=1;s<=160;s++){const c=X.make(k,s);['suction','head','superheat','subcool'].forEach((f,i)=>ok(c.word(f)===TABLE[k][i],k,s,f,'is',c.word(f),'not',TABLE[k][i],c.is[f],c.ok[f]))}
// A plugged drier and a TXV stuck nearly closed both leave the coil short with liquid waiting behind them. Liquid can not leave colder than the outdoor air, so
// subcooling is only a little high and head pressure is normal to low. Gauges and clamps can not tell the two apart. The temperature drop across the drier can.
for(const k of ['drier','bulb'])for(let s=1;s<=160;s++){const c=X.make(k,s),both=['gauges','low','high'];
 ok(c.word('suction')==='low'&&c.word('superheat')==='high'&&c.word('subcool')==='high'&&c.word('head')!=='high',k,s,'does not look like a blocked liquid line',JSON.stringify(c.is));
 ok(c.now.liquidT>=c.day.outdoor-1,k,s,'liquid colder than the outdoor air');
 const l=X.fits(c,both);ok(l.includes('drier')&&l.includes('bulb'),k,s,'gauges and clamps should leave both, not',l.join());
 const m=X.fits(c,[...both,'drier']);ok(m.length===1&&m[0]===k,k,s,'the drier check should settle it, not leave',m.join());
 ok(c.is.drop===(k==='drier'),k,s,'drop across the drier');ok(X.judge(c,both,k==='drier'?'bulb':'drier').next==='drier',k,s,'should send you to the drier')}
// The same goes for extra refrigerant and trapped air. The shut-off test settles that one.
for(const k of ['over','air'])for(let s=1;s<=160;s++){const c=X.make(k,s),l=X.fits(c,['gauges','low','high']);ok(l.includes('over')&&l.includes('air'),k,s,'gauges and clamps should leave both, not',l.join());
 const m=X.fits(c,['gauges','low','high','settle']);ok(m.length===1&&m[0]===k,k,s,'the shut-off test should settle it, not leave',m.join())}
for(const k of X.KEYS){ok(X.IDEA[k]&&X.IDEA[k].length===3,k);ok(require('fs').existsSync(path.join(__dirname,'../course',X.IDEA[k][2]+'.html')),k,'lesson page missing')}
console.log(`Find the fault: ${n} checks, all sound.`);for(const k in least)console.log(' ',k.padEnd(10),[...least[k]].slice(0,3).join('  or  '));
