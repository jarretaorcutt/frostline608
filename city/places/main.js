/* Main Street: the six shops on its south side. Their fronts look north at the street, their backs look at us. Parked cars, street trees, seats, people.
   Opens: the Main Street scene in Design the System.
   North curb: cars face west. South curb: cars face east. The driving lanes stay empty here, city/life.js drives through them. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;let B;
/* Signs are shapes, no words: a cup, a key, a loaf, a pair of glasses, a leaf, a wrench. Lines from (-1,-1) to (1,1), drawn in light. */
const SIGN=[[[[-.7,.5],[-.5,-.6],[.3,-.6],[.5,.5],[-.7,.5]],[[.45,.3],[.9,.25],[.8,-.25],[.36,-.2]]],[[[-.9,0],[-.6,.42],[-.2,.42],[.05,0],[-.2,-.42],[-.6,-.42],[-.9,0]],[[.05,0],[.95,0],[.95,-.4]],[[.6,0],[.6,-.35]]],[[[-.9,-.4],[-.9,.1],[-.5,.5],[.5,.5],[.9,.1],[.9,-.4],[-.9,-.4]],[[-.35,.45],[-.2,0]],[[.15,.45],[.3,0]]],[[[-.95,0],[-.7,.38],[-.3,.38],[-.1,0],[-.3,-.38],[-.7,-.38],[-.95,0]],[[.95,0],[.7,.38],[.3,.38],[.1,0],[.3,-.38],[.7,-.38],[.95,0]],[[-.1,.1],[.1,.1]]],[[[-.8,-.6],[-.5,.4],[.5,.7],[.8,.6],[.5,-.3],[-.3,-.5],[-.8,-.6]],[[-.8,-.6],[.4,.35]]],[[[-.8,-.5],[.3,.3]],[[.3,.3],[.25,.7],[.55,.85]],[[.3,.3],[.7,.2],[.9,.5]]]];
function shop(p,X,w,h,c,aw,i){const two=h>20,f=26,trim=['#d8cfba','#cfc3a8','#c3c9c8','#dccfb4','#d9d6cb','#c9c4b6'][i],H=h+3.4;
 p.at(X,288,PI,()=>{ // local +z is the street, local -z is the back yard, local x runs west
  p.shadeBox(0,0,w,52,h);p.block(0,0,0,w-.5,h,52,c,{wall:{all:WI.brick,s:two?WI.flat:WI.brick,n:two?WI.flat:WI.brick},seed:3+i,par:3.4,capc:trim,roofc:['#596164','#6a665f','#545c60'][i%3]});
  p.box(0,0,0,w-.1,1.6,52.4,'#8b8678',{skip:'s'});if(two)p.box(0,12.7,0,w-.2,.8,52.4,trim);
  // The street front: glass over a low base, two piers, a door set back in its frame, a board for the sign, a cornice.
  p.box(0,.2,f+.35,w-3,11.6,.7,'#2e3535',{wall:{all:0,s:WI.shop},seed:11+i,skip:'nt'});p.box(0,0,f+.7,w-3,1.5,.7,trim,{skip:'n'});for(const q of [-1,1])p.box(q*(w/2-.95),0,f+.75,1.8,12.6,1.5,trim,{skip:'n'});
  const d=(i%2?-1:1)*w*.2;for(const q of [-2,2])p.box(d+q,.2,f+1,.35,8.6,1.1,'#20272a',{skip:'n'});p.box(d,8.5,f+1,4.3,.4,1.1,'#20272a',{skip:'n'});p.box(d,.2,f+.85,3.7,8.3,.2,'#ffb870',{wall:K.glow,g:30,skip:'nt'});p.box(d+1.2,3.3,f+1.1,.14,1.6,.3,'#e6ebea',{skip:'n'});
  p.box(0,11.8,f+.9,w-.4,2.7,1.6,'#262d30',{skip:'n'});p.box(0,H-1.1,f+.7,w+.3,1.3,1.6,trim,{skip:'n'});const nd=Math.round(w/3);if(i%2)for(let j=0;j<nd;j++)p.box(-w/2+(j+.5)*w/nd,H-2,f+.5,1,.9,.9,trim,{skip:'nt'});
  const sc=1.2,sx=-d*.9;p.cyl(sx,0,f,.01,.01,trim,{seg:3});for(const L of SIGN[i])for(let j=1;j<L.length;j++)p.bar([sx+L[j-1][0]*sc*1.3,13.15+L[j-1][1]*sc,f+1.85],[sx+L[j][0]*sc*1.3,13.15+L[j][1]*sc,f+1.85],.3,['#ffd08a','#9fdcff','#ffbf7a','#c7f0d0','#a9e69a','#ffd08a'][i],{k:K.glow,g:230});
  for(const q of two?[-.3,0,.3]:[-.26,.26]){p.bar([q*w,15.4,f+1.4],[q*w,15.6,f+3.2],.16,'#1f2629');p.box(q*w,15.1,f+3.2,.8,.4,.8,'#1f2629');p.halo(q*w,14.9,f+3.2,3.4,WARM,.5)}
  // Awning: stripes, a hanging edge, two arms back to the wall.
  if(aw){const n=Math.max(7,Math.round((w-4)/2.3))|1,a=(w-4)/n;for(let j=0;j<n;j++){const x=-(w-4)/2+j*a,k=j%2?'#e2d9c3':aw;p.quad([x,8.9,f+7.2],[x+a,8.9,f+7.2],[x+a,11.8,f+1.6],[x,11.8,f+1.6],[0,.88,.46],k,0,{U:0,W:0});p.quad([x,8.1,f+7.2],[x+a,8.1,f+7.2],[x+a,8.9,f+7.2],[x,8.9,f+7.2],[0,0,1],k,0,{U:0,W:0})}for(const q of [-1,1])p.bar([q*(w-4)/2,8.9,f+7.1],[q*(w-4)/2,9.1,f+1.4],.16,'#3a4347')}
  p.glowAt(0,f+7,18,[1,.70,.40],1.0,{w:w-8,d:8});
  // The back, where the work is: door with its light, gas meter, electric meter with its pipe, a rain pipe, bins.
  const s=i%2?-1:1,bx=two?s*5.25:s*w*.26;B.door(p,bx,-26,PI,{lite:i%3===0?1:0,r:17,k:.95,c:['#4d5a60','#6b3f33','#3f5a4a','#4d5a60','#7a5c3a','#3d4f63'][i]});
  const mx=two?-s*5.25+1.3:-s*w*.30,ex=-s*w*(two?.42:.10);B.meter(p,mx,-26,PI,H,h);p.box(ex,3.6,-26.4,1.1,1.6,.7,'#aab4b6');p.pipe([[ex,5.2,-26.4],[ex,H-1,-26.4]],.14,'#9aa5a8',{seg:5});p.pipe([[s*w*.44,h+1.2,-26.3],[s*w*.44,.3,-26.5]],.24,trim,{seg:5});
  for(const [q,k] of [[bx+s*3.6,'#3c5a48'],[bx+s*6,'#4a545a']]){p.box(q,.35,-28.4,1.9,3.2,2,k);p.box(q,3.55,-28.5,2.1,.3,2.3,'#2b3236')}
  // One packaged unit on the roof, about five tons, with its gas line from the meter. Vents, a drain, a hatch.
  const ux=s*w*.12,uz=-3;p.pipe([[mx-1.3,h+1,-23],[mx-1.3,h+1,-13],[ux+1.6,h+1,-13]],.17,B.GAS,{seg:5});B.unit(p,ux,h,uz,.52,-13,PI);B.vent(p,-w*.34,h,8);B.vent(p,w*.3,h,12);B.drain(p,w*.36,h,-19);if(i%2===0)B.hatch(p,-s*w*.32,h,-4);
  if(two){for(const q of [-.3,.02,.33])B.vent(p,w*q,h,17,1.6)}if(i===0){p.cyl(w*.22,h,9,.8,3,'#aeb6b8',{seg:9});p.cyl(w*.22,h+3,9,1.3,.5,'#8f9a9c',{seg:9})}})}
/** A street tree in its square of soil, held by a low iron edge. */
const pit=(p,x,z,s)=>{p.box(x,0,z,5,.45,5,'#59605f',{topc:'#3a322a'});p.tree(x,z,s)};
function* mainStreet(p){
 let x=-150;const r=rng(21);[[44,15,'#93674f','#8f3a30'],[36,27,'#b0957a','#2f5560'],[52,15,'#84908f','#2c6f7b'],[40,28,'#8c6249',0],[48,16,'#b1ac9b','#4b6a45'],[38,15,'#76868a','#a8622c']].forEach(([w,h,c,a],i)=>{shop(p,x+w/2,w,h,c,a,i);x+=w});
 // The pavement in front, cars at both curbs, trees between the lamps, seats, people out for the evening.
 yield;p.flat(-152,253,110,262,.13,'#8a8a83',K.lot,{seed:3});p.flat(-166.9,198,326.9,205.6,.1,'#7f807a',K.lot,{seed:3});
 const COL=['#7f8a90','#8a3b34','#2f4a5f','#c9cdcc','#4b5a4a','#a9b0b2','#3a3f44','#b0a58f'];for(let i=0;i<11;i++){const X=-138+i*23;if(![3,8].includes(i))p.car(X,248.2,0,COL[(i*3)%8],0,.1);if(X<108&&![1,5,6].includes(i))p.car(X+4,211.8,PI,COL[(i*5+2)%8],0,.1)}
 yield;for(const X of [-128,-84,-40,4,48,92])pit(p,X,255.8,.62);for(const X of [-140,-96,-52,52,96,140])pit(p,X,204.4,.62);
 for(const X of [-108,-64,26,70])p.lamp(X,255.6,PI,{h:15,arm:3,k:.85,r:42});for(let i=0;i<9;i++){const X=-352+i*88;if(Math.abs(X+346)<40||Math.abs(X+185)<30||Math.abs(X-345)<30)continue;p.lamp(X,203,0,{k:.8});if(X<-160||X>112)p.lamp(X+44,257,PI,{k:.8})}for(const X of [380,470,560,650,740,820])p.lamp(X,203,0);for(const X of [-470,-560,-650,-740])p.lamp(X,203,0,{k:.8});
 yield;for(const X of [-118,-22,60])B.seat(p,X,256,PI);
 // Two tables out on the pavement at the corner shop, under its awning.
 for(const X of [-143,-135.4]){p.cyl(X,.1,258,1.3,.2,'#4a5459',{seg:9});p.cyl(X,0,258,.16,2.6,'#4a5459',{seg:5});p.cyl(X,2.6,258,1.5,.16,'#d9d2c2',{seg:10});p.cyl(X,2.76,258,.15,.4,'#ffd79a',{seg:5,k:K.glow,g:240});for(const q of [-1,1]){p.box(X+q*2.5,0,258,1.3,1.5,1.3,'#6b5138');p.person(X+q*2.5,258,q>0?'#5b88a0':'#c97a4a',-.9)}}
 yield;for(const [X,Z,c] of [[-122,259,'#b04a3c'],[-119.4,259.4,'#5b88a0'],[-98,260,'#7f9a63'],[-88,258.6,'#d2c05a'],[-61,259.5,'#c97a4a'],[-58.5,259,'#8c96a0'],[-33,260,'#5b88a0'],[-8,258.8,'#b04a3c'],[-5.6,259.4,'#d2c05a'],[21,260,'#c97a4a'],[43,259,'#7f9a63'],[66,259.6,'#5b88a0'],[69,259,'#b04a3c'],[88,260,'#c97a4a'],[104,258.4,'#8c96a0'],[236,201,'#d2c05a'],[262,202,'#7f9a63'],[-250,200,'#b04a3c'],[-72,202,'#5b88a0'],[-46,203,'#c97a4a'],[60,202,'#c97a4a'],[128,203,'#5b88a0'],[-100,318,'#c97a4a'],[31,318,'#5b88a0']])p.person(X,Z,c,.12);
 // Behind the shops: parking for the people who work there, one box of trash in a walled corner, a delivery at the third door.
 yield;p.flat(-150,315,110,366,.07,'#2f353a',K.lot,{seed:0});parking(p,-140,340,12,{r,fill:.5});parking(p,-4,340,12,{r,fill:.4});for(const [a,b,w,d] of [[95.4,327,.8,14],[108.6,327,.8,14],[102,320.4,14,.8]])p.box(a,0,b,w,6,d,'#8c7a66',{wall:WI.brick,topc:'#c9c0ab'});p.box(102,.4,327,9,4.8,6,'#3f5a4a');p.box(102,5.2,327,9.3,.3,6.3,'#2b3a32');
 // A call on the third roof: the ladder stands one foot out for every four up and reaches 3 ft past the edge, a tech kneels at the unit, a second one holds the parts below.
 yield;for(const q of [-.75,.75])p.bar([-48.5+q,0,318.8],[-48.5+q,21.6,313.4],.22,'#d98a2f');for(let i=1;i<14;i++)p.bar([-49.25,i*1.5,318.8-i*.375],[-47.75,i*1.5,318.8-i*.375],.13,'#e6e9e6');p.person(-52.4,296.6,'#2f8fa3',15);p.box(-49.6,15,297,1.5,.9,.8,'#b5432f');p.box(-55.4,15,296,.6,2.4,.5,'#8b9698');p.person(-44.6,320.6,'#2f8fa3')}
C.place.main=p=>{B=C.bits;return mainStreet(p)};
})();
