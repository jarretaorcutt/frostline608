/* The A2L machines have to be built right and say what the written lessons say. Run: node tests/rig_a2l.js */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),root=path.join(__dirname,'..')+'/',read=f=>fs.readFileSync(root+f,'utf8');
const paper=new Proxy({},{get:(o,k)=>/^create.*Gradient$/.test(String(k))?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const page={createElement:()=>({getContext:t=>t==='2d'?paper:null,width:1,height:1,style:{},classList:{add(){}}}),createElementNS:()=>({getContext:()=>null}),fonts:null,addEventListener(){},querySelector:()=>null,readyState:'complete'};
const ctx={console,performance,setTimeout,clearTimeout,addEventListener(){},navigator:{userAgent:''},matchMedia:()=>({matches:false,addEventListener(){}}),location:{search:''},URLSearchParams,document:page,devicePixelRatio:1};ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
const load=f=>vm.runInContext(read(f),ctx,{filename:f}),lessons={};
for(const f of ['vendor/three.js','rig/skin.js','rig/form.js','rig/flow.js','rig/parts.js','rig/pace.js','rig/stage.js','rig/cycle.js',...['outdoor','indoor','tools','service','a2l','leakroom','a2l-bench'].map(n=>`rig/gear/${n}.js`)])load(f);
const Rig=ctx.Rig,G=Rig.Gear,T=vm.runInContext('THREE',ctx);global.document={querySelector(){},querySelectorAll:()=>[]};const {M}=require('../course/course.js');
let n=0;const ok=(v,m)=>{n++;assert(v,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${a} should be within ${d} of ${b}`);

/* ---------- threads ---------- */
/** Which way a thread climbs, worked out from the shape itself. Around the y axis a right-hand thread turns from z toward x as it rises. */
const hand=left=>{let coil;const k={at:()=>k,cyl(){},lathe(){},box(){},add:g=>coil=new T.Mesh(g)};G.bits.flare(k,left);coil.updateMatrix();const p=coil.geometry.attributes.position,seg=9,mid=[];for(let i=0;i+seg<=p.count;i+=seg){const c=new T.Vector3();for(let j=0;j<seg;j++)c.add(new T.Vector3().fromBufferAttribute(p,i+j));mid.push(c.multiplyScalar(1/seg).applyMatrix4(coil.matrix))}
 let turn=0,rise=0;for(let i=1;i<mid.length;i++){let d=Math.atan2(mid[i].x,mid[i].z)-Math.atan2(mid[i-1].x,mid[i-1].z);d-=Math.round(d/(2*Math.PI))*2*Math.PI;turn+=d;rise+=mid[i].y-mid[i-1].y}ok(Math.abs(turn)>30,'the thread goes around several times');return turn*rise>0?'right':'left'};
ok(hand(true)==='left','an A2L cylinder port has a left-hand thread');ok(hand(false)==='right','an R-410A cylinder port has a right-hand thread');
// Seen from behind the nut, a positive turn is to the left. Either way the nut has to move onto the port.
for(const left of [true,false]){const g=G.hoseNut({left}),nut=g.userData.refs.nut;g.userData.set(0);const z=nut.position.z;g.userData.set(1);ok(nut.position.z<z,'the nut moves onto the port');ok(left?nut.rotation.z>0:nut.rotation.z<0,(left?'left':'right')+'-hand nut turns the right way to tighten')}

/* ---------- cylinders ---------- */
const box=o=>{o.updateMatrixWorld(true);return new T.Box3().setFromObject(o)},partsOf=o=>{const s=new Set;o.traverse(q=>q.userData.part&&s.add(q.userData.part));return s};
const A=G.gasCylinder({a2l:true}),B=G.gasCylinder({a2l:false});ok(partsOf(A).has('a2lBand')&&partsOf(A).has('a2lRelief')&&!partsOf(A).has('a2lDisc'),'the A2L cylinder has a red band and a spring relief valve');ok(!partsOf(B).has('a1Band')&&partsOf(B).has('a1Disc'),'the R-410A cylinder has no band, and a disc');
for(let t=0;t<=180;t+=15){A.userData.set({tilt:t});near(box(A).min.y,0,.06,`leaned ${t} degrees, the cylinder still rests on the floor`)}

/* ---------- the room, the gauge and the flames say what the lessons say ---------- */
const r=Rig.leakShare({lb:8,sqft:180}),mixed=Rig.leakShare({lb:8,sqft:180,mix:1});near(r.floor,160,1,'8 pounds lying on 180 square feet');near(r.head,0,0,'nothing at your head');near(mixed.floor,33,1,'the same gas stirred up');near(mixed.head,mixed.floor,.01,'stirred up it is the same high and low');
near(Rig.leakShare({lb:14,sqft:180}).need,210,1,'14 pounds needs 210 square feet');near(Rig.leakShare({lb:14,sqft:180}).even,58,1,'14 pounds in 180 square feet');ok(Rig.leakShare({lb:14,sqft:210}).fits&&!Rig.leakShare({lb:14,sqft:195}).fits,'14 pounds fits 210 and not 195');
for(const lb of [5,8,11,14,20])for(const sq of [90,180,300])near(Rig.leakShare({lb,sqft:sq}).need,M.room('R-454B',lb,sq).least,.6,`room size for ${lb} lb agrees with the calculator on the page`);
for(const f in Rig.vapor)for(let p=92;p<=170;p+=3)near(Rig.boils(f,p),M.boil(f,p),1e-9,`${f} at ${p} psig agrees with the gauge calculator`);
near(Rig.boils('R-454B',118),45,.5,'R-454B at 118 psig');near(Rig.boils('R-410A',118),40,.5,'R-410A at 118 psig');near(Rig.boils('R-454B',108),40,.4,'R-454B at 108 psig');near(Rig.boils('R-32',121),40,.4,'R-32 at 121 psig');
const page7=read('src/course/part7.html').replace(/<[^>]+>/g,' ').replace(/\s+/g,' '),{GWP,SPEED}=Rig.a2lFacts;for(const [k,v] of Object.entries(GWP))ok(new RegExp(k.replace('-','.')+'\\s+A.{0,60}?\\b'+v.toLocaleString('en-US')+'\\b').test(page7),`the ${k} tower matches the table`);
ok(page7.includes(`14.4% ${SPEED[32]} `)&&page7.includes(`11.5% ${SPEED[454].toFixed(1)} `),'flame speeds match the table');ok(SPEED.propane>=15&&SPEED.propane<=18&&SPEED[410]===0,'propane is inside its range and R-410A does not burn');

/* ---------- every part a lesson asks for is really there and has a name ---------- */
Rig.place=()=>{};Rig.lesson=L=>lessons[L.slug]=L;for(const s of ['a2l','a2l-safety'])load(`course/play/${s}.js`);
for(const L of Object.values(lessons)){
 const world=new T.Group(),rig={add:o=>world.add(o),tick(){},shade(){},glass:()=>Promise.resolve(),show:()=>{},go:()=>Promise.resolve(),view:()=>({dist:10}),cam:{position:new T.Vector3()},level:0,calm:true},c={rig,data:{},refresh(){},set:v=>c.sys?.set(v,0)};L.build(c);const here=partsOf(world);
 let asks=0,last='';ok(L.stops.length>=10&&L.stops.length<=14,L.slug+' has 10 to 14 steps');
 L.stops.forEach((s,i)=>{const at=`${L.slug} step ${i+1}, ${s.title}`;s.start?.(c);const now=partsOf(world);const p=s.pick||s.order,names=p?[...[].concat(p.want),...(p.list||[]),...Object.keys(p.hints||{})]:[];for(const q of names){ok(now.has(q),`${at}: there is no part called ${q}`);ok(Rig.PARTS[q],`${at}: ${q} has no name to show`)}
  for(const q in s.scene?.tags||{})ok(here.has(q),`${at}: a tag points at ${q}, which is not there`);if(s.view?.part)ok(here.has(s.view.part),`${at}: the camera looks for ${s.view.part}`);if(s.turn?.part)ok(here.has(s.turn.part),`${at}: ${s.turn.part} is there to turn`);
  for(const k of [].concat(s.scene?.read||[]))ok(L.reads[k],`${at}: the reading ${k} is not one of the player's own`);if(s.ask){asks++;ok(last!=='ask',`${at}: two multiple-choice steps in a row`);s.ask.a.forEach((_,j)=>ok(j===s.ask.c||s.ask.why[j],`${at}: wrong choice ${j+1} has no reason`))}last=s.ask?'ask':'';
  ok(s.play&&s.why,`${at}: something plays out and there is a reason`);const words=t=>t.replace(/<[^>]+>/g,' ').trim().split(/\s+/).length;ok(words(s.say)<=50,`${at}: ${words(s.say)} words to read first`);ok(words(s.why)<=56,`${at}: ${words(s.why)} words in the reason`);ok(!/\u2014/.test(s.say+s.why),`${at}: no long dashes`)});
 ok(asks*3<=L.stops.length,L.slug+' is mostly hands on')}
console.log(`A2L machines and lessons: ${n} checks, all sound.`);
