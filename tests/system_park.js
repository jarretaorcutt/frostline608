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
// Kitchen: IMC 507.5 backshelf rates, and the extra-heavy (solid fuel) row.
if(M.TEST.kitchen){const g=M.GOOD_kitchen,t=(d,id)=>M.TEST.kitchen(d).find(x=>x.id===id),chk=(c,m)=>{if(!c)fail('kitchen: '+m)};
 chk(t({...g,hood:'back',rate:400},'capture').ok,'a backshelf hood at 400 cfm/ft is allowed over heavy duty');chk(!t({...g,hood:'back',rate:375},'capture').ok,'a backshelf hood under 400 over heavy duty should fail');
 chk(!t({...g,hood:'back',duty:'xheavy',rate:700},'capture').ok,'a backshelf hood over solid fuel is not allowed');chk(t({...g,duty:'xheavy',rate:550,clean:'month'},'capture').ok,'550 cfm/ft wall canopy over extra-heavy duty passes');
 chk(!t({...g,duty:'xheavy',rate:550,clean:'quarter'},'grease').ok,'solid fuel needs a monthly inspection');chk(!t({...g,duty:'light',clean:'year'},'grease').ok&&t({...g,duty:'light',clean:'half'},'grease').ok,'once a year is only for low-volume places, not for a restaurant open every day')}
// Cold storage: EPA leak rules, propane circuits, CO2 transcritical point.
if(M.TEST.cold){const g=M.GOOD_cold,K=M.COLDSTORE,t=(d,id)=>M.TEST.cold(d).find(x=>x.id===id),chk=(c,m)=>{if(!c)fail('cold: '+m)};
 const big={...g,refr:'r448a',sys:'rack',built:'now'};chk(K.charge(big)>=1500,'the R-448A rack holds 1,500 lb or more');
 chk(!t({...big,leaks:'quarter'},'leak').ok,'1,500 lb of HFC without automatic leak detection should fail (40 CFR 84.108)');
 const mid={...big,sys:'dist'};chk(K.charge(mid)>=500&&K.charge(mid)<1500,'distributed R-448A racks hold 500 to 1,500 lb');
 chk(!t({...mid,leaks:'year'},'leak').ok&&t({...mid,leaks:'quarter'},'leak').ok,'500+ lb of HFC: yearly checks fail, quarterly pass');
 chk(!t({...g,refr:'r290',sys:'rack'},'safe').ok&&t({...g,refr:'r290',sys:'pack'},'safe').ok,'propane only as packaged units (UL 60335-2-89, 500 g a circuit)');
 chk(K.CO2_TC>=77&&K.CO2_TC<=82,'CO2 goes transcritical near 80F outside, under its 87.8F critical point');
 // The order CoolProp gives for one cooler plant (coil at 20F, 70% compressor): CO2 ties R-404A at 57F, loses to it by 86F, and by more at 95F.
 const r=T=>K.cop('co2',T,false)/K.cop('r404a',T);chk(Math.abs(r(57)-1)<.05,'CO2 and R-404A should be about equal at 57F');chk(r(86)<.85&&r(86)>.7,'R-404A should be ahead of CO2 at 86F');chk(r(95)<r(86)-.02,'the gap should be wider at 95F');
 chk(['r404a','r448a','r290','nh3'].every((k,i,a)=>!i||K.cop(k,86)>K.cop(a[i-1],86)),'at 86F: R-404A, then R-448A, propane and ammonia');
 chk(!t(M.START.cold,'energy').ok,'the plant you start with uses more than a typical store')}
// Charts read a number on a hot day, not "none".
for(const k of ['cold','shop'])if(M.TEST[k]){const c=M.curve(k,M.START[k]),at=c.need.find(p=>p[0]===95),gv=c.give.find(p=>p[0]===95);if(at[1]===null||gv[1]===null)fail(k+': chart reads none at 95F')}
// Shop: on the coldest night with exhaust and no makeup air, the hint names the makeup air.
if(M.TEST.shop){const s=M.TEST.shop(M.START.shop).find(x=>x.id==='heat').say;if(!/makeup air/.test(s))fail('shop: the coldest-night hint should blame the missing makeup air')}
// Mine: diesel is not reported as natural gas therms.
if(M.TEST.mine&&M.RUN.mine(M.START.mine,50).therm!==0)fail('mine: diesel should not be counted as gas therms');
console.log(keys.length+' park building(s) checked'+(bad?', '+bad+' problem(s)':''));process.exit(bad?1:0)
