// People, sight lines and the evacuation drill, checked against hand calculations. Run: node tests/studio_live.js
const fs=require('fs'),path=require('path'),assert=require('assert');
const E=require('../studio/engine.js'),V=require('../studio/live.js'),S=require('../studio/sight.js'),D=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../studio/data',n+'.json'),'utf8'));
E.setCatalog(D('catalog'));const data=D('challenges'),m=D('methods').walk;
const load=L=>({room:{cfm:0,...L.room},items:L.items.map(([t,x,y,r,o],i)=>E.settle({id:'i'+i,t,x,y,r,o:o||{}},L.room))});
const near=(a,b,e,w)=>assert(Math.abs(a-b)<=e,`${w}: ${a} is not ${b}`);

// Speed and flow at the published points
near(V.speed(0,m),1.199,.002,'free speed');near(V.speed(1.88,m),.7,.005,'speed at peak flow');near(V.flow(33,m),1.3*(33*.0254-.3),1e-9,'single leaf');
// Peak of density times speed is the published maximum flow
let peak=0;for(let d=.1;d<3.8;d+=.01)peak=Math.max(peak,d*V.speed(d,m));near(peak,1.316,.01,'peak flow');

// A lone person 40 ft from the door walks at the free speed.
const room=(items,w=50,d=30)=>load({room:{w,d,h:12},items});
let L=room([['door',25,30,180,{leaf:'36',use:'main'}]]),R=V.drill(L,[[25,3]],m);near(R.time,R.far/R.v0,.3,'one person');assert(R.far>20&&R.far<30);
// Thirty people at one door leave at the rate the door allows.
const crowd=Array.from({length:30},(_,i)=>[15+i%10*2,8+Math.floor(i/10)*2]);R=V.drill(L,crowd,m);const rate=V.flow(33,m);
near(R.time,30/rate,R.far/R.v0+2,'thirty people');assert(R.time>=29/rate);assert(R.exits[0].queue>5,'a queue forms');
// A second door cuts the time. Shutting it brings the time back.
L=room([['door',25,30,180,{leaf:'36',use:'main'}],['door',25,0,0,{leaf:'36',use:'exit'}]]);const two=V.drill(L,crowd,m),one=V.drill(L,crowd,m,{shut:['i1']});assert(two.time<one.time);near(one.time,R.time,.5,'shut door');
// Nobody walks through anything, and nobody is left behind.
for(const id of ['hero','model','section2']){const lab=load(data.layouts[id]),c=V.lesson(lab);assert(c&&!c.lost,id+' lost');assert(c.people.length<=32&&c.people.length%4===0);
 for(const row of c.legs)for(const p of row)for(let i=1;i<p.pts.length;i++)for(const it of lab.items)if(E.solid(it)){const r=E.rect(it);assert(!E.crosses(...p.pts[i-1],...p.pts[i],{x0:r.x0+.3,x1:r.x1-.3,y0:r.y0+.3,y1:r.y1-.3}),id+' path through '+it.t)}
 for(let r=0;r<c.rounds;r++){const at=c.people.map(p=>c.seat(p,r).q.p.join());assert.strictEqual(new Set(at).size,at.length,id+' two people on one spot')}
 const out=V.drill(lab,c.people.map(p=>c.seat(p,0).q.p),m);assert.strictEqual(out.stuck,0,id);assert(out.time>5&&out.time<120,id+' '+out.time);if(process.argv[2]==='-v')console.log(id,c.people.length,'people',Math.round(c.ft.mean),'ft mean',c.top,'at',c.hot,c.wide,'out in',out.time.toFixed(1),out.exits.map(e=>e.name+' '+e.out+' q'+e.queue).join(', '))}

// Sight: a 9 ft wall hides what is behind it, a 3 ft bench does not hide a standing person, and a 4 ft unit hides hands close behind it but not far away.
L=room([['wall',25,15,0]]);assert(S.check(L,[25,5,5.3],[[25,25]])[0]);assert(!S.check(L,[5,5,5.3],[[5,25]])[0]);
L=room([['station',25,15,0]]);assert(!S.check(L,[25,5,5.3],[[25,25]],5)[0]);
L=room([['rooftop',25,15,0]]);assert(S.check(L,[25,5,5.3],[[25,18]],3)[0]);/* up close the eye is over the unit: 4.8 ft high where the line leaves it */assert(!S.check(L,[25,12.5,5.3],[[25,29]],3.6)[0]);
{const h=S.hidden(S.tall(L),[25,5,5.3],[25,18,3]);assert.strictEqual(h.t,'rooftop');/* by hand: the line is 5.3-2.3*(t) high; over the unit from y 13 to 17 it drops to 3.18 ft, under the 4 ft top */near(5.3-2.3*12/13,3.177,.01,'line height')}
const f=S.field(load(data.layouts.hero),[40,28,5.3]);assert(f.share>.5&&f.share<=1);
// Hood reach: speed, need and reach are the same equation turned around, and twice the distance takes about three to four times the air once the hood is small next to the distance.
const A=require('../studio/air.js');near(A.speed(1200,1,A.FACE.area),1200/(.75*(10+64*17/144)),1e-9,'speed');near(A.speed(A.need(100,1.5,3),1.5,3),100,1e-9,'need');near(A.reach(A.need(100,1.5,3),100,3),1.5,1e-9,'reach');assert(A.need(100,2,.5)/A.need(100,1,.5)>3.8);
// The design figure for a slotted welding bench, 350 cfm a foot, holds 100 ft/min past the middle of a 24 in deep bench.
assert(A.reach(350*6,100,A.FACE.area)>1&&A.reach(350*6,100,A.FACE.area)<2);
// Walking in: every place on the tour can be reached from the door on foot, and in the finished lab a 30 in wide wheelchair gets there too.
const W=require('../studio/walkin.js'),K=require('../rig/walk.js');
for(const [id,seat] of [['hero',false],['hero',true],['model',false],['section2',false]]){
 const lab=load(data.layouts[id]),P=K.place(W.place(E,lab,{seat,names:Object.fromEntries(lab.items.map(i=>[i.id,i.t+i.id]))})),b=K.body(P,P.stops[0]);assert(P.stops.length>=8&&P.stops[0].at,id+' tour');
 for(const s of P.stops){const legs=K.trip(P,b,s.at,0);assert(legs,`${id}${seat?' seated':''}: no way to ${s.name}`);const end=legs[legs.length-1].walk.at(-1),off=Math.hypot(end[0]-s.at[0],end[1]-s.at[1]);assert(off<3.2,`${id}${seat?' seated':''}: ${off.toFixed(1)} ft short of ${s.name}`)}
 // Nobody can be put inside a machine.
 for(const s of P.stops){const q=K.body(P,s);for(const it of lab.items)if(E.solid(it)){const r=E.rect(it),x=q.x+lab.room.w/2,y=q.z+lab.room.d/2;assert(!(x>r.x0&&x<r.x1&&y>r.y0&&y<r.y1),`${id}: inside ${it.t} at ${s.name}`)}}}
console.log('Lab people, sight lines, air and walking passed.');
