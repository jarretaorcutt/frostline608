// The furnace control board: right order, right timing, and a lockout for each thing that can fail. Run: node tests/rig_ignition.js
const {T,FAULTS,ORDER,rise,start}=require('../rig/ignition.js');let n=0;const ok=(c,m)=>{n++;if(!c){console.error('FAIL',m);process.exitCode=1}},near=(a,b,e,m)=>ok(Math.abs(a-b)<=e,`${m}: ${a.toFixed(2)} should be within ${e} of ${b}`);
// A good start: write down when each thing first happens
const f=start();f.call(true);const at={};let gasWithoutDraft=0,gasNoFlame=0,dark=0;const mark=(k,c)=>{if(c&&at[k]===undefined)at[k]=f.now.time};
for(let i=0;i<1500;i++){f.step(.1);const s=f.now;mark('inducer',s.inducer>.1);mark('closed',s.closed);mark('glow',s.glow>.1);mark('gas',s.gas);mark('flame',s.flame>.5);mark('blower',s.blower>.1);if(s.gas&&!s.closed)gasWithoutDraft+=.1;if(s.gas&&s.flame<.5)dark+=.1}
const seq=['inducer','closed','glow','gas','flame','blower'];for(let i=1;i<seq.length;i++)ok(at[seq[i-1]]<at[seq[i]],`${seq[i-1]} comes before ${seq[i]}`);
near(at.gas-at.closed,T.purge+T.warm,.5,'32 seconds from proof of draft to gas');near(at.blower-at.gas,T.overlap+T.prove+T.blowerOn,1.2,'37 seconds from gas to blower');ok(at.flame-at.gas<2,'flame within 2 seconds of gas');ok(gasWithoutDraft===0,'gas never opens without draft');ok(f.now.step==='run'&&f.now.reached===7&&!f.now.locked,'it runs');ok(f.now.signal>=4&&f.now.signal<=6,'a good flame signal');
// Stopping: gas first, then the inducer, then the blower
f.call(false);f.step(.1);ok(!f.now.gas,'gas shuts at once');ok(f.now.inducer>.5&&f.now.blower>.5,'fans keep going');f.step(25);ok(f.now.inducer<.1,'inducer coasts to a stop after the 15 second post purge');ok(f.now.blower>.5,'blower still clearing heat');f.step(90);ok(f.now.step==='idle'&&f.now.blower<.05,'all quiet');
// Every fault
const want={inducer:[2,'spin',0],hose:[2,'spin',0],vent:[2,'spin',0],stuck:[1,'check',0],igniter:[5,'locked',4],gas:[5,'locked',4],sensor:[5,'locked',4]};
for(const k in want){const g=start({fault:k}),[r,step,tries]=want[k];g.call(true);let open=0,ran=0,unlit=0;for(let i=0;i<4000;i++){g.step(.1);if(g.now.gas)open+=.1;if(g.now.gas&&g.now.flame<.1)unlit+=.1;if(g.now.blower>.1&&k!=='sensor')ran++}
 ok(g.now.reached===r,`${k}: last step that worked is ${r}, got ${g.now.reached}`);ok(g.now.step===step,`${k}: ends in ${step}, got ${g.now.step}`);if(tries){ok(g.now.try===tries&&g.now.locked,`${k}: locks out after ${tries} tries`);near(open,tries*(T.overlap+T.prove),1.2,`${k}: gas open only ${T.overlap+T.prove} seconds each try`)}else ok(open===0,`${k}: no gas at all`);ok(ran===0,`${k}: blower never runs`);ok(!g.now.gas,`${k}: gas is shut`);
 ok(FAULTS[k].part&&FAULTS[k].what,`${k} is explained`);g.fix().reset();g.step(150);ok(g.now.step==='run',`${k}: fixed and reset, it runs`)}
{const g=start({fault:'sensor'});g.call(true);g.until(s=>s.flame>.9);ok(g.now.flame>.9&&g.now.signal<.5,'dirty sensor: real flame, no signal')}
// A clogged filter: it lights, overheats, the limit opens and the gas shuts while the blower keeps going
{const g=start({fault:'filter'});g.call(true);const t=g.until(s=>s.step==='hot',900);ok(g.now.step==='hot'&&!g.now.gas,'limit trips');ok(t>60,'after it has run for a while');ok(g.now.reached===7,'everything had worked');ok(g.now.blower>.3,'blower keeps cooling it');const h=start();h.call(true);h.step(3600);ok(h.now.step==='run'&&h.now.heat<1.2,'a clean one never trips in an hour')}
// Losing flame while running
{const g=start();g.call(true);g.step(120);g.set('gas');g.step(1);ok(!g.now.gas&&g.now.step==='recycle','gas shuts within a second of losing flame');ok(g.now.blower>.5,'blower runs on')}
// Lockout clears after three hours
{const g=start({fault:'igniter'});g.call(true);g.step(400);ok(g.now.locked,'locked');g.fix();g.step(3*3600+200);ok(g.now.step==='run','tries again after 3 hours')}
near(rise(80000,.95,1400),50.26,.05,'the written lesson: 50 °F rise');near(rise(80000,.95,900),78.2,.1,'too little air, too hot');ok(ORDER.length===7,'seven steps');
if(!process.exitCode)console.log(`Furnace control: ${n} checks, all sound. Draft ${at.closed.toFixed(1)} s, gas ${at.gas.toFixed(1)} s, flame ${at.flame.toFixed(1)} s, blower ${at.blower.toFixed(1)} s.`);
