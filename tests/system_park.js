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
// Fabrication shop: the numbers that its formulas hinge on.
if(M.TEST.shop){const g=M.GOOD_shop,ok=(d,id)=>M.TEST.shop(d).find(t=>t.id===id).ok,chk=(c,m)=>{if(!c)fail('shop: '+m)};
 chk(ok({...g,arm:600},'capture'),'600 cfm an arm (100 fpm) should catch the fume');chk(!ok({...g,arm:500},'capture'),'500 cfm an arm should not');chk(!ok({...g,arm:1300},'capture'),'over 200 fpm should not');
 chk(!ok({...g,fork:'propane'},'co'),'a propane forklift should fail the CO check');chk(!ok({...g,mua:'none'},'pressure'),'exhaust with no makeup air should fail');chk(!ok({...g,hvls:false},'strat'),'no ceiling fans should fail stratification')}
// Gold mine: the numbers its formulas hinge on.
if(M.TEST.mine){const g=M.GOOD_mine,ok=(d,id)=>M.TEST.mine(d).find(t=>t.id===id).ok,chk=(c,m)=>{if(!c)fail('mine: '+m)};
 chk(Math.abs(M.MINE.rockT(2700)-140)<3,'rock at 2,700 ft should be about 140F (Goldstrike)');
 chk(ok({...g,cfmhp:100},'dilute')&&!ok({...g,cfmhp:75},'dilute'),'100 cfm per hp passes, 75 does not');
 chk(!ok({...g,fan:200000,cfmhp:140},'dilute'),'a small fan cannot deliver the air asked for');
 chk(!ok({...g,diesel:'t2'},'dpm')&&ok({...g,diesel:'bev'},'dpm'),'Tier 2 fails the 160 ug/m3 soot limit and battery trucks pass');
 chk(!ok({...g,cool:0},'heat'),'no cooling should fail the wet-bulb check');chk(!ok({...g,dust:'spray'},'silica'),'water sprays alone should fail the silica check');
 chk(!ok({...g,vod:false},'vod'),'a fan with no demand control should fail the VOD check');
 chk(M.RUN.mine(g,95).kwFan<M.RUN.mine({...g,vod:false},95).kwFan,'VOD should cut fan power')}
console.log(keys.length+' park building(s) checked'+(bad?', '+bad+' problem(s)':''));process.exit(bad?1:0)
