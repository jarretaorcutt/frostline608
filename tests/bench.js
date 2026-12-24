/* The recovery and evacuation model: node tests/bench.js
   Checks it against published numbers where there are any, and against what techs see where there are not. */
const M=require('../bench/model.js'),C=require('../rig/cycle.js');
let n=0,bad=0;const ok=(name,v,note='')=>{n++;if(!v){bad++;console.log('FAIL '+name+(note===''?'':'  '+note))}},near=(name,a,b,tol)=>ok(name,Math.abs(a-b)<=tol,`${(+a).toFixed(2)}, wanted ${b} within ${tol}`);
const MIN=.5;

/* ---------- properties ---------- */
for(const t of [-40,0,32,40,70,80,100,120,140])near(`R-410A at ${t} °F matches the site chart`,M.psig(M.psat(t)),C.psat(t),Math.max(1.6,C.psat(t)*.008));
near('R-410A vapor at 80 °F and 0 psig',M.gas(14.7,80),.1866,.002);near('and at 100 psia, within 3 percent',M.gas(100,80),1.3817,.035);
near('saturation round trip',M.tsat(M.psat(63)),63,.05);
near('water boils at 212 °F at sea level',M.water(212),760000,1500);near('at 72 °F it takes about 20,000 microns',M.water(72),20080,150);near('ice at 32 °F',M.water(32),4585,30);
near('at 500 microns water boils near 12 below zero',M.boils(500),-12.1,.6);ok('lower pressure, lower boiling point',M.boils(1000)>M.boils(500));
near('1 psi of vacuum is about 2 in Hg',M.gauge(13.696).v,2.036,.01);ok('gauge reads in Hg below zero',M.gauge(10).unit==='in Hg'&&M.gauge(30).unit==='psig');

/* ---------- 40 CFR 82.156, Table 1 ---------- */
const lvl=(kind,charge,made)=>M.required({kind,charge,made}).vac;
ok('very high pressure: 0',lvl('veryhigh',5)===0&&lvl('veryhigh',500,'before')===0);
ok('high pressure under 200 lb: 0, old or new machine',lvl('high',7)===0&&lvl('high',199,'before')===0);
ok('high pressure 200 lb and up: 10 new, 4 old',lvl('high',200)===10&&lvl('high',200,'before')===4);
ok('medium under 200 lb: 10 new, 4 old',lvl('medium',50)===10&&lvl('medium',50,'before')===4);
ok('medium 200 lb and up: 15 new, 4 old',lvl('medium',200)===15&&lvl('medium',300,'before')===4);
near('low pressure: 25 mm Hg absolute',M.required({kind:'low'}).p*51.715,25,.1);
ok('small appliance: 90 running, 80 not, 80 with an old machine',M.required({kind:'small'}).share===.9&&M.required({kind:'small',running:false}).share===.8&&M.required({kind:'small',made:'before'}).share===.8);
ok('R-410A counts as high pressure at 104 °F',M.pressureKind(M.psat(104))==='high',M.psat(104).toFixed(1));

/* ---------- the cylinder ---------- */
{const c=M.capacity();near('50 lb cylinder holds 40.4 lb of R-410A',c.net,40.4,.1);near('and stops at 69.1 lb on the scale',c.gross,69.1,.1);near('room left with 12.4 lb in it',c.room(12.4),28,.1);
 const y=M.cylinder({lb:c.net,T:77});near('80 percent by weight is 80 percent liquid at 77 °F',M.liquid(y)*100,80,2.2);
 near('80 percent goes liquid full near 134 °F',M.fullAt(c.net),134,1);ok('90 percent goes full far sooner',M.fullAt(c.net*9/8)<115);
 y.T=100;const a=M.cylinderP(y);y.T=80;ok('a warm cylinder pushes back harder',a>M.cylinderP(y)+70);
 near('pressure in a sound cylinder tells its temperature',M.psig(M.cylinderP(M.cylinder({lb:12,T:80}))),235,.1);
 {const chart=require('../rig/cycle.js').CHART.filter(([t])=>t<=150);ok('every pressure is the one the site prints on its chart',chart.every(([t,g])=>Math.abs(M.psig(M.psat(t))-g)<.8),chart.map(([t,g])=>[t,g,M.psig(M.psat(t)).toFixed(1)]).filter(x=>Math.abs(x[1]-x[2])>=.8).join(' '))}
 ok('air left in it reads high',M.cylinderP(M.cylinder({lb:12,air:14.7}))>M.cylinderP(M.cylinder({lb:12}))+14);
 // CoolProp 8 for R-410A with no vapor left: pounds in a 47.7 lb cylinder, °F, psig.
 for(const [lb,T,g] of [[40.4,136,536],[40.4,140,624],[45.45,110,366],[45,122,651],[45.45,122,726]])near(`${lb} lb at ${T} °F is packed solid with liquid at about ${g} psig`,M.psig(M.cylinderP(M.cylinder({lb,T}))),g,8);
 {let last=0,most=0;for(let T=100;T<=150;T+=.25){const p=M.cylinderP(M.cylinder({lb:40.4,T}));if(last)most=Math.max(most,p-last);last=p}ok('pressure climbs without a jump when the last vapor goes',most<8,most.toFixed(1))}
 const full=M.cylinder({lb:45,T:122});ok('over full and hot, pressure passes the 600 psig relief',M.psig(M.cylinderP(full))>600)}

/* ---------- recovery ---------- */
function pullDown(how,cyl={},sys={},stop=0,upto=90){const s=M.system(sys),c=M.cylinder({lb:12.4,...cyl}),was=s.lb+c.lb;let t=0,r,maxHead=0,cold=99,first=0;while(t<upto){r=M.recover(s,c,how,.25);t+=.25;if(t===1)first=c.lb-(cyl.lb??12.4);maxHead=Math.max(maxHead,M.psig(r.head));cold=Math.min(cold,s.T);if(r.trip||M.gauge(r.p).n<=-stop)break}return{t,s,c,r,maxHead,cold,first,lost:was-s.lb-c.lb,got:c.lb-(cyl.lb??12.4)}}
const good=pullDown({from:'liquid',cores:false}),vap=pullDown({from:'vapor',cores:true}),stuck=pullDown({from:'liquid',cores:true}),hot=pullDown({from:'liquid',cores:false},{T:115,amb:115}),iced=pullDown({from:'liquid',cores:false},{T:50,ice:true});
ok('liquid first, cores out: 8 to 18 minutes',good.t>=8&&good.t<=18,good.t);ok('vapor only takes much longer',vap.t>good.t*1.4,vap.t+' against '+good.t);ok('cores left in slow it down',stuck.t>good.t,stuck.t);
ok('a hot cylinder slows it and raises head pressure',hot.t>good.t&&hot.maxHead>good.maxHead+60,[hot.t,hot.maxHead|0,good.maxHead|0]+'');ok('an ice bath speeds it up',iced.t<good.t&&iced.maxHead<good.maxHead,iced.t);
ok('nothing is lost on the way',Math.abs(good.lost)<1e-6&&Math.abs(vap.lost)<1e-6);near('most of the charge is on the scale',good.got,6.72,.12);ok('liquid leaves at pounds a minute, vapor at a fraction',good.first>3&&vap.first<.7,[good.first,vap.first]+'');
ok('boiling off the last liquid makes it cold',vap.cold<60);ok('the cylinder warms as it fills',vap.c.T>86);
{const p0=M.psig(M.systemP(good.s));M.settle(good.s,5);const p1=M.psig(M.systemP(good.s));ok('shut off at 0 psig, pressure comes back from the oil',p1>p0+2&&p1<20,p1.toFixed(1))}
{const deep=pullDown({from:'liquid',cores:false},{},{},10);ok('it can reach 10 in Hg',M.vacuum(deep.r.p)>=10&&deep.t<40,deep.t);const rest=M.system({...deep.s});M.settle(rest,5);ok('and comes back less from there',M.psig(M.systemP(rest))<M.psig(M.systemP(good.s)))}
{const s=M.system(),c=M.cylinder({lb:12}),how={from:'vapor',out:false};let t=0,r;while(t<3){r=M.recover(s,c,how,.02);t+=.02;if(r.trip)break}ok('a closed outlet trips the machine at 550 psig inside a minute',r.trip&&t<1&&M.psig(r.head)>=549,t.toFixed(2))}
{const s=M.system({vol:4,lb:80,oil:2}),c=M.cylinder({wc:125,tare:60,lb:0}),a=M.recover(s,c,{from:'pushpull',cores:false},2),s2=M.system({vol:4,lb:80,oil:2}),b=M.recover(s2,M.cylinder({wc:125,tare:60,lb:0}),{from:'liquid',cores:false},2);ok('push-pull moves liquid more than twice as fast',a.lb>b.lb*2,[a.lb,b.lb]+'');let r;for(let i=0;i<400&&(!r||r.liquid);i++)r=M.recover(s,c,{from:'pushpull',cores:false},.1);ok('but it stops at the vapor, which still has to be pulled',!r.liquid&&s.lb>10,s.lb.toFixed(1))}
{const s=M.system(),c=M.cylinder({lb:44.5,T:104,amb:104});let r;for(let i=0;i<200;i++){r=M.recover(s,c,{from:'liquid',cores:false},.25);if(r.vented||r.trip)break}ok('an overfilled cylinder ends in a trip or an open relief valve',r.trip||r.relief)}

/* ---------- hoses ---------- */
near('smooth flow in a tube matches 135 d⁴p/l',M.tube(2,100,75006),135*16/100*100,3);ok('conductance falls with pressure',M.tube(.635,180,500)<M.tube(.635,180,5000)/5);
{const at=o=>M.through(M.path(o),500);ok('1/2 beats 3/8 beats 1/4',at({bore:'1/2'})>at({bore:'3/8'})*1.5&&at({bore:'3/8'})>at({bore:'1/4'})*2.5);ok('a core left in chokes a big hose',at({bore:'1/2',cores:1})<at({bore:'1/2'})*.5);ok('going through the manifold costs flow',at({bore:'1/4',via:'manifold',hoses:2})<at({bore:'1/4'}))}

/* ---------- evacuation ---------- */
function vac(sys,how,stop){const s=M.system({lb:0,inOil:0,dry:760000,gassy:300000,...sys}),pump={wet:0,ballast:false,...how.pump};let t=0,hit=null,r,at5;while(t<stop){r=M.evacuate(s,{path:M.path(how),pump},.5);t+=.5;if(t===5)at5=r;if(hit===null&&r.system<=500)hit=t}return{s,pump,r,hit,at5,held:M.judge(M.stand(s,10))}}
const big=vac({},{bore:'1/2'},20),mid=vac({},{bore:'3/8'},30),small=vac({},{bore:'1/4',via:'manifold',hoses:2,feet:5,cores:1},90);
ok('good setup reaches 500 microns in 6 to 20 minutes',big.hit>=6&&big.hit<=20,big.hit);ok('small hoses, manifold and cores take at least three times as long',small.hit>=big.hit*3,small.hit+' against '+big.hit);ok('3/8 sits between',mid.hit>big.hit&&mid.hit<small.hit);
ok('dry and tight holds under 1,000 microns',big.held.kind==='tight'&&big.held.end<600,JSON.stringify(big.held));
{const e=vac({},{bore:'1/2'},big.hit);ok('stopping the moment it says 500 fails the standing test',e.held.kind==='moisture'&&e.held.end>1000,JSON.stringify(e.held))}
{const g=vac({},{bore:'1/4',via:'manifold',hoses:2,feet:5,cores:1},15);ok('a gauge at the pump reads far lower than the system',g.r.pump<g.r.system/5,[g.r.pump|0,g.r.system|0]+'')}
{const w=vac({free:15,held:2},{bore:'1/2'},5);ok('loose water holds the gauge near 20,000 microns at 80 °F',w.r.system>17000&&w.r.system<27000,w.r.system|0)}
{const w=vac({free:15,held:2},{bore:'1/2'},30),b=vac({free:15,held:2},{bore:'1/2',pump:{ballast:true}},30);ok('water turns pump oil milky',w.pump.wet>.8,w.pump.wet);ok('gas ballast keeps the oil cleaner',b.pump.wet<w.pump.wet*.6,b.pump.wet);ok('milky oil will not get to 500',w.hit===null&&w.r.system>1500)
 const fresh=w.s;const p2={wet:0,ballast:false};let r;for(let i=0;i<60;i++)r=M.evacuate(fresh,{path:M.path(),pump:p2},.5);ok('fresh oil gets it there',r.system<500,r.system|0)}
{const o=vac({},{bore:'1/2',pump:{wet:.7}},30);ok('wet oil alone stalls the pull, and the test says look at the pump',o.hit===null&&o.held.kind==='pump',JSON.stringify(o.held))}
{const l=vac({leak:120},{bore:'1/2'},25);ok('a pump can hide a leak',l.hit!==null&&l.r.system<500);ok('the standing test shows it: it never levels off',l.held.kind==='leak'&&l.held.last>100,JSON.stringify(l.held));const l2=vac({leak:45},{bore:'1/2'},25);ok('a small leak too, even while the number is low',l2.held.kind==='leak'&&l2.held.end<1000,JSON.stringify(l2.held))}
{const s=M.system({lb:0,inOil:0,vapor:200,dry:100});M.evacuate(s,{on:false,open:true,pump:{}},1);ok('pump off with the way open: air rushes back',s.dry>100000,s.dry|0)}
ok('cold metal dries more slowly',(()=>{const f=T=>{const s=M.system({lb:0,inOil:0,dry:760000,T,amb:T});for(let i=0;i<30;i++)M.evacuate(s,{pump:{wet:0}},.5);return s.held};return f(45)>f(90)*2})());

/* ---------- pressure test and charge ---------- */
near('250 psig of nitrogen loses about 5 psi for 10 °F',M.testPressure(250,80,70),245.1,.3);ok('a leak shows on the gauge too',M.testHold(250,60,4000)<200);
{const s=M.system({lb:0,inOil:0,dry:200});let t=0;while(s.lb<6.875&&t<20){M.charge(s,{},.05);t+=.05}ok('the charge goes in within a few minutes',t>1.5&&t<8,t.toFixed(1));}
ok('ounces read right',JSON.stringify(M.lboz(6.875))==='{"lb":6,"oz":14}'&&JSON.stringify(M.lboz(7))==='{"lb":7,"oz":0}'&&M.lboz(.997).lb===1);

console.log(`${n-bad} of ${n} bench model checks pass`);process.exit(bad?1:0);
