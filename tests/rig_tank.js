/* Checks the hot water model in rig/tank.js against numbers a tech can work out by hand. Run: node tests/rig_tank.js */
const assert=require('assert'),K=require('../rig/tank.js'),near=(a,b,by,what)=>assert(Math.abs(a-b)<=by,`${what}: ${a.toFixed(3)} should be near ${b}`);
// Water grows. 40 gallons from 50 to 120 °F is a little under half a gallon.
near(K.grow(40,50,120),.45,.02,'growth to 120');near(K.grow(40,50,140),.67,.02,'growth to 140');near(K.grow(100,60,180),2.95,.05,'growth in a boiler loop, percent');
// Burn times are the published ones at the published temperatures.
for(const [t,s] of [[120,300],[130,30],[140,6],[150,2]])near(K.burn(t),s,.01,`burn at ${t}`);assert(K.burn(115)===Infinity&&K.burn(135)<30&&K.burn(135)>6);
assert.equal(K.germs(100),'grows fast');assert.equal(K.germs(125),'can survive');assert.equal(K.germs(140),'dies off');
// Recovery: 36.4 gallons an hour through a 90 °F rise.
{const s=K.make({start:50,set:140,cold:50,diff:1});K.step(s,3600*38/36.4);near(s.mean,140,4,'one tank heated at the rated recovery')}
// Used water leaves the top hot until the cold reaches it.
{const early=K.drawn(15),late=K.drawn(38);assert(early[K.N-1]>119&&early[0]<56,'still hot on top, cold below');assert(late[K.N-1]<95,'and then it runs out');near(K.mean(K.drawn(19)),87.5,1.5,'half used is half way')}
// The live tank does the same: a 3 gallon a minute shower holds, then fades, and the burner comes on by itself.
{const s=K.make({cold:55});assert(!s.firing);s.tap=3;K.step(s,240);assert(s.out>117,'hot at first '+s.out);assert(s.firing,'the thermostat felt the cold');K.step(s,900);assert(s.out<100,'one burner cannot keep up with a long shower '+s.out);
 s.tap=0;K.step(s,3600);assert(!s.firing&&s.out>=117&&s.out<135,'back to its setting '+s.out)}
// A broken dip tube gives lukewarm water right away.
{const good=K.make({cold:55,tap:3}),bad=K.make({cold:55,tap:3,dip:false});K.step(good,150);K.step(bad,150);assert(good.out-bad.out>12,`${good.out} against ${bad.out}`)}
// Heating with nowhere to grow climbs to the relief setting in a few degrees. A 2 gallon tank holds it down.
{const no=K.make({start:60,tank:0,set:120,diff:1}),yes=K.make({start:60,tank:2,set:120,diff:1});let first=0;while(!no.relief&&no.time<4000){K.step(no,20);first=no.mean}assert(no.relief&&first<90,'relief opened by '+first);K.step(yes,4000);assert(!yes.relief&&yes.psi>70&&yes.psi<95,'with the tank '+yes.psi)}
near(K.cushion(2,60,0),60,1e-9,'an empty tank sits at its own charge');assert(K.cushion(2,60,.45)>75&&K.cushion(2,60,.45)<90);
// A burner that will not stop. Where water can go back to the street, heat opens the valve at 210 °F. In a closed house, pressure gets there first.
{const go=o=>{const s=K.make({stuck:true,...o});for(let i=0;i<400&&!s.relief;i++)K.step(s,60);return s},open=go({closed:false}),shut=go({closed:true});
 assert(open.relief&&open.out>=209.9&&open.out<213&&open.psi<150,'by heat at '+open.out);assert(shut.relief&&shut.out<210&&shut.psi>=149.9,'by pressure at '+shut.out);
 const c=K.make({start:60,tank:0,capped:true,diff:1});K.step(c,2400);assert(!c.relief&&c.psi>150,'capped '+c.psi)}
// The heat pump: rated 3.88, better in a warm room, and the books always balance.
{const r=K.heatPump();near(r.cop,3.88,.01,'rated');near(r.heat,4200,1,'rated heat');for(const room of [45,60,75,90]){const h=K.heatPump({room});near(h.power+h.air,h.heat,.01,'heat in is heat out')}assert(K.heatPump({room:90}).cop>K.heatPump({room:50}).cop);assert(K.heatPump({room:68,water:140}).cop<r.cop)}
console.log('Hot water model holds.');
