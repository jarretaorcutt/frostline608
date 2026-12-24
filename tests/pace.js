/* The quality rules must do the right thing on every kind of computer. Run: node tests/pace.js   (-v shows each step it takes)
   A made-up computer: a screen with its own rhythm, a processor, and a chip that draws one picture after the other. How long the chip needs depends on the rung. */
'use strict';
const assert=require('assert');global.window=global;require('../rig/pace.js');const {pace}=global.Rig,show=process.argv.includes('-v');let n=0;const ok=(v,m)=>{n++;assert(v,m)};
const IRIS='ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)',FULL={dots:1,area:1920*1080,chip:IRIS};
/** What a rung costs a chip that needs one unit for the best one. */
const cost=([l,s])=>[.08,.35,.55,.82,1][l+1]*(.35+.65*s*s);
/** o: hz, chip (ms for the best rung, or f(seconds,rung)), page (ms the processor needs, or f(seconds,rung)), fences: 'dead' never say late. secs, ladder, hold, level, nap: [at, ms], calm: seconds before the first frame. */
function run(name,o){
 const P=o.pace||pace(o.ladder||pace.ladder(FULL),{hold:o.hold,level:o.level}),beat=1000/(o.hz||60),log=[],trail=[];let t=o.t0||0,end=[],last=0,tock=0,free=0,busy=0,spent=0;const fences=[],T0=t,val=(v,s)=>typeof v==='function'?v(s,P.at):v??0;let at=P.at,due=false,napped=false;
 trail.push([0,at]);
 while(t-T0<o.secs*1000){const s=(t-T0)/1000;
  if(o.nap&&!napped&&s>o.nap[0]){napped=true;t+=o.nap[1]}
  while(fences.length&&fences[0]<=t)fences.shift();const late=!o.dead&&fences.length>0;if(tock)P.screen(t-tock,late);tock=t;if(late)busy=1;
  if(fences.length<2){if(due){due=false;at=P.at;trail.push([s,at])}
   const ms=last?t-last:0,page=val(o.page,s)||3,c=val(o.chip,s)*(typeof o.chip==='function'?1:cost(at));last=t;free=Math.max(free,t+page)+c;fences.push(o.dead?t:free);
   // Where the clock of the chip cannot be read, the browser itself waits until the picture is done.
   const own=o.dead?page+c:page;if(P.frame(ms,t,{late:!!busy,page:spent,built:o.built?.(s),aim:o.aim}))due=true;busy=0;spent=own;if(ms)log.push([s,ms]);t+=own}
  t=Math.ceil((t+.01)/beat)*beat}
 const fps=(a,b)=>{const l=log.filter(q=>q[0]>=a&&q[0]<b);return l.length/l.reduce((x,q)=>x+q[1],0)*1000};
 if(show)console.log(name.padEnd(34),trail.map(([s,r])=>`${s.toFixed(1)}s ${r[0]}@${r[1].toFixed(2)}`).join('  '),'| last ten seconds',fps(o.secs-10,o.secs).toFixed(0),'a second');
 return{P,at,trail,fps,moves:(a,b=1e9)=>trail.filter(q=>q[0]>a&&q[0]<=b).length,when:f=>trail.find(q=>q[0]>0&&f(q[1]))?.[0]??Infinity,level:s=>trail.filter(q=>q[0]<=s).at(-1)[1][0],worst:(a,b=1e9)=>Math.min(...trail.filter((q,i)=>q[0]<=b&&(trail[i+1]?.[0]??1e9)>=a).map(q=>q[1][0]))}}
const best=r=>r.at[0]===3&&r.at[1]===1;let r;

r=run('calm 60 Hz',{chip:9,secs:120});ok(best(r)&&r.trail.length===1,'a calm 60 Hz screen stays on the best rung');
r=run('calm 60 Hz with hiccups',{chip:9,page:s=>s%3<.02?90:4,secs:120});ok(best(r)&&r.trail.length===1,'a hiccup every three seconds changes nothing');
for(const c of [20,24,30,45,70]){r=run(c+' ms chip',{chip:c,secs:400});ok(r.fps(8,60)>=48,`a ${c} ms chip finds a rung that runs: ${r.fps(8,60).toFixed(0)}`);ok(r.moves(0,8)<=6,`${c} ms: down in a few steps`);ok(r.moves(8,60)<=4&&r.moves(60,400)<=14,`${c} ms: no hopping, ${r.moves(8,60)} and then ${r.moves(60,400)}`);
 // It must not give away more than needed: the rung two above the one it holds would be too slow.
 const i=r.P.rung,l=pace.ladder(FULL).rungs;ok(i<2||c*cost(l[i-2])>14.5,`${c} ms: not lower than needed, ${l[i]}`)}
r=run('300 ms chip',{chip:300,secs:60});ok(r.when(q=>q[0]<=0)<5&&r.fps(20,60)>20,'a very slow chip is down in five seconds');
// A bad start: the chip builds shaders and sends pictures for eight seconds. Afterwards it is fast.
r=run('bad start',{chip:(s,q)=>(s<8?75:12)*cost(q),secs:60});ok(r.trail.some(q=>q[0]>0),'the bad start was seen');const back=r.trail.filter(q=>q[0]>8).find((q,i,l)=>l.slice(i).every(x=>x[1][0]===3))?.[0];ok(back<18&&best(run('bad start, later',{chip:(s,q)=>(s<8?75:12)*cost(q),secs:40})),`the good picture is back within ten seconds: ${back}`);
r=run('shaders built for five seconds',{chip:9,page:s=>s<5?80:4,built:s=>s<5,secs:40});ok(r.trail.length===1,'frames in which shaders are built do not count');
// A load that goes up and down for ever: heat, another program, a near view and a wide one in turn. The picture must not go with it.
for(const [base,amp,T] of [[24,.1,40],[30,.15,36],[36,.2,60]]){r=run(`${base} ms, up and down`,{chip:(s,q)=>base*(1+amp*Math.sin(s/T*6.283))*cost(q),secs:1500});ok(r.moves(900,1500)<=8,`a load that swings: ${r.moves(900,1500)} changes in ten minutes`);ok(r.fps(900,1500)>48,'and it still runs')}
r=run('light and heavy steps in turn',{chip:(s,q)=>(s%40<20?15:22)*cost(q),secs:1500});ok(r.moves(900,1500)<=6,'steps that are light and heavy in turn');
// But one slow spell is forgiven.
r=run('one slow spell',{chip:(s,q)=>(s>60&&s<75?26:9)*cost(q),secs:120});ok(best(r)&&r.moves(60,75)>0,'one slow spell is forgiven');
// Screens with four times the dots. The laptop needs 19.9 ms for level 3 at 1920x1080. It must keep the look there and give up dots, not the other way round.
for(const [w,h,d] of [[3840,2160,1],[3072,1728,1.25],[2560,1440,1.5],[2194,1234,1.75],[1920,1080,2],[2560,1440,1]])for(const fixed of [.15,.35,.5]){const dots=q=>w*h*d*d*q[1]**2/(1920*1080);
 r=run(`${w}x${h} at ${d}`,{ladder:pace.ladder({dots:d,area:w*h,chip:IRIS}),chip:(s,q)=>19.9*cost([q[0],1])*(fixed+(1-fixed)*dots(q)),secs:200});ok(r.at[0]===3&&r.fps(60,200)>48,`${w}x${h} at ${d*100} %: level ${r.at}, ${r.fps(60,200).toFixed(0)} a second`);ok(w*d*r.at[1]>=1690,'and no fewer dots than a full HD window has')}
// A busy processor.
r=run('busy processor',{chip:6,page:48,secs:300});ok(best(r)&&r.worst(10,60)===3,'a busy processor does not cost picture quality');ok(r.trail.filter(q=>q[1][0]<3).length<=3,'it looks once in a while whether a plainer picture would help');ok(r.trail.every((q,i)=>q[1][0]===3||r.trail[i+1][0]-q[0]<2.5),'and is back at once');
r=run('processor drowned in parts',{chip:6,page:(s,q)=>q[0]>1?50:22,secs:120});ok(r.at[0]===1,'where fewer parts really help the processor, they go');
// Screens.
r=run('120 Hz',{hz:120,chip:11,secs:120});ok(best(r)&&r.trail.length===1,'120 Hz asks no more than sixty a second');r=run('144 Hz, 45 ms chip',{hz:144,chip:45,secs:100});ok(r.fps(10,60)>48&&r.moves(10,60)<=4,'144 Hz with a slow chip');
r=run('30 Hz',{hz:30,chip:12,secs:300});ok(best(r),'a 30 Hz screen gets the best picture');ok(r.trail.length===3&&r.trail[2][0]-r.trail[1][0]<1.2,'after one look of a second at a plainer one');
r=run('50 Hz',{hz:50,chip:12,secs:120});ok(best(r)&&r.trail.length===1,'50 Hz');r=run('75 Hz',{hz:75,chip:15,secs:120});ok(r.at[0]===3&&r.fps(10,120)>50,'75 Hz');
r=run('30 Hz, 60 ms chip',{hz:30,chip:60,secs:120});ok(r.fps(20,60)>28&&r.at[0]>=2,'a slow chip on a 30 Hz screen may use the whole 33 ms');
// A browser that only shows every second beat because the chip is slow, and a chip whose clock is no help.
r=run('no clock, 28 ms',{chip:28,dead:true,secs:200});ok(r.fps(10,60)>48,'a slow chip that never says so is found out: '+r.fps(10,60).toFixed(0));ok(r.moves(12,60)<=4,'and it does not hop');
r=run('no clock, software',{chip:(s,q)=>900*cost(q),dead:true,secs:120});ok(r.at[0]===-1&&r.when(q=>q[0]<1)<12,'a software renderer without a name goes to flat paint');
r=run('no clock, crawling',{chip:(s,q)=>4000*cost(q),dead:true,secs:300});ok(r.at[0]===-1,'even at four seconds a frame');
// Software with a name.
let L=pace.ladder({dots:1,area:9e5,chip:'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'});r=run('SwiftShader',{ladder:L,chip:20,secs:200});ok(r.trail.every(q=>q[1][0]===-1)&&r.trail[0][1][0]===-1,'a software renderer starts plain and never climbs');
L=pace.ladder({dots:3,area:3e5,plain:true});ok(L.rungs[L.top][0]===-1,'a chip without half floats stays on flat paint');
// Asleep.
r=run('slept ten minutes',{chip:9,nap:[20,6e5],secs:700});ok(r.trail.length===1,'a tab that slept has lost nothing');r=run('slept, 24 ms chip',{chip:24,nap:[30,6e5],secs:680});ok(r.moves(10,640)<=6,'nor has a slow one');
// ?rigq
for(const level of [3,2,0,-1]){r=run('?rigq='+level,{hold:true,level,chip:200,secs:60});ok(r.trail.length===1&&r.at[0]===level,'?rigq holds '+level)}
// Rests: a frame after a rest has no time and says nothing.
{const P=pace(pace.ladder(FULL));let t=1000;for(let i=0;i<4000;i++){const rest=i%12===0;t+=rest?900:16.7;assert(!P.frame(rest?0:16.7,t,{}))}ok(P.rung===0,'short bursts')}
// Ladders and windows.
for(const dots of [1,1.25,1.5,2,3])for(const chip of [IRIS,'NVIDIA GeForce RTX 3050','Adreno (TM) 610','']){const {rungs,top,strong}=pace.ladder({dots,area:3e5,chip}),d=Math.min(dots,2);ok(top===0&&rungs.every((q,i)=>!i||q[0]<rungs[i-1][0]||q[0]===rungs[i-1][0]&&q[1]<rungs[i-1][1]),`the ladder only goes down: ${dots} ${chip}`);ok(rungs.every(q=>q[0]<1||q[1]*d>=.59),'never a blurred picture while there is something else to give');ok(strong===/NVIDIA/.test(chip),'strong')}
{const P=pace(pace.ladder(FULL));P.go(1);ok(P.at[0]===1,'somebody asks for a level');P.fit(pace.ladder({...FULL,area:1366*768}));ok(P.at[0]===1,'a new window keeps the level');P.fit(pace.ladder({...FULL,dots:2}));ok(P.at[0]===1&&P.at[1]<=.61,'and finds the nearest rung')}
{const P=pace(pace.ladder({dots:1,area:3e6,chip:'NVIDIA'}));P.fit(pace.ladder({dots:1,area:1e6,chip:'NVIDIA'}));ok(P.at[1]===1.5,'the best rung stays the best rung')}
// The town asks for thirty a second while nobody touches it.
r=run('thirty a second are enough',{hz:30,chip:20,aim:34,secs:60});ok(best(r)&&r.trail.length===1,'aim');
// The end of the ladder.
r=run('nothing helps',{chip:(s,q)=>220,secs:60});ok(r.P.stuck,'a page can hear that even the last rung is too slow');ok(!run('fine',{chip:9,secs:10}).P.stuck,'and that it is not');
const k=pace.look([3,.8],false);ok(k.samples===2&&k.level===2&&k.crisp>.2&&k.shadow===2048&&pace.look([-1,1],false).level===0&&pace.look([3,1],true).samples===4,'what a level means');
// Every page that opens a stage has the rules, and has them first.
{const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');let pages=0;for(const d of ['.','course','tests'])for(const f of fs.readdirSync(path.join(root,d)).filter(f=>f.endsWith('.html'))){const h=fs.readFileSync(path.join(root,d,f),'utf8'),at=k=>h.search(new RegExp(k.replace(/[.]/g,'\\.')));
 for(const k of ['rig/stage.js','system/inside/core.js'])if(at(k)>=0){pages++;ok(at('rig/pace.js')>=0&&at('rig/pace.js')<at(k),`${d}/${f} loads rig/pace.js before ${k}`)}}
 ok(!/function tune|ms<13/.test(fs.readFileSync(path.join(root,'rig/stage.js'),'utf8')+fs.readFileSync(path.join(root,'system/inside/core.js'),'utf8')),'no second set of rules');ok(pages>5,'pages: '+pages)}
console.log(`Quality rules: ${n} checks passed.`);
