// Checks rig/walk.js, then walks to every stop and every thing in each building under system/inside/. Run: node tests/walk.js
const fs=require('fs'),path=require('path'),K=require('../rig/walk.js');
let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m)}},near=(a,b,e,m)=>ok(Math.abs(a-b)<=e,`${m}: got ${a}, wanted ${b}`);
/** Walk a body along a trip in small steps, as the page would. Gives the seconds it took, or null when it got stuck. */
function travel(P,b,legs,fast=12){const w={legs,i:0,k:0,fast};for(let t=0;t<400;t+=.033){const r=K.follow(P,b,w,.033);K.gates(P,b,.033);if(r==='done')return t;if(r==='stuck')return null}return null}
const run=(P,b,want,sec)=>{for(let t=0;t<sec;t+=.02){K.step(P,b,want,.02);K.gates(P,b,.02)}};

/* ---------- a plain test place: two rooms, a ramp, a mantrap and a lift ---------- */
const spec=()=>({
 rooms:[{id:'a',name:'Room A',box:[0,20,0,20]},{id:'b',name:'Room B',box:[20,40,0,20]},{id:'cup',name:'Cupboard',box:[0,4,0,4]},{id:'up',name:'Upstairs',box:[0,20,20,50],y:14,deck:'top'}],
 floors:[{box:[0,40,0,20],y:0},{box:[0,10,20,30],y:[0,2],along:'z'},{box:[0,10,30,34],y:2},{box:[30,40,20,30],y:3},{box:[12,20,20,50],y:14,deck:'top'}],
 walls:[[0,0,40,0],[0,0,0,34],[40,0,40,30],[20,0,20,20],[10,20,40,20],[10,20,10,34]],
 solids:[{box:[8,12,8,12],y:[0,6]},{at:[30,10],r:2,y:[0,5]},{box:[2,4,14,16],y:[0,.5]},{box:[14,16,2,4],y:[7,9]}],
 doors:[{id:'d',name:'Door',at:[20,10],along:'z'}],
 lifts:[{id:'cage',name:'Cage',box:[12,18,14,20],sec:2,stops:[{name:'Ground',y:0},{name:'Top',y:14,deck:'top'}]}],
 stops:[{id:'one',name:'One',at:[3,8],look:[3,5.3,0]},{id:'two',name:'Two',at:[36,4],yaw:0},{id:'top',name:'Top',at:[14,45],y:14}],
 things:[{id:'knob',name:'Knob',verb:'Turn the knob',at:[10,4,7.9],stand:[10,5]},{id:'far',name:'Far',at:[39,4,10]}]});
{
 const P=K.place(spec()),b=K.body(P,{x:3,z:8});
 near(b.y,0,1e-6,'a body starts on the floor');
 run(P,b,{f:1},.5);ok(b.z<6&&Math.abs(b.x-3)<.01,'forward at yaw 0 goes toward -z');
 b.yaw=-Math.PI/2;K.put(P,b,{x:3,z:8,yaw:-Math.PI/2});run(P,b,{f:1},.5);ok(b.x>5&&Math.abs(b.z-8)<.01,'yaw -90 looks toward +x');
 K.put(P,b,{x:10,z:4,yaw:Math.PI});run(P,b,{f:1},2);ok(b.z<8-P.r+.02&&b.z>6.9,'a machine stops you at your own width: '+b.z);
 K.put(P,b,{x:10,z:4,yaw:.6-Math.PI});run(P,b,{f:1},3);ok(b.x>12&&b.z>9,'you slide along a corner and past it');
 K.put(P,b,{x:3,z:1.5,yaw:0});run(P,b,{f:1,fast:true},2);ok(b.z>=P.r+.24,'a wall holds at a run: '+b.z);
 K.put(P,b,{x:3,z:12,yaw:Math.PI});run(P,b,{f:1},.4);near(b.g,0,1e-6,'a 6 in. curb is no floor');ok(b.z>13,'but you step over it');
 K.put(P,b,{x:15,z:6,yaw:0});run(P,b,{f:1},.6);ok(b.z<3.4,'you walk under a duct 7 ft up');
 K.put(P,b,{x:5,z:18,yaw:Math.PI});run(P,b,{f:1},3);near(b.g,2,.05,'the ramp lifts you 2 ft');near(b.y,2,.05,'and your eyes follow');
 K.put(P,b,{x:35,z:25});ok(b.g===3,'you can be put on a ledge');b.yaw=0;run(P,b,{f:1},3);ok(b.z>20,'a wall stands at its edge');
 K.put(P,b,{x:5,z:33,yaw:Math.PI});run(P,b,{f:1},3);ok(b.z<=34,'you cannot walk off the end of the floor');
 ok(K.roomAt(P,2,2).id==='cup','the smallest room wins');ok(K.roomAt(P,5,40,14)===P.room.up,'a room upstairs is found by height');
}
{ // doors
 const P=K.place(spec()),b=K.body(P,{x:12.8,z:10,yaw:-Math.PI/2});
 ok(P.door.d.open===0,'a door starts shut');run(P,b,{f:1},3);ok(b.x>24,'it opens as you come and lets you through: '+b.x);
 K.put(P,b,{x:36,z:4});run(P,b,{},3);ok(P.door.d.open===0,'and shuts behind you');
 const s=spec();s.doors[0].lock=()=>'Locked for the test.';const Q=K.place(s),c=K.body(Q,{x:12.8,z:10,yaw:-Math.PI/2});run(Q,c,{f:1},3);ok(c.x<20,'a locked door holds');ok(Q.door.d.why==='Locked for the test.','and says why');
 ok(P.bits.length===8,'the door cut its wall, with a piece over the top: '+P.bits.length);
 const old=P.door.d;old.open=1;old.want=1;ok(K.place(spec(),P).door.d.open===1,'a changed place keeps its doors as they stood');
}
{ // a mantrap: two doors that are never open together
 const P=K.place({floors:[{box:[0,30,0,8],y:0}],walls:[[0,0,30,0],[0,8,30,8],[10,0,10,8],[18,0,18,8]],doors:[{id:'p',at:[10,4],along:'z',near:3,with:['q']},{id:'q',at:[18,4],along:'z',near:3,with:['p']}]}),b=K.body(P,{x:3,z:4});
 let both=false;const w={legs:K.trip(P,b,[27,4]),i:0,k:0,fast:7};let r='go',t=0;for(;t<60&&r!=='done'&&r!=='stuck';t+=.033){r=K.follow(P,b,w,.033);K.gates(P,b,.033);if(P.door.p.open>.05&&P.door.q.open>.05)both=true}
 ok(r==='done'&&b.x>26,'you get through a mantrap: '+r+' at '+b.x.toFixed(1));ok(!both,'and its doors are never open together')
}
{ // a lift between two decks
 const P=K.place(spec()),b=K.body(P,{x:3,z:8}),legs=K.trip(P,b,[14,45],14);
 ok(legs&&legs.some(l=>l.ride==='cage'&&l.to===1),'a trip upstairs takes the lift');ok(legs&&travel(P,b,legs)!==null,'and gets there');near(b.y,14,.05,'14 ft up');near(b.z,45,.5,'at the stop');
 ok(K.ride(P,'cage',1)!=='','a lift that is here says so');ok(K.ride(P,'cage',0)==='','and goes when asked');
 const back=K.trip(P,b,[3,8],0);ok(back&&travel(P,b,back)!==null,'you can call it back and go down');near(b.y,0,.05,'to the ground')
}
{ // a stop inside the cage at the top, looking level at something there, with the cage still at the bottom
 const at=[15,17],look=[15,14+K.place(spec()).eye,30],P=K.place(spec()),b=K.body(P,{x:3,z:8}),cage=P.lift?P.lift.cage:P.lifts[0];ok(cage.at===0,'the cage waits at the bottom');
 K.land(P,b,{at,y:14,look});ok(cage.at===1&&cage.y===14,'going there brings the cage up');near(b.y,14,1e-6,'you stand at the top');near(b.pitch,0,1e-6,'and look straight ahead, not up from the bottom');near(Math.abs(b.yaw),Math.PI,1e-6,'toward what the stop is about');
 K.land(P,b,{at:[3,8],look:[3,5.3,0]});near(b.y,0,1e-6,'a stop on the ground is on the ground');near(b.yaw,0,1e-6,'and looks where it says')
}
{ // ways round things
 const P=K.place(spec()),b=K.body(P,{x:3,z:10}),legs=K.trip(P,b,[17,10]);ok(legs&&legs[0].walk.length>1,'the way round a machine has a corner in it');
 ok(travel(P,b,legs)!==null&&Math.hypot(b.x-17,b.z-10)<.6,'and it works');
 ok(K.trip(P,K.body(P,{x:3,z:10}),[35,25],3)===null,'there is no way to a sealed room');
 const c=K.body(P,{x:3,z:10}),to=K.trip(P,c,[10,10]);ok(to&&travel(P,c,to)!==null&&K.fits(P,c.x,c.z,0),'a spot inside a machine becomes the nearest spot you can stand')
}
{ // looking
 const P=K.place(spec()),b=K.body(P,{x:10,z:4,look:[10,4,7.9]});const y=P.eye;
 ok(K.aim(P,b)===P.thing.knob,'the prompt offers what you look at');b.yaw=0;ok(!K.aim(P,b),'and nothing when you look away');
 K.put(P,b,{x:16,z:16,look:[39,4,10]});b.x=18.9;b.z=10;ok(!K.clear(P,18.9,10,30,10,4),'a shut door blocks the view');
 const h=K.ray(P,5,y,5,K.facing(0,-1.2));ok(h&&h.kind==='floor'&&Math.abs(h.y)<1e-6,'a ray finds the floor');
 const s=K.ray(P,10,y,4,K.facing(Math.PI,-.1));ok(s&&(s.kind==='solid'||s.kind==='thing')&&s.t<4.2,'and a machine');
 const g=K.ray(P,10,4,4,K.facing(Math.PI,0));ok(g&&g.kind==='thing'&&g.thing.id==='knob','and a thing on it');
 const r=K.ray(P,5,7,22,K.facing(Math.PI,-.8));ok(r&&r.kind==='floor'&&r.y>0&&r.y<2,'and the slope of a ramp: '+(r&&r.y));
 const a=K.toward(0,5,0,[0,5,-10]);near(a.yaw,0,1e-9,'toward -z is yaw 0');near(K.toward(0,5,0,[-10,5,0]).yaw,Math.PI/2,1e-9,'toward -x is a left turn');near(K.turn(3,-3),2*Math.PI-6,1e-9,'the short way round')
}

/* ---------- the real buildings ---------- */
const dir=path.join(__dirname,'../system/inside'),files=fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.world.js')).sort():[];
for(const f of files){
 const W=require(path.join(dir,f)),t0=Date.now();let stops=0,things=0;
 for(const [name,world] of W.cases()){
  const P=K.place(world),first=P.stops[0],tag=`${f} (${name})`;ok(first,tag+' has a first stop');if(!first)continue;
  const ids=[...P.stops,...P.things].map(s=>s.id);ok(new Set(ids).size===ids.length,tag+': two stops or things share an id: '+ids.filter((x,i)=>ids.indexOf(x)!==i));
  for(const s of P.stops){ok(K.fits(P,s.at[0],s.at[1],K.floorNear(P,s.at[0],s.at[1],s.y||0)),`${tag}: no room to stand at stop ${s.id}`);ok(K.roomAt(P,s.at[0],s.at[1],K.floorNear(P,s.at[0],s.at[1],s.y||0)??0),`${tag}: stop ${s.id} is in no room`);ok(s.name&&s.say,`${tag}: stop ${s.id} has no words`)}
  // From stop to stop in the order of the tour, on foot, unless the stop says it is too far to walk.
  const b=K.body(P,first);for(const s of P.stops.slice(1)){stops++;if(s.cut){K.put(P,b,s);continue}const legs=K.trip(P,b,s.at,s.y),t=legs&&travel(P,b,legs);ok(legs,`${tag}: no way to stop ${s.id}`);ok(t!==null&&t!==undefined,`${tag}: got stuck on the way to ${s.id} at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);ok(Math.hypot(b.x-s.at[0],b.z-s.at[1])<1.6,`${tag}: ended ${Math.hypot(b.x-s.at[0],b.z-s.at[1]).toFixed(1)} ft from stop ${s.id}`);K.put(P,b,s)}
  // To every thing, and there it has to be in reach, in view, and what the prompt offers.
  for(const g of P.things){things++;if(g.hide&&g.hide())continue;ok(g.verb&&g.use,`${tag}: ${g.id} has no words or no action`);
   const c=K.body(P,g.from?P.stop[g.from]:first),to=g.stand||[g.at[0],g.at[2]],legs=K.trip(P,c,to,g.y);ok(legs,`${tag}: no way to thing ${g.id}`);if(!legs)continue;
   ok(travel(P,c,legs,15)!==null,`${tag}: got stuck on the way to thing ${g.id} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`);const l=K.toward(c.x,c.y+P.eye,c.z,g.at);c.yaw=l.yaw;c.pitch=l.pitch;const a=K.aim(P,c);ok(a===g,`${tag}: standing at ${g.id} (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) the prompt offers ${a?a.id:'nothing'}`)}}
 console.log(`${f}: ${W.cases().length} designs, ${stops} walks between stops, ${things} things, ${Date.now()-t0} ms`)}
console.log(bad?`${bad} of ${n} checks failed`:`walk ok, ${n} checks`);process.exit(bad?1:0);
