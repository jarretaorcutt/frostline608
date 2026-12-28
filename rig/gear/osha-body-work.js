/* Rig gear: a shop where people lift, reach, drill and bolt all day, and what makes that easier on the body. For course/play/body-work.js. Inches in, feet out. Comes after place.
   const g=Rig.Gear.bwShop(), S=g.userData;
   +z faces you. The shop runs from x -640 to 560, floor at 0, back wall at z -260. A truck stands in the big door on the right.
   S.set({...})   leave out what does not change
     show      what is there besides the shop: crew lift shelf layout motor drill tools bench duct talk yard plan
     dist      lift: how far the box is from the ankles, 10..25        lever  1 the arrows that show the pull
     shelf     shelf: how high the shelf is                            bench  bench: how high the top is
     take      layout: 0 at the table, 1 box in hand, 2 turned, 3 one step on, 4 box is on the cart (in between is in between)
     ride      motor: 0 it stands on the floor, 0..1 it is tipped on the hand truck, 1..2 it rolls to the truck
     shaft     drill: 0 the drill is over the head, 1 it has the long shaft and hangs low
     quiet     tools: 1 the tool that shakes less is in the middle     mark   1 a green line around it
     up        duct: 0 on the knees, 1 on their feet                   pads   1 knee pads and the creeper come out
     help      talk: 0 at the bench with the wrench, 1 the wrench is down
     roll      yard: 0 the boards are at the truck, 1 they are at the new wall      spots  1 letters on the floor
     raise     plan: 0..1 the lift table is under the pallet and goes up            line   1 the rollers are there      slide  0..1 a box runs along them
     swap      1 two people trade places
   S.cart, S.duct    what a student carries, in feet
   People are jointed here: a pose says where the hips, hands and feet are, and elbows and knees find their own place.
   Rig.places.bwHall   the shop around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place,{sin,cos,sqrt,max,min,abs}=Math;
const ZB=-260,LIFT=[-300,-70],SHELF=[-110,-84],LAY=[-250,-80],MOT=[60,-70],DRL=[-520,-120],TAB=[160,-226],BEN=[0,-80],DUC=[-250,-70],PLAN=[-300,-90],BOARD=[-30,-150],WALL=[-200,-190],BEAM=90;
const F=n=>n/12;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}g.textBaseline='alphabetic';g.textAlign='center';draw(g,W,H);g.textAlign='left'},o);
const lines=(w,h,bg,ink,list,o)=>()=>page(w,h,(g,W)=>{for(const [t,px,y,c,wt] of list){g.fillStyle=c||ink;font(g,px,wt||900);g.fillText(t,W/2,y)}},bg,o);
P.bwVest=()=>Rig.print(1024,512,(g)=>{
 for(const back of [0,1]){g.save();g.translate(back*512,0);const X=x=>(x+9)/18*512,Y=y=>512-(y-34)/26*512;
  g.beginPath();g.moveTo(X(-8.8),Y(34));g.lineTo(X(-8.8),Y(45));g.quadraticCurveTo(X(-5.8),Y(47),X(-5.5),Y(56));g.lineTo(X(-5),Y(60));if(back)g.lineTo(X(5),Y(60));else{g.lineTo(X(-2.6),Y(60));g.lineTo(X(0),Y(49));g.lineTo(X(2.6),Y(60));g.lineTo(X(5),Y(60))}g.lineTo(X(5.5),Y(56));g.quadraticCurveTo(X(5.8),Y(47),X(8.8),Y(45));g.lineTo(X(8.8),Y(34));g.closePath();g.save();g.clip();
  g.fillStyle='#c9ee12';g.fillRect(0,0,512,512);const bar=(x,y,W,H,v)=>{g.fillStyle='#ff6a13';g.fillRect(x,y,W,H);g.fillStyle='#eef2f4';v?g.fillRect(x+W*.2,y,W*.6,H):g.fillRect(x,y+H*.2,W,H*.6)};
  for(const s of [-1,1])bar(X(s*4)-26,0,52,Y(41.6),1);bar(0,Y(43.6),512,Y(40.4)-Y(43.6));if(!back){g.fillStyle='#4d5a12';g.fillRect(X(0)-3,Y(50),6,400)}g.restore();g.restore()}},{alphaTest:.5,side:T.DoubleSide,roughness:.6,emissive:new T.Color('#c9ee12'),emissiveIntensity:.09});
P.bwLb=(t,s='')=>page(420,s?300:220,(g,w)=>{g.fillStyle='#14181b';font(g,150,900);g.fillText(t,w/2,150);if(s){font(g,62,800);g.fillText(s,w/2,250)}},null,{alphaTest:.4,roughness:.9});
P.bwLetter=t=>page(256,256,(g,w)=>{g.fillStyle='#ffffff';g.beginPath();g.arc(w/2,w/2,126,0,7);g.fill();g.fillStyle='#12406b';g.beginPath();g.arc(w/2,w/2,108,0,7);g.fill();g.fillStyle='#fff';g.textBaseline='middle';font(g,150,900);g.fillText(t,w/2,w/2+8)},null,{alphaTest:.5,roughness:.8});
P.bwCard=(a,b,c)=>page(720,300,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,30,h);g.fillStyle='#14181b';font(g,92,900);g.fillText(a,w/2+12,126);font(g,60,700);g.fillText(b,w/2+12,226)},'#fbf6d8');
P.bwShake=(n,c)=>page(420,300,(g,w,h)=>{g.strokeStyle=c;g.lineWidth=16;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#14181b';font(g,62,900);g.fillText('SHAKE',w/2,82);font(g,120,900);g.fillText(n,w/2,192);font(g,46,800);g.fillText('m/s²',w/2,256)},'#ffffff');
Object.assign(P,{
 bwMotorTag:lines(520,400,'#f4c92c','#14181b',[['MOTOR',84,110],['130 lb',150,270],['weigh before you lift',42,350,'#14181b',700]]),
 bwBeltTag:lines(420,240,'#ffffff','#14181b',[['BACK',84,96],['BELT',84,186]]),
 bwTimer:lines(300,300,'#ffffff','#14181b',[['50',120,150],['min',70,236]]),
 bwGlove:lines(420,260,'#ffffff','#14181b',[['ISO 10819',62,112],['tested',58,196]]),
 bwHeadline:lines(1400,170,'#1c4e79','#ffffff',[['45 lb BOX, FLOOR TO BENCH, 200 TIMES A DAY',46,102]]),
 bwDry:lines(900,260,'#fbfaf4','#14181b',[['BOARD 5/8 in, 4 ft × 8 ft',62,100],['70 lb each sheet',86,212]]),
 bwPump:lines(420,220,null,'#14181b',[['PUMP',84,92],['45 lb',96,196]],{alphaTest:.4,roughness:.9}),
 bwExit:lines(420,120,'#1b8a50','#ffffff',[['EXIT',104,98]]),
 bwNew:lines(700,190,'#ffffff','#14181b',[['NEW WALL',120,138]])});

Object.assign(Rig.PARTS,{
 bwReach:['Person at the deep bin','Arms far out, back bent over the edge.'],bwTwist:['Person with the box','Feet stay put while the back turns.'],bwShake:['Person with the wrench','The tool shakes in both hands.'],bwForce:['Person with the motor','All of the weight, and no help.'],bwBin:['Deep bin','The parts lie at the far side.'],bwLow:['Pallet on the floor','The boxes sit at ankle height.'],bwFrame:['Steel frame','Many bolts, all to be tightened.'],
 bwBox:['Box','30 pounds.'],bwLever:['Arrows','How hard the box pushes down, and how hard the back pulls to hold it.'],bwRack:['Rack','Its shelf can move up and down.'],bwStored:['Box','40 pounds.'],
 bwTable:['Table','The boxes come here.'],bwCart:['Cart','It carries the boxes to the truck.'],bwNext:['Box','35 pounds.'],
 bwMotor:['Motor','The tag says 130 pounds.'],bwHand:['Hand truck','Two wheels and a long handle.'],bwBelt:['Back belt','A wide belt with a buckle.'],bwCreep:['Rope','For tying things down.'],
 bwBeams:['Ceiling beams','Wood, 7 and a half feet up.'],bwDrill:['Drill','A cordless drill. It weighs a few pounds.'],bwShaft:['Long shaft','It fits in the drill. A loose sleeve goes around it.'],bwStep:['Stepladder','Two steps up.'],bwWrap:['Wrist wraps','Stretchy bands.'],bwRadio:['Radio','Music for the shift.'],
 bwHold:['Drill','A cordless drill. It weighs a few pounds.'],bwOld:['Old wrench','Its label says how much it shakes: 10.'],bwNew:['New wrench','Its label says how much it shakes: 5.'],bwTimer:['Timer','It rings after 50 minutes.'],bwGloves:['Padded gloves','The label says they were tested against shaking.'],bwTape:['Tape','Black tape for handles.'],bwPeg:['Tool wall','Everything has its place.'],
 bwBench:['Work bench','Its legs go up and down.'],bwBlower:['Blower housing','The piece they are working on.'],
 bwDuct:['Duct section','Sheet metal, with screws still to go in.'],bwHorses:['Sawhorses','Two of them, waist high.'],bwCard:['Cardboard','A flat piece on the floor.'],bwLowTop:['Two pallets','Not quite a foot high.'],bwPads:['Knee pads','Thick and soft.'],bwRoll:['Kneeling creeper','A low seat on wheels, with pads for the knees.'],
 bwStack:['Stack of board','40 sheets, 70 pounds each.'],bwA:['Spot A','Right by the truck.'],bwB:['Spot B','In the middle of the shop.'],bwC:['Spot C','Next to the new wall.'],bwStuds:['New wall','Here the boards go up.'],bwTruck:['Truck','It leaves in ten minutes.'],
 bwCard1:['Rollers','A line of rollers from the truck to the bench.'],bwCard2:['Lift table','It goes under the pallet.'],bwCard3:['Trade jobs','People change places every 30 minutes.'],bwCard4:['Back belts','One for each person.'],bwCard5:['Poster','It says: lift right!'],bwPlan:['Plan board','One job, five ideas.'],bwPumps:['Pallet of pumps','45 pounds in each box.'],bwLine:['Rollers','A box slides on them. Nobody lifts it.'],bwTableUp:['Lift table','It brings the pallet up to bench height.'],
 bwYou:['You','You lead this crew today.'],bwMate:['Coworker','Hard hat, glasses and vest.'],bwPal:['Coworker','Hard hat, glasses and vest.']});

/* ---------- clay, as in gear/people.js ---------- */
const len=(a,b,c=0)=>sqrt(a*a+b*b+c*c),egg=([a,b,c],[r,s,t])=>(x,y,z)=>{x-=a;y-=b;z-=c;const k=len(x/r,y/s,z/t),g=len(x/r/r,y/s/s,z/t/t);return g<1e-6?-min(r,s,t):k*(k-1)/g};
const bone=(a,b,r,q=r)=>{const d=b.map((v,i)=>v-a[i]),l=d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1;return(x,y,z)=>{x-=a[0];y-=a[1];z-=a[2];const t=max(0,min(1,(x*d[0]+y*d[1]+z*d[2])/l));return len(x-d[0]*t,y-d[1]*t,z-d[2]*t)-r-(q-r)*t}};
const soft=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},melt=(k,...f)=>(x,y,z)=>{let d=f[0](x,y,z);for(let i=1;i<f.length;i++)d=soft(d,f[i](x,y,z),k);return d},carve=(k,f,...c)=>(x,y,z)=>{let d=f(x,y,z);for(const g of c)d=-soft(-d,g(x,y,z),k);return d};
/** Wrap a smooth skin around f inside the box lo to hi. */
const wrap=(f,lo,hi,cell)=>{const [X,Y,Z]=lo.map((v,i)=>Math.ceil((hi[i]-v)/cell)+1),at=(i,j,k)=>i+X*(j+Y*k),v=new Float32Array(X*Y*Z),id=new Int32Array(X*Y*Z).fill(-1),pos=[],nor=[],idx=[],uv=[],step=[1,X,X*Y];
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)v[at(i,j,k)]=f(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell);
 const e=.02,grad=(x,y,z)=>{const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=len(a,b,c)||1;return[a/l,b/l,c/l]};
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){const o=at(i,j,k);let c=0,x=0,y=0,z=0;for(let a=0;a<3;a++){const b=(a+1)%3,d=(a+2)%3;for(let q=0;q<4;q++){const s=[0,0,0];s[b]=q&1;s[d]=q>>1;const p=o+s[0]+s[1]*step[1]+s[2]*step[2],u=v[p],w=v[p+step[a]];if(u<0===w<0)continue;s[a]=u/(u-w);c++;x+=s[0];y+=s[1];z+=s[2]}}
  if(!c)continue;let p=[lo[0]+(i+x/c)*cell,lo[1]+(j+y/c)*cell,lo[2]+(k+z/c)*cell],g=grad(...p);const d=max(-cell,min(cell,f(...p)));p=p.map((q,m)=>q-g[m]*d);g=grad(...p);id[o]=pos.length/3;pos.push(...p);nor.push(...g);uv.push(p[0]/12,p[1]/12)}
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const o=at(i,j,k);for(let a=0;a<3;a++){if(v[o]<0===v[o+step[a]]<0)continue;const b=step[(a+1)%3],d=step[(a+2)%3],q=[id[o],id[o-b],id[o-b-d],id[o-d]];if(q.some(m=>m<0))continue;const fl=v[o]<0;fl?idx.push(q[0],q[1],q[2],q[0],q[2],q[3]):idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g};
const made=new Map(),once=(key,make)=>{if(!made.has(key))made.set(key,make());return made.get(key)};
const FACE=carve(.55,melt(1,egg([0,6,-.1],[3.05,3.75,3.7]),egg([0,3.7,1.05],[2.4,3.1,2.75]),egg([0,1.75,2.3],[1.15,.9,1]),egg([-1.45,3.7,2.1],[1.1,1.2,1.2]),egg([1.45,3.7,2.1],[1.1,1.2,1.2])),egg([-1.3,5.25,4.35],[.95,.55,.75]),egg([1.3,5.25,4.35],[.95,.55,.75]));
const HEADF=melt(.45,FACE,bone([0,5.35,3.4],[0,3.95,4.25],.3,.5),egg([-.45,3.8,3.8],[.36,.3,.42]),egg([.45,3.8,3.8],[.36,.3,.42]),bone([-.6,2.72,3.5],[.6,2.72,3.5],.26),bone([-.45,2.3,3.4],[.45,2.3,3.4],.28),egg([-3,4.6,-.1],[.42,1.05,.7]),egg([3,4.6,-.1],[.42,1.05,.7]));
const front=(x,y)=>{let z=6;for(let i=0;i<60;i++){const d=HEADF(x,y,z);if(d<.004)break;z-=max(.01,d*.8)}return z};
const ears=[egg([-3.3,4.35,.15],[1.1,1.35,1]),egg([3.3,4.35,.15],[1.1,1.35,1])],above=h=>(x,y)=>y-h,cap=(r=0,up=0)=>egg([0,6.25+up/2,-.45],[3.35+r,3.95+r+up/2,4.05+r]),brow=(y=3.35,z=4.7)=>egg([0,y,z],[2.95,4.5,3.75]);
const HAIR={short:()=>carve(.4,melt(1,cap(.05,.1)),brow(),...ears,above(2.7)),
 bob:()=>carve(.4,melt(1.2,cap(.2,.1),bone([-2.9,6.5,.1],[-2.9,1.7,.3],1.15,.95),bone([2.9,6.5,.1],[2.9,1.7,.3],1.15,.95),bone([0,5,-2.5],[0,1.7,-2.5],2.1,1.9)),brow(3.6),above(.9)),
 bun:()=>melt(.35,carve(.35,cap(-.02,.1),brow(3.9),...ears,above(2.5)),egg([0,3.6,-4],[1.6,1.5,1.5])),
 tail:()=>melt(.4,carve(.35,cap(0,.1),brow(3.7),...ears,above(2.5)),bone([0,4.4,-3.6],[0,3.2,-5.2],.85,1),bone([0,3.2,-5.2],[.3,-1.6,-4.8],1,.45))};
const TORSO=()=>once('torso',()=>{const f=[egg([0,14.6,.1],[6.3,6.2,4]),egg([0,8,.45],[5.5,6,4]),egg([0,2.4,.1],[6,3.4,4.3])];for(const S of [-1,1])f.push(bone([S*1.4,20.3,-.5],[S*6.5,17.9,-.1],1.75,2));return wrap(carve(.5,melt(1.9,...f),egg([0,22.6,.7],[2.3,2.9,2.3])),[-10,-3,-6],[10,24,6],1.12)});
const limb=(a,b,L,c=1)=>once(['limb',a,b,L].join(),()=>wrap(bone([0,0,0],[0,L,0],a,b),[-a-1.5,-a-1.5,-a-1.5],[a+1.5,L+b+1.5,a+1.5],c));
const HAND=S=>once('hand'+S,()=>{const q=(t,x=0,z=0)=>[S*x,t,z];return wrap(melt(.8,bone([0,0,0],q(1.6),1.05,1.1),bone(q(2),q(4.6,-.5),1.05,.62),bone(q(2.2,.7),q(4.7,.5),.95,.58),bone(q(1.2,-.8),q(3.3,-1.7,.7),.6,.42)),[-3.4,-2,-2.4],[3.4,6.6,3],.62)});
const SHOE=()=>once('shoe',()=>form.merge([[wrap(carve(.3,melt(1,egg([0,1.5,-.6],[1.7,1.8,2]),egg([.1,1.05,4.2],[1.75,1.35,3]),bone([0,1.6,-.5],[0,3.6,-.3],1.7,1.75)),(x,y)=>y),[-2.8,-.6,-3.6],[2.8,6.2,8.4],.92),null],[form.box(3.2,.7,8.9,.3,1),new T.Matrix4().makeTranslation(.05,.4,2.4)]]));
let vestMat=null;const VEST=()=>once('vest',()=>{const g=TORSO(),p=g.attributes.position,n=g.attributes.normal,ix=g.index,pos=[],nor=[],uv=[];for(let i=0;i<ix.count;i+=3){const t=[0,1,2].map(j=>ix.getX(i+j)),v=t.map(j=>[p.getX(j),p.getY(j),p.getZ(j)]);if(!v.every(w=>w[1]>-1.2&&w[1]<23.9&&abs(w[0])<7.3-clamp((w[1]-10.4)/9,0,1)*1.5))continue;const N=t.map(j=>[n.getX(j),n.getY(j),n.getZ(j)]),back=N[0][2]+N[1][2]+N[2][2]<0;v.forEach((w,e)=>{const d=N[e];pos.push(...w.map((q,k)=>q+d[k]*.32));nor.push(...d);uv.push(((w[0]*(back?-1:1)+9)/18+(back?1:0))/2,(w[1]+1.6)/26)})}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return o});

/* ---------- people with joints ---------- */
const DK=['plastic',{color:'#17191c',rough:.35}];
const HEAD={
 glasses(k){const z=.3;k.lathe(['glass',{color:'#cfe9f0',clear:.3,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,z,{from:-1.5,arc:3,seg:36});k.lathe(DK,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,z,{from:-1.52,arc:3.04,seg:36});for(const s of [-1,1])k.tube(DK,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.2,{bend:.8,seg:6})},
 hat(k,color){const m=['gloss',{color,rough:.3}],a=(p)=>k.lathe(m,p,0,0,-.3,{seg:28}).scale.set(1,1,1.16);a([[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1],[0,7.3]]);a([[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]]);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.06});for(const x of [-1.1,1.1])k.tube(m,[[x,11.9,2.6],[x,12.6,0],[x,11.9,-3.2]],.22,{soft:true,steps:8,seg:5})},
 muffs(k){const m=['plastic',{color:'#c8322a',rough:.4}];for(const s of [-1,1]){k.cyl(m,1.95,1.3,s*4.7,4.5,-.2,{axis:'x',seg:18,bevel:.45});k.cyl(['rubber',{color:'#1c2023'}],2.05,.9,s*3.8,4.5,-.2,{axis:'x',seg:18,bevel:.35});k.box(m,.5,3.4,1.2,s*5.1,6.6,-.2,{r:.2})}}};
const UP=V(0,1,0),A1=9.6,A2=9.7,L1=17,L2=15.7,arr=v=>[v.x,v.y,v.z];
const STAND={hip:[0,35.6,0],lean:0,side:0,twist:0,nod:0,look:0,hL:[-8.6,35.4,2.6],hR:[8.6,35.4,2.6],eL:[-.6,-1,-.5],eR:[.6,-1,-.5],fL:[-3.9,0,-.2,-.14,0],fR:[3.9,0,-.2,.14,0],kL:[-.12,0,1],kR:[.12,0,1]};
const pose=o=>({...STAND,...o});
/** From one pose to another. */
const blend=(a,b,t)=>{const o={};for(const k in a)o[k]=Array.isArray(a[k])?a[k].map((v,i)=>mix(v,b[k][i],t)):mix(a[k],b[k],t);return o};
/** The joint between a and t, for two bones, bent toward the pole. */
const joint=(a,t,l1,l2,pole)=>{const d=t.clone().sub(a),L=min(d.length(),(l1+l2)*.998);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=sqrt(max(0,l1*l1-x*x)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return[a.clone().addScaledVector(d,x).addScaledVector(p,h),a.clone().addScaledVector(d,L)]};
/** o: color pants skin hair cut hat size gloves wear. still: a pose it keeps for good, so it can be joined into a few pieces. */
const figure=(k0,name,o={},still)=>{
 const K=k0.part(name),keep=q=>{if(!still)q.group.userData.keep=true;return q},cloth=['cloth',{color:o.color||'#3d5a73'}],leg=['cloth',{color:o.pants||'#39424b'}],bare=['skinTone',{color:o.skin||'#c9966f'}],palm=o.bare?bare:['cloth',{color:'#d8b36a',rough:.8}];K.group.userData.keep=true;K.group.scale.setScalar(o.size||1);vestMat=vestMat||P.bwVest();
 const R={man:K.group},grp=(q=K)=>keep(q.at()),tor=grp(),pel=grp(),hd=keep(tor.at(0,22.4,-.1));
 tor.add(TORSO(),cloth,0,0,0);tor.add(once('neck',()=>wrap(bone([0,17.6,-.6],[0,22.6,-.1],2.2,1.75),[-4,14,-4],[4,26,4],1)),bare,0,0,0);tor.add(VEST(),vestMat,0,0,0);tor.at(0,20.7,.02,[.24,0,0]).ring(cloth,2.3,.42,0,0,0,{axis:'y',seg:14,thin:6});
 pel.add(once('pelvis',()=>wrap(melt(1.1,egg([0,.6,0],[5.9,3.4,4.5]),bone([-3,.4,.4],[-3,-1.6,.4],3.1),bone([3,.4,.4],[3,-1.6,.4],3.1)),[-8,-7,-7],[8,6,7],1.2)),leg,0,0,0);
 hd.add(once('face',()=>wrap(HEADF,[-4.2,-.4,-5],[4.2,10.6,5.6],.55)),bare,0,0,0);hd.add(once('hair'+(o.cut||'short'),()=>wrap(HAIR[o.cut||'short'](),[-5,-3.4,-7.4],[5,11.4,5.4],.66)),['cloth',{color:o.hair||'#33261d',rough:.7}],0,0,0);
 for(const s of [-1,1])hd.ball(['plastic',{color:'#1c2023',rough:.6}],.33,s*1.3,5.2,front(s*1.3,5.2)-.12,{seg:8}).scale.set(1.05,.95,.6);
 for(const id of o.wear||['glasses','hat']){const q=keep(hd.at());HEAD[id](q,o.hat||'#f2c230');R[id]=q.group}
 const bit=(geo,m)=>{const q=grp();q.add(geo,m,0,0,0);return q.group},side=s=>({ua:bit(limb(2.08,1.72,A1),cloth),fa:bit(limb(1.72,1.28,A2-.6),cloth),ha:bit(HAND(s),palm),th:bit(limb(3.05,2.3,L1,1.2),leg),sh:bit(limb(2.3,1.65,L2,1.2),leg),ft:bit(SHOE(),['rubber',{color:'#4a3324',rough:.75}])});
 const L=side(-1),Q=side(1),m4=new T.Matrix4(),lay=(g,a,b)=>{g.position.copy(a);g.quaternion.setFromUnitVectors(UP,b.clone().sub(a).normalize())};
 /** Take a pose. */
 R.pose=p=>{R.now=p;tor.group.position.set(...p.hip);tor.group.rotation.set(p.lean,p.twist,p.side,'YXZ');pel.group.position.set(...p.hip);pel.group.rotation.set(p.lean*.3,p.twist*.25,0,'YXZ');hd.group.rotation.set(-p.lean*.55+p.nod,p.look,-p.side*.5,'YXZ');tor.group.updateMatrix();pel.group.updateMatrix();
  for(const [s,B,h,e,f,kn] of [[-1,L,p.hL,p.eL,p.fL,p.kL],[1,Q,p.hR,p.eR,p.fR,p.kR]]){const sh=V(s*6.5,17.9,-.1).applyMatrix4(tor.group.matrix),[el,wr]=joint(sh,V(...h),A1,A2,V(...e));lay(B.ua,sh,el);lay(B.fa,el,wr);lay(B.ha,wr,wr.clone().add(wr).sub(el));
   const hi=V(s*3,-.2,.4).applyMatrix4(pel.group.matrix),ank=V(0,3.4,-.3).applyEuler(new T.Euler(f[4],f[3],0,'YXZ')).add(V(f[0],f[1],f[2])),[kk,an]=joint(hi,ank,L1,L2,V(...kn));lay(B.th,hi,kk);lay(B.sh,kk,an);B.ft.position.set(f[0],f[1],f[2]);B.ft.rotation.set(f[4],f[3],0,'YXZ')}return R};
 /** Where somebody stands: [x,z,turn,height] or null. */
 R.at=v=>{R.man.visible=!!v;if(v){R.man.position.set(v[0],v[3]||0,v[1]);R.man.rotation.y=v[2]||0}return R};R.pose(still||STAND);return R};
/** Holding something of width w in front, dist from the ankles and y above the floor. The body bends as far as it has to. */
const hold=(dist,y,w=16,o={})=>{let lean=0,hy=35.6,hz=0;const z=dist-3;for(let i=0;i<160;i++){const sy=hy+17.9*cos(lean),sz=hz+17.9*sin(lean);if(len(sy-y,sz-z,w/2-5.5)<17.6)break;if(y<34){lean+=lean<1.05?.012:0;hy-=y<20?.12:.05;hz-=.045}else if(y>52)break;else{lean+=.012;hz-=.04}}return pose({hip:[0,hy,hz],lean,hL:[-w/2-.4,y,z],hR:[w/2+.4,y,z],fL:[-4.6,0,-.2,-.2,0],fR:[4.6,0,-.2,.2,0],kL:[-.3,0,1],kR:[.3,0,1],...o})};

/* ---------- pieces ---------- */
/** The same kit with fewer triangles: a small rounding gets a plain box, a larger one a single step. */
const lite=k=>({...k,box:(m,w,h,d,x,y,z,o={})=>(o.r??0)<=.3?k.add(new T.BoxGeometry(w,h,d),m,x,y,z,o.rot):k.box(m,w,h,d,x,y,z,{...o,s:o.s?2:1}),cyl:(m,r,h,x,y,z,o={})=>k.cyl(m,r,h,x,y,z,{steps:1,...o,seg:o.seg||(r>4?26:14)}),lathe:(m,p,x,y,z,o={})=>k.lathe(m,p,x,y,z,{steps:2,...o}),at:(...a)=>lite(k.at(...a)),part:(...a)=>lite(k.part(...a))});
const KRAFT=['paper',{color:'#b98d5b'}],PINE=['wood',{color:'#c99e64'}],STEEL=['steel',{color:'#8f999e'}],DARK=['paint',{color:'#2f363b'}],YEL=['paint',{color:'#e8b021'}],BLUE=['paint',{color:'#2b5f92'}],GREEN=['paint',{color:'#2f7d53'}],RUB=['rubber',{color:'#1b1e20'}],GALV=['galv',{color:'#b9c1c4'}],RED=['paint',{color:'#c8322a'}],TEAL=['paint',{color:'#3f7f74'}];
/** A box with two dark hand holes and its weight on the front and the end. 0 is the middle of its bottom. */
const carton=(k,w,h,d,t,o={})=>{k.box(o.m||KRAFT,w,h,d,0,h/2,0,{r:.1});k.box(['paper',{color:'#d8c39a'}],2,.1,d,0,h+.03,0);for(const s of [-1,1]){k.box(DK,.1,1.1,3.6,s*(w/2+.02),h*.76,0);}const p=min(w*.7,h*1.5);k.print(P.bwLb(t),p,p*.524,0,h*.44,d/2+.08);if(o.end)k.print(P.bwLb(t),min(d*.8,h*1.5),min(d*.8,h*1.5)*.524,w/2+.08,h*.42,0,[0,PI/2,0])};
const pallet=(k,w=48,d=40)=>{for(const z of [-d/2+2,0,d/2-2])k.box(PINE,w,3.6,3,0,2.6,z);for(let i=0;i<6;i++)k.box(PINE,6,.8,d,-w/2+3+i*(w-6)/5,4.9,0);for(const x of [-w/2+3,0,w/2-3])k.box(PINE,6,.8,d,x,.4,0)};
const wheel=(k,r,w,x,y,z,o={})=>{k.cyl(RUB,r,w,x,y,z,{axis:'x',seg:22,bevel:r*.18,...o});k.cyl(['paint',{color:'#c9ced0'}],r*.55,w+.2,x,y,z,{axis:'x',seg:16,...o})};
/** A flat cart with a handle at its back, x along its length. */
const flatcart=(k,c=BLUE)=>{k.box(c,44,2.4,26,0,9.4,0,{r:.5});k.box(['rubber',{color:'#30363a'}],42,.3,24,0,10.7,0);for(const x of [-17,17])for(const z of [-9,9]){k.box(DARK,3,4,2.4,x,7,z);k.cyl(RUB,2.7,1.6,x,2.8,z,{axis:'z',seg:18,bevel:.4})}k.tube(STEEL,[[21,10,-11],[23,40,-11],[23,40,11],[21,10,11]],.75,{bend:4,seg:8})};
const impact=(k,c,worn)=>{const m=['paint',{color:c,rough:worn?.7:.35}];k.cyl(m,2.3,7.4,0,0,0,{axis:'z',seg:20,bevel:.6});k.cyl(DARK,1.9,2.6,0,0,4.6,{axis:'z',seg:18,bevel:.4});k.cyl(STEEL,.85,3,0,0,7,{axis:'z',seg:14});k.box(m,2,6.4,2.6,0,-4.4,-1.4,{r:.6,rot:[.14,0,0]});k.box(DARK,3.2,2.8,4.8,0,-8.6,-.8,{r:.5});k.box(DARK,.8,1.6,.8,0,-3,.5,{r:.2});if(worn)for(const [x,y,z] of [[2.1,.6,1],[2.2,-.3,-1.6],[-2.1,.8,.4]])k.box(['steel',{color:'#8a7a66'}],.3,.9,1.6,x,y,z);else k.cyl(['rubber',{color:'#1f8a5b'}],1.45,5,0,-4.4,-1.4,{rot:[.14,0,0],seg:14,bevel:.3})};
const motor=k=>{k.cyl(TEAL,8.2,19,0,14.4,0,{axis:'x',seg:28,bevel:1.4});for(let i=0;i<8;i++)k.ring(TEAL,8.4,.42,-7+i*2,14.4,0,{rot:[0,0,PI/2],thin:5,seg:26});k.cyl(DARK,7.4,2,-10,14.4,0,{axis:'x',seg:26,bevel:.5});k.cyl(STEEL,1.2,6,12,14.4,0,{axis:'x',seg:14});k.box(TEAL,17,4,15,0,5,0,{r:.5});k.box(TEAL,7,5,4,0,16,9.4,{r:.8});k.box(PINE,24,3,20,0,1.5,0);const t=k.at(0,18.6,11.7,[-.12,0,0]);t.box(['paint',{color:'#f4c92c'}],13.6,10.6,.2,0,0,0);t.print(P.bwMotorTag(),13,10,0,0,.14)};

G.bwShop=()=>{const R={show:{}};
 const g=Rig.gear(kit=>{const k=lite(kit),part=k.part,keep=(q,id)=>{q.group.userData.keep=true;if(id)R.show[id]=[...(R.show[id]||[]),q.group];return q};

  /* 1: four people, seen from the front, left to right */
  {const c=keep(k.at(-190,0,-70),'crew'),at=(x,z,t)=>{const q=c.at(x,0,z,[0,t,0]);return q},fr=(x,z,t,name,o,p)=>{const f=figure(c,name,{wear:['glasses','hat','muffs'],...o},p);f.at([x,z,t]);return f};
   const b=c.part('bwBin',-108,0,-14);b.box(GREEN,34,1.4,46,0,8,0);for(const s of [-1,1]){b.box(GREEN,34,30,1.2,0,22,s*22.6);b.box(GREEN,1.2,30,46,s*17,22,0)}for(const s of [-1,1])for(const z of [-18,18])b.box(DARK,3,8,3,s*13,4,z);for(let i=0;i<9;i++)b.cyl(GALV,3,7,5+(i%3)*4,12+(i/3|0)*3,-14+i*3.4,{seg:14,rot:[i,.4*i,.3]});
   fr(-148,-14,PI/2,'bwReach',{color:'#7a4a68',skin:'#e0b08c',hair:'#1c1612',cut:'bob',hat:'#f4f4ef'},pose({hip:[0,33.6,2],lean:1.12,nod:-.1,hL:[-4,30,33],hR:[6,28,35],fL:[-4,0,-4,-.1,.25],fR:[4,0,1,.1,0],eL:[-.6,.4,-.4],eR:[.6,.4,-.4]}));
   const l=c.part('bwLow',-34,0,-10);pallet(l,44,36);for(const [x,z] of [[-11,-9],[11,-9],[-11,9]])carton(l.at(x,5.4,z),20,11,16,'35 lb');
   fr(-62,18,.5,'bwTwist',{color:'#3f6b52',skin:'#a86f4a',hair:'#17110d',hat:'#f2c230'},pose({hip:[0,33,-3],lean:.85,twist:.95,side:-.1,hL:[2,25,19],hR:[17,23,9],fL:[-5.4,0,0,-.2,0],fR:[5.4,0,0,.2,0]}));carton(c.at(-44,20,36,[0,1.4,0]),18,11,13,'35 lb');
   const s=c.part('bwFrame',62,0,-22);for(const x of [-20,20]){s.box(BLUE,4,70,4,x,35,0);s.box(DARK,9,.8,12,x,.4,0)}for(const y of [28,48,68])s.box(BLUE,40,4,4,0,y,0);for(const x of [-20,20])for(const y of [28,48,68])s.cyl(['stainless',{color:'#d5b04a'}],1,1,x,y,2.6,{axis:'z',seg:6});
   fr(44,8,PI-.1,'bwShake',{color:'#5a5f66',skin:'#7d4e33',hair:'#120d0a',cut:'bun',hat:'#2b6cb0'},pose({lean:.06,hL:[-2,47,14],hR:[2.6,43,10],fL:[-5,0,4,-.2,0],fR:[5,0,-6,.3,0],eL:[-1,-.6,0],eR:[1,-.7,0]}));impact(c.at(42,50.6,-10,[0,PI,0]),'#c9722b',1);
   fr(142,0,-.35,'bwForce',{color:'#4b5a78',skin:'#5f3a26',hair:'#120d0a',hat:'#d8541f',size:1.04},pose({hip:[0,34,3],lean:-.2,nod:.12,hL:[-11,29.4,13.6],hR:[11,29.4,13.6],fL:[-5,0,4,-.2,0],fR:[5,0,-5,.25,0]}));{const q=c.at(137,27.6,14,[0,-.35,0]);q.group.scale.setScalar(.9);motor(q)}}

  /* 2: a box and how far away it is */
  {const q=keep(k.at(LIFT[0],0,LIFT[1]),'lift'),b=keep(q.part('bwBox'));R.box=b.group;carton(b,13,11,16,'30 lb');
   R.priya=figure(q,'bwMate',{color:'#8a4f3a',skin:'#a9714b',hair:'#17110d',cut:'tail',hat:'#f4f4ef'});R.priya.at([0,0,PI/2]);
   const v=keep(q.part('bwLever'));R.lever=v.group;const red=['paint',{color:'#d8261c',rough:.5}],nav=['paint',{color:'#12406b',rough:.5}];R.down=keep(v.at()).group;R.pull=keep(v.at()).group;const arrow=(to,m)=>{const e=lite(Rig.kit(to)),s=keep(e.at());s.cyl(m,1.1,1,0,-.5,0,{seg:14,bevel:0});const h=keep(e.at());h.lathe(m,[[0,0],[3,0,.2],[0,-5.4]].reverse().map(([r,y])=>[r,y]).reverse(),0,0,0,{seg:18});return[s.group,h.group]};R.dA=arrow(R.down,nav);R.pA=arrow(R.pull,red);
   const f=q.at();for(let i=0;i<=30;i+=5)f.box(['paint',{color:i%10?'#dfe3e4':'#e6b41e'}],.7,.2,i%10?9:14,i,.2,15);f.box(['paint',{color:'#dfe3e4'}],31,.2,.7,15,.2,15)}

  /* 3: a rack with one shelf that moves */
  {const q=keep(part('bwRack',SHELF[0],0,SHELF[1]),'shelf');for(const x of [15,41])for(const z of [-25,25]){q.box(BLUE,2.2,84,2.2,x,42,z);q.box(DARK,4,.6,4,x,.3,z)}for(const z of [-25,25])for(const y of [14,46,78])q.box(BLUE,26,1.6,1,28,y,z-.1);for(const x of [15,41])q.box(BLUE,2,2,50,x,82,0);
   const s=keep(q.at());R.shelf=s.group;for(const x of [15,41])s.box(['paint',{color:'#d9601f'}],2.4,3.4,50,x,-1.7,0);s.box(PINE,28,.8,49,28,-.1,0);const b=s.part('bwStored',21.4,.4,0);carton(b,12.6,11,16,'40 lb');carton(s.part('bwStored',34.4,.4,0),12.4,11,16,'40 lb');
   R.sam=figure(k,'bwMate',{color:'#3f6b52',skin:'#e0b08c',hair:'#6a4a2a',hat:'#f2c230'});keep({group:R.sam.man},'shelf');R.sam.at([SHELF[0]+4,SHELF[1],PI/2])
   const z=keep(q.at());R.zone=z.group;for(const [y,h] of [[34,20]]){z.box(['paint',{color:'#1b8a50',rough:.7}],1,h,1.4,45.4,y,25)}}

  /* 4: a table, boxes, and a cart somewhere */
  {const q=keep(k.at(LAY[0],0,LAY[1]),'layout'),t=q.part('bwTable',0,0,-34);t.box(PINE,70,2,26,0,29,0,{r:.3});for(const x of [-31,31])for(const z of [-10,10])t.box(DARK,2.6,28,2.6,x,14,z);t.box(DARK,60,2,1.6,0,10,-10);for(const x of [-24,24])carton(t.part('bwNext',x,30,0),16,11,13,'35 lb');
   const b=keep(q.part('bwNext'));R.next=b.group;carton(b,16,11,13,'35 lb');R.lena=figure(q,'bwMate',{color:'#4b5a78',skin:'#c9966f',hair:'#5a3a22',cut:'bob',hat:'#2b6cb0'})
   const f=keep(q.at(0,0,0));R.steps=f.group;const fp=['paint',{color:'#f2f3ee',rough:.8}];for(const [x,z,t] of [[-4,0,PI],[4,0,PI],[17,1,PI/2],[26,9,PI/2],[38,1,PI/2],[38,9,PI/2]]){const e=f.at(x,.2,z,[0,t,0]);e.box(fp,3.6,.2,6.4,0,0,1.6,{r:.02});e.box(fp,3,.2,3,0,0,-4,{r:.02})}}

  /* 5: the motor and the things near it */
  {const q=keep(k.at(MOT[0],0,MOT[1]),'motor'),h=keep(q.at(0,0,0));R.hand=h.group;const m=h.part('bwMotor',0,0,0);motor(m.at(0,1,6));R.motor=m.group;R.motor.userData.keep=true;
   const t=keep(h.part('bwHand',0,0,0));R.truck2=t.group;for(const s of [-1,1]){t.tube(RED,[[s*6.6,1.6,0],[s*6.6,46,0],[s*4.6,54,-5]],.85,{bend:4,seg:9});t.cyl(RUB,5,2.6,s*10.4,5,-4.4,{axis:'x',seg:24,bevel:.8});t.cyl(STEEL,2.6,2.9,s*10.4,5,-4.4,{axis:'x',seg:16})}t.cyl(STEEL,.6,20,0,5,-4.4,{axis:'x',seg:10});t.tube(RUB,[[-4.6,54,-5],[-4.4,56,-6],[4.4,56,-6],[4.6,54,-5]],1.1,{bend:1,seg:10});for(const y of [12,24,36,45])t.box(RED,13,1.6,1,0,y,0);t.box(STEEL,15,.5,9,0,.9,4.8,{r:.1});t.tube(['rubber',{color:'#d98a1c'}],[[-6.6,18,.6],[-9.6,17,10],[-8,17,17],[8,17,17],[9.6,17,10],[6.6,18,.6]],.5,{bend:3,seg:6}).userData.strap=1;
   const pg=q.part('bwBelt',74,0,-30);pg.cyl(DARK,1.2,62,0,31,0,{seg:12});pg.lathe(DARK,[[0,1.6],[9,1.2,.5],[10,0],[0,0]],0,0,0,{seg:24});pg.cyl(DARK,.7,16,0,58,0,{axis:'x',seg:10});const bl=['cloth',{color:'#23292e'}];pg.lathe(bl,[[7.4,8,.3],[7.9,0,.3],[7.2,0],[6.8,8]],0,46,4,{seg:30}).scale.set(1,1,.62);pg.box(STEEL,4,3.4,1,0,50,9,{r:.4});for(const s of [-1,1])pg.tube(bl,[[s*4,54,7.6],[s*3.4,59,1],[s*4,54,0]],.5,{bend:2,seg:6});pg.box(['paper',{color:'#ffffff'}],10.4,6,.2,0,37,3);pg.print(P.bwBeltTag(),10,5.7,0,37,3.16);
   const cr=q.part('bwCreep',44,0,22);for(let i=0;i<5;i++)cr.ring(['cloth',{color:i%2?'#d9a441':'#c79433'}],8-i*.25,.75,0,.8+i*1.3,0,{thin:7,seg:30});
   R.kofi=figure(q,'bwMate',{color:'#6b4a3a',skin:'#5f3a26',hair:'#120d0a',hat:'#d8541f',size:1.03})}

  /* 6: wood beams overhead */
  {const q=part('bwBeams',DRL[0],0,DRL[1]);for(let i=0;i<9;i++)q.box(['wood',{color:'#c49a62'}],1.6,9.4,150,-68+i*17,BEAM+4.7,-10);for(const z of [-84,64])q.box(['wood',{color:'#b98d55'}],146,10,3.2,0,BEAM+4.8,z);q.box(['osb',{color:'#a98a5e'}],150,.8,152,0,BEAM+9.9,-10);for(const x of [-70,70])for(const z of [-84,64]){q.box(PINE,5.4,BEAM,5.4,x,BEAM/2,z);q.box(DARK,9,.6,9,x,.3,z)}for(let i=0;i<5;i++)for(const z of [-46,-28])q.cyl(DK,.5,.2,-68+i*17,BEAM-.05,z,{seg:10});
   const d=keep(k.at(DRL[0],0,DRL[1]),'drill');R.noor=figure(d,'bwMate',{color:'#3d5a73',skin:'#c58b63',hair:'#17110d',cut:'bun',hat:'#f4f4ef',bare:1});R.noor.at([0,0,PI/2]);
   const dr=keep(d.part('bwDrill'));R.drill=dr.group;keep(dr.part('bwHold')).cyl(TEAL,2,7.4,0,0,0,{seg:20,bevel:.6});dr.cyl(DARK,1.2,2.4,0,4.9,0,{seg:16,bevel:.3});dr.box(TEAL,6.2,2.4,1.9,-3.8,-1.6,0,{r:.5});dr.box(DARK,2.8,4.6,3.2,-7.4,-1.8,0,{r:.5});const sb=keep(dr.at());R.bit=sb.group;sb.cyl(STEEL,.35,11,0,11.4,0,{seg:10});const ls=keep(dr.at());R.long=ls.group;ls.cyl(STEEL,.42,34,0,22,0,{seg:10});ls.sleeve(['plastic',{color:'#e8681c'}],1.1,22,.24,0,20,0,{seg:18});ls.cyl(STEEL,.35,6,0,41.6,0,{seg:10});
   const t=d.at(86,0,26);for(const x of [-26,26]){t.box(YEL,2.4,2.4,24,x,28,0);for(const z of [-10,10])t.box(YEL,2.2,28,2.2,x,14,z,{rot:[z>0?-.12:.12,0,0]})}t.box(['osb',{color:'#b3925f'}],66,.9,26,0,29.7,0);
   const sh=keep(t.part('bwShaft',-4,31.3,-7));R.spare=sh.group;sh.cyl(STEEL,.42,34,0,0,0,{axis:'x',seg:10});sh.sleeve(['plastic',{color:'#e8681c'}],1.1,22,.24,0,0,0,{axis:'x',seg:18});sh.cyl(DARK,.9,2,-17.6,0,0,{axis:'x',seg:12});
   const w=t.part('bwWrap',-18,30.2,6);for(const x of [0,7])w.lathe(['cloth',{color:'#2b5f92'}],[[2.2,3.4,.2],[2.4,0,.2],[2,0],[1.9,3.4]],x,0,0,{seg:22});
   const ra=t.part('bwRadio',18,30.2,5);ra.box(DARK,12,8,4.6,0,4,0,{r:.7});for(const s of [-1,1])ra.cyl(['paint',{color:'#8d979b'}],2.2,.4,s*3.2,3.8,2.4,{axis:'z',seg:20});ra.tube(DARK,[[-5,8,0],[-5,10.4,0],[5,10.4,0],[5,8,0]],.5,{bend:1,seg:6});
   const s=d.part('bwStep',44,0,-34,[0,-.5,0]);for(const u of [-1,1]){s.box(['aluminum'],1.4,36,2.6,u*9,17,-2,{rot:[-.2,0,0]});s.box(['aluminum'],1.2,34,1.6,u*8.6,16,-14,{rot:[.26,0,0]})}s.box(['aluminum'],18,1.2,7,0,11,1);s.box(['aluminum'],18,1.2,7,0,22,-2.4);s.box(RED,20,1.6,8,0,33.6,-6.6,{r:.4})}

  /* 7: the table along the wall */
  {const q=part('bwPeg',TAB[0],0,TAB[1]);q.box(PINE,116,2.6,30,0,34.7,0,{r:.3});for(const x of [-54,54])for(const z of [-12,12])q.box(PINE,3.6,33.4,3.6,x,16.7,z);q.box(PINE,104,3,3,0,10,-12);q.box(['osb',{color:'#c3b08c'}],112,42,1.2,0,64,-32.6);for(let i=0;i<7;i++){const x=-46+i*11;q.box(i%2?RED:BLUE,1.7,6,1.2,x,58,-31);q.box(STEEL,1,10,.6,x,66,-31)}for(let i=0;i<3;i++){q.ring(STEEL,3+i*.7,.7,34+i*8,70,-31,{rot:[PI/2,0,0],thin:6,seg:20})}
   const t=keep(k.at(TAB[0],36,TAB[1]),'tools'),stand=(e,p,x,z,w=9)=>{e.box(DARK,w,.5,3,x,.25,z);e.box(['paper',{color:'#ffffff'}],w+.4,w*.714+.4,.2,x,w*.36+.5,z,{rot:[-.16,0,0]});e.print(p,w,w*.714,x,w*.36+.52,z+.14,[-.16,0,0])};
   const a=keep(t.part('bwOld',-40,0,2));R.oldTool=a.group;impact(a.at(0,2.6,0,[0,0,1.52]),'#c9722b',1);stand(a,P.bwShake('10','#c8322a'),-1,10);
   const b=keep(t.part('bwNew',-14,0,2));R.newTool=b.group;impact(b.at(0,2.6,0,[0,0,1.52]),'#2f6fb0');stand(b,P.bwShake('5','#1b8a50'),-1,10);
   const c=t.part('bwTimer',10,0,4);c.cyl(['paint',{color:'#d8322a',rough:.35}],4.6,3,0,4.8,0,{axis:'z',seg:30,bevel:.5});c.print(P.bwTimer(),6,6,0,4.8,1.62);c.cyl(STEEL,.8,1.4,0,10,0,{seg:12});c.box(DARK,6,.6,3,0,.3,0);
   const e=t.part('bwGloves',32,0,3);for(const s of [0,1]){const h=e.at(-3+s*6.6,1.1,-1,[-PI/2,0,s?-.15:.12]);h.group.scale.setScalar(1.55);h.add(HAND(s?1:-1),['cloth',{color:'#39424b'}],0,0,0);h.cyl(['cloth',{color:'#c8322a'}],1.3,1.6,0,-.6,0,{seg:14})}stand(e,P.bwGlove(),-10.5,8,7.6);
   const f=t.part('bwTape',47,0,4);for(const y of [1,3])f.sleeve(RUB,3,1.9,1.4,y>1?.6:0,y,0,{seg:24});
   const mk=keep(t.at(-15,.2,7));R.mark=mk.group;const gn=['paint',{color:'#1b8a50',rough:.6}];for(const s of [-1,1]){mk.box(gn,20,.3,1,0,0,s*11);mk.box(gn,1,.3,22,s*10,0,0)}}

  /* 8 and 10: a bench with legs that move */
  {const q=keep(part('bwBench',BEN[0],0,BEN[1]),'bench');R.show.talk=[q.group];const X=30;for(const z of [-22,22])for(const x of [X-11,X+11]){q.box(DARK,3.4,20,3.4,x,10,z);q.box(DARK,5,.6,5,x,.3,z)}for(const z of [-22,22])q.box(DARK,24,2,2,X,6,z);
   const t=keep(q.at());R.top=t.group;t.box(PINE,32,2.4,58,X,-1.2,0,{r:.3});for(const z of [-22,22])for(const x of [X-11,X+11])t.box(STEEL,2.4,19.4,2.4,x,-12.1,z);
   const b=keep(t.part('bwBlower',24,0,0));R.blower=b.group;b.lathe(GALV,[[0,3.4],[7,3.4,.4],[7,-3.4,.4],[0,-3.4]],0,7.6,0,{axis:'z',seg:30});b.box(GALV,7,6,6.6,4.8,3.2,0);b.cyl(DARK,2.4,.5,0,7.6,3.6,{axis:'z',seg:18});for(let i=0;i<6;i++)b.cyl(STEEL,.4,.4,cos(i*1.05)*5.6,7.6+sin(i*1.05)*5.6,3.5,{axis:'z',seg:6});
   const w=keep(t.at(0,0,0));R.benchTool=w.group;impact(w.at(24,2.6,-14,[0,1.4,1.52]),'#c9722b',1);
   const e=keep(q.at());R.elbow=e.group;for(let i=0;i<9;i++)e.box(['paint',{color:'#1b8a50',rough:.6}],5,.5,.5,-22+i*9,0,18);
   R.ivan=figure(k,'bwPal',{color:'#5a5f66',skin:'#d9a27c',hair:'#6a4a2a',hat:'#2b6cb0',size:1.06});keep({group:R.ivan.man},'bench')
   R.omar=figure(k,'bwMate',{color:'#3f6b52',skin:'#8a5a3b',hair:'#17110d',hat:'#f2c230',bare:1});keep({group:R.omar.man},'talk')}

  /* 9: duct on the floor */
  {const q=keep(k.at(DUC[0],0,DUC[1]),'duct'),h=q.part('bwHorses',92,0,-20);for(const x of [-15,15]){h.box(PINE,3.4,3.4,38,x,26.4,0);for(const z of [-15,15])for(const s of [-1,1])h.box(PINE,1.6,27,3.2,x+s*3.4,12.8,z,{rot:[0,0,s*.2]})}
   for(const y of [0,5.5]){const e=q.part('bwLowTop',-72,y,-22);pallet(e,44,36)}const c=q.part('bwCard',38,0,40);c.box(KRAFT,54,.4,34,0,.3,0);c.box(['paper',{color:'#a97f50'}],.4,.1,34,3,.55,0);
   const p=keep(q.at(150,0,30));R.kneel=p.group;const pd=p.part('bwPads');for(const s of [-1,1]){pd.box(DARK,6.6,8.4,3,s*4.6-26,5,0,{r:1.2,rot:[-.35,0,0]});pd.box(['plastic',{color:'#39424b'}],5,6,1,s*4.6-26,5.6,1.8,{r:.4,rot:[-.35,0,0]})}const r=p.part('bwRoll',4,0,0);r.box(RED,20,1.6,30,0,3.6,0,{r:.7});for(const s of [-1,1]){r.box(['rubber',{color:'#23282b'}],7.6,2.4,10,s*5,5.4,7,{r:1});for(const z of [-12,12])r.cyl(RUB,1.5,1.2,s*8.4,1.5,z,{axis:'x',seg:14})}r.box(['rubber',{color:'#23282b'}],10,2.4,8,0,12,-10,{r:1});r.cyl(STEEL,1,7,0,8,-10,{seg:10});
   R.luis=figure(q,'bwMate',{color:'#8a4f3a',skin:'#a86f4a',hair:'#17110d',hat:'#f4f4ef'})}

  /* you, the lead */
  R.you=figure(k,'bwYou',{color:'#3d5a73',skin:'#c9966f',hair:'#2a1d14',cut:'tail',hat:'#ffffff'});keep({group:R.you.man});

  /* 11: the new wall and the boards */
  {const q=keep(k.at(),'yard'),s=q.part('bwStuds',WALL[0],0,-238);s.box(PINE,196,1.6,3.6,0,.8,0);s.box(PINE,196,3.2,3.6,0,96.4,0);for(let i=0;i<=12;i++)s.box(PINE,1.6,94,3.6,-97+i*16.17,48,0);s.box(['drywall',{color:'#d9d6cb'}],48,95,.7,-73,49,2.2);s.box(['paper',{color:'#ffffff'}],41,11.6,.3,36,76,2);s.print(P.bwNew(),40,10.8,36,76,2.24);
   for(const [n,t,x,z] of [['bwA','A',290,-120],['bwB','B',45,-64],['bwC','C',WALL[0],-160]]){const e=keep(q.part(n,x,0,z));(R.spot=R.spot||[]).push(e.group);e.box(['paint',{color:'#e6b41e'}],104,.24,3,0,.14,29);e.box(['paint',{color:'#e6b41e'}],104,.24,3,0,.14,-29);for(const s of [-1,1])e.box(['paint',{color:'#e6b41e'}],3,.24,58,s*51,.14,0);e.print(P.bwLetter(t),42,42,0,.5,0,[-PI/2,0,0])}
   const d=keep(q.part('bwStack'));R.stack=d.group;pallet(d,92,44);d.many(['drywall',{color:'#d6d1c2'}],form.box(96,.6,48,.03,1),Array.from({length:40},(_,i)=>[(i%5-2)*.12,5.8+i*.63,(i%3-1)*.14]));d.box(['paper',{color:'#fbfaf4'}],40,11.8,.1,0,19,24.3);d.print(P.bwDry(),39,11.3,0,19,24.42);
   const j=d.at(-52,0,0);j.box(['paint',{color:'#e8b021'}],14,26,24,-2,15,0,{r:1.4});j.box(DARK,8,8,20,-3,31,0,{r:1});j.cyl(RUB,4,7,-3,4,0,{axis:'z',seg:20});j.cyl(DARK,1.2,30,-16,38,0,{rot:[0,0,.75],seg:10});j.tube(DARK,[[-26,50,-6],[-28,47,-5],[-28,47,5],[-26,50,6]],1,{bend:2,seg:8});for(const z of [-10,10])j.box(DARK,92,2,6,50,3,z);
   R.tuan=figure(q,'bwMate',{color:'#4b5a78',skin:'#c58b63',hair:'#17110d',hat:'#f2c230'})}

  /* 12: the plan board, and the job it is about */
  {const q=keep(part('bwPlan',BOARD[0],0,BOARD[1],[-.03,0,0]),'plan');q.box(['aluminum'],100,68,1.6,0,54,-1,{r:.4});q.box(['paper',{color:'#f7f8f6'}],96,64,.3,0,54,.1);for(const s of [-1,1]){q.box(DARK,2,86,2,s*46,43,-2.4);q.box(DARK,2.4,2,30,s*46,1.4,-2)}q.box(['paper',{color:'#1c4e79'}],91,11,.1,0,79,.34);q.print(P.bwHeadline(),90,10.9,0,79,.44);
   for(const [n,a,b,c,x,y] of [['bwCard4','BACK BELTS','one for each person','#5b6b75',-24,64],['bwCard2','LIFT TABLE','under the pallet','#5b6b75',24,64],['bwCard5','POSTER','“Lift right!”','#5b6b75',-24,47.4],['bwCard1','ROLLERS','from truck to bench','#5b6b75',24,47.4],['bwCard3','TRADE JOBS','every 30 minutes','#5b6b75',0,30.8]]){const e=q.part(n,x,y,.5);e.box(['paper',{color:'#efe6b4'}],36.6,15,.12,.3,-.2,0);e.print(P.bwCard(a,b,c),36,14.8,0,0,.12);e.cyl(RED,.7,.5,0,6.9,.4,{axis:'z',seg:14})}
   const p=keep(k.at(PLAN[0],0,PLAN[1]),'plan'),w=keep(p.part('bwPumps'));R.pumps=w.group;pallet(w,44,40);R.pumpBox=[];for(let i=0;i<8;i++){const b=keep(w.at(i%2?11:-11,5.4+(i>>2)*12.2,((i>>1)%2?10:-10)));b.box(KRAFT,20.6,12,18.6,0,6,0,{r:.1});b.print(P.bwPump(),13,6.8,0,6,9.4);R.pumpBox.push(b.group)}
   const l=keep(p.part('bwTableUp'));R.lift=l.group;l.box(['paint',{color:'#e8781f'}],50,3,42,0,1.5,0,{r:.4});R.plate=keep(l.at()).group;const pl=lite(Rig.kit(R.plate));pl.box(['paint',{color:'#e8781f'}],50,2,42,0,1,0,{r:.4});R.arms=[0,1,2,3].map(i=>{const a=keep(l.at());a.box(DARK,1,2.4,2,0,0,0);return a.group});
   const c=keep(p.part('bwLine',0,0,0));R.line=c.group;for(const z of [-13,13]){c.box(STEEL,130,3.4,1.2,-24,28,z);for(const x of [-84,-24,34])c.box(DARK,2,27,2,x,13.5,z)}for(let i=0;i<32;i++)c.cyl(['galv',{color:'#cfd5d7'}],1,25,-86+i*4,29,0,{axis:'z',seg:10,bevel:0});R.slid=[0,1,2].map(i=>{const b=keep(c.at(0,30.1,0));b.box(KRAFT,20.6,12,18.6,0,6,0,{r:.1});b.print(P.bwPump(),13,6.8,0,6,9.4);return b.group});
   const t=p.part('bwTable',74,0,0);t.box(PINE,64,2.4,40,6,28.8,0,{r:.3});for(const x of [-20,32])for(const z of [-16,16])t.box(DARK,2.6,27.6,2.6,x,13.8,z);
   R.mei=figure(p,'bwMate',{color:'#7a4a68',skin:'#e0b08c',hair:'#1c1612',cut:'bob',hat:'#f4f4ef'});R.kai=figure(p,'bwPal',{color:'#3f6b52',skin:'#7d4e33',hair:'#120d0a',hat:'#d8541f'});const cb=keep(p.at());R.held=cb.group;cb.box(KRAFT,18.6,12,20.6,0,6,0,{r:.1});cb.print(P.bwPump(),13,6.8,0,6,10.4)}

  /* the truck in the door */
  {const q=part('bwTruck',400,0,ZB-4),wh=['paint',{color:'#d8dcda'}];q.box(wh,96,4,220,0,38,-112,{r:.4});for(const s of [-1,1])q.box(wh,3,92,220,s*46.5,84,-112,{r:.3});q.box(wh,96,4,220,0,130,-112,{r:.4});q.box(['paint',{color:'#8b9296'}],90,88,2,0,84,-216);q.box(DARK,96,6,4,0,33,-1,{r:.4});q.box(['steel',{color:'#9aa3a7'}],70,1.4,9,0,23,2,{r:.2});for(const s of [-1,1]){q.box(DARK,2,12,3,s*28,29,-1);q.box(['paint',{color:'#c8241b',rough:.3}],6,4,.8,s*42,33,1.3,{r:.2});for(const u of [0,1])q.cyl(RUB,16,9,s*(38-u*10),16,-46,{axis:'x',seg:30,bevel:1.4})}q.box(['wood',{color:'#8c6a42'}],90,.6,214,0,40.3,-112);for(let i=0;i<3;i++)carton(q.at(-26+i*24,40.6,-120-i*14),21,18,18,'30 lb')}
 });
 const S=g.userData;S.refs=R;

 /* what a student carries */
 const tool=(name,f)=>{const o=Rig.gear(kit=>f(lite(kit)));o.name=name;o.userData.part=name;o.userData.keep=true;g.add(o);return o};
 S.cart=tool('bwCart',k=>flatcart(k));
 S.duct=tool('bwDuct',k=>{const m=GALV,w=22,h=14,l=44;k.box(m,l,.5,w,0,.25,0);k.box(m,l,.5,w,0,h-.25,0);for(const s of [-1,1]){k.box(m,l,h,.5,0,h/2,s*(w/2-.25));for(const y of [0,1]){k.box(m,1.2,1.4,w+2,s*(l/2-.6),y?h:.6,0);k.box(m,1.2,h,1.2,s*(l/2-.6),h/2,(y?1:-1)*(w/2+.3))}}k.box(DK,.3,h-1.6,w-1.6,-l/2+4,h/2,0);k.box(DK,.3,h-1.6,w-1.6,l/2-4,h/2,0);for(const s of [-1,1])k.box(m,.8,h+.6,w+.6,s*7,h/2,0)});

 const now=S.now={show:[],dist:22,lever:0,shelf:8,bench:22,take:0,ride:0,shaft:0,quiet:0,mark:0,up:0,pads:0,help:0,roll:0,spots:0,raise:0,line:0,slide:0,swap:0,cartOn:0,ductOn:0,you:null,youPose:'stand'};
 const POSE={stand:STAND,talk:pose({hL:[-8,38,8],hR:[7,44,12],nod:.05}),chin:pose({hL:[-3,46,7],hR:[1.5,50,6.5]}),point:pose({hL:[-8.6,35.4,2.6],hR:[9,56,16],eR:[.8,-1,0]})};
 const kneel=pose({hip:[0,19.4,-4],lean:.62,nod:.1,hL:[-7,18,18],hR:[7,17,18],fL:[-4.4,6.8,-19,0,1.25],fR:[4.4,6.8,-19,0,1.25],kL:[-.1,-.35,1],kR:[.1,-.35,1]}),work=pose({lean:.12,hip:[0,35.6,-1],nod:.12,hL:[-6,41,14],hR:[6.4,42,13]});
 const drillUp=pose({nod:-.62,hR:[2,69.6,7],hL:[-3.4,70,8.6],eR:[1,.1,.2],eL:[-1,.1,.2],fL:[-5,0,4,-.2,0],fR:[5,0,-4,.25,0]}),drillLow=pose({nod:-.5,hR:[4.4,41,8.4],hL:[-2.2,54,9.4],eR:[1,-.6,-.6],eL:[-1,-.9,0],fL:[-5,0,4,-.2,0],fR:[5,0,-4,.25,0]});
 const seg=(t,a,b)=>clamp((t-a)/(b-a),0,1),sm=t=>t*t*(3-2*t);
 S.benchHands=()=>now.bench+8;S.elbowY=46.6;
 S.set=(v={})=>{Object.assign(now,v);const has=n=>now.show.includes(n),all=new Set;for(const n in R.show)for(const o of R.show[n])all.add(o);for(const o of all)o.visible=false;for(const n in R.show)if(has(n))for(const o of R.show[n])o.visible=true;
  R.you.at(now.you);R.you.pose(POSE[now.youPose]);S.cart.visible=!!now.cartOn;S.duct.visible=!!now.ductOn;
  if(has('lift')){const d=now.dist,y=34;R.priya.pose(hold(d,y+4,14,{nod:.1}));R.box.position.set(d,y,0);R.lever.visible=!!now.lever;const n=now.lever,w=9,p=min(46,9*d/10*1.35);R.down.position.set(d,y-1.5,10);R.dA[0].scale.y=w;R.dA[1].position.y=-w;const h=R.priya.now.hip;R.pull.position.set(h[2]-10,h[1]+p*.5+9,6);R.pA[0].scale.y=p;R.pA[1].position.y=-p}
  if(has('shelf')){R.shelf.position.y=now.shelf;R.sam.pose(hold(17.4,now.shelf+8,16,{nod:clamp((now.shelf-52)*-.012,-.4,0)+(now.shelf<24?.12:0)}))}
  if(has('layout')){const t=now.take,a=sm(seg(t,0,1)),b=sm(seg(t,1,2)),c=sm(seg(t,2,3)),d=sm(seg(t,3,4)),cx=now.cartAt||[64,-2];let x=0,z=0,turn=PI;turn=mix(PI,PI/2,b);x=mix(0,cx[0]-34,c);z=mix(0,cx[1],c);R.lena.at([x,z,turn]);const y0=36,y1=16.5,hy=mix(y0,mix(38,y1,d),a);const p=hold(mix(17,17.4,a),t>=4?36:hy,16);R.lena.pose(t>=4?STAND:p);const dir=[sin(turn),cos(turn)],D=mix(17,17.4,a);t>=4?R.next.position.set(cx[0]-14,10.9,cx[1]):R.next.position.set(x+dir[0]*D,mix(30,hy-5,a),z+dir[1]*D+(t<=0?-1.6:0));R.next.rotation.y=turn;R.steps.visible=t>1}
  if(has('motor')){const t=now.ride,tip=sm(seg(t,0,1))*.52,go=sm(seg(t,1,2)),on=t>0;R.truck2.position.set(0,0,0);if(!on){R.hand.rotation.set(0,0,0);R.hand.position.set(0,0,0);R.truck2.position.set(-52,0,0);R.truck2.rotation.set(0,0,0);R.motor.position.set(0,0,0);R.truck2.children.forEach(m=>{if(m.userData.strap)m.visible=false})}else{R.truck2.rotation.set(0,0,0);R.truck2.position.set(0,0,0);R.hand.rotation.set(-tip,PI/2,0,'YXZ');R.hand.position.set(go*150,sin(tip)*4.4+0,0);R.motor.position.set(0,0,0);R.truck2.children.forEach(m=>m.visible=true)}
   if(!on)R.kofi.at([-92,10,.5]).pose(POSE.stand);else{const h=56,hz=-6,y=h*cos(tip)+6*sin(tip)*-1+2,bx=go*150-(h*sin(tip)+6*cos(tip));R.kofi.at([bx-15,0,PI/2]).pose(pose({hL:[-5,y-1.4,11],hR:[5,y-1.4,11],lean:.06}))}}
  if(has('drill')){const l=!!now.shaft;R.noor.pose(l?drillLow:drillUp);R.drill.position.set(l?17.4:15.6,l?45.6:73,l?-3.4:-1);R.bit.visible=!l;R.long.visible=l;R.spare.visible=!l}
  if(has('tools')){R.mark.visible=!!now.mark;R.oldTool.position.x=now.quiet?-1000:-40;R.oldTool.visible=!now.quiet}
  if(has('bench')||has('talk')){const h=has('talk')?33:now.bench;R.top.position.y=h;R.elbow.visible=has('bench');R.elbow.position.y=S.elbowY;R.blower.visible=true;R.benchTool.visible=has('talk');if(has('bench')){const s=1.06;R.ivan.at([BEN[0],BEN[1],PI/2]).pose(hold(19.4/s,(h+8)/s,12,{nod:.16}))}if(has('talk')){R.omar.at([BEN[0]-6,BEN[1]+6,now.help?-.5:.1]).pose(pose({hL:[-3.4,44,9],hR:[1.4,43,8.4],nod:.28,eL:[-1,-.7,0],eR:[1,-.7,0]}))}}
  if(has('duct')){R.kneel.visible=!!now.pads;now.up?R.luis.at([92,8,PI]).pose(pose({lean:.1,nod:.14,hL:[-6,40,15],hR:[6,40,15]})):R.luis.at([-2,34,PI]).pose(kneel)}
  if(has('yard')){const t=now.roll,a=[330,-170],b=[45,-104],c=[WALL[0],-160],u=t<.5?sm(t*2):sm(t*2-1),p=t<.5?a:b,q=t<.5?b:c,x=mix(p[0],q[0],u),z=mix(p[1],q[1],u);R.stack.position.set(x,0,z);R.stack.rotation.y=PI;for(const s of R.spot)s.visible=!!now.spots;R.tuan.man.visible=t<1;if(t<1)R.tuan.at([x+102,z,-PI/2]).pose(pose({hL:[-5,45,12],hR:[5,45,12]}));else R.tuan.at([WALL[0]+80,-120,-.4]).pose(STAND)}
  if(has('plan')){const line=!!now.line,u=now.raise,y=u>0?3+sm(u)*17:0;R.pumps.visible=!line;R.pumps.position.y=u>0?y+2:0;R.lift.visible=!line&&u>0;R.plate.position.y=y;R.arms.forEach((a,i)=>{const s=i%2?1:-1,w=40,H=max(1,y-2),an=Math.atan2(H,w);a.scale.x=len(w,H);a.rotation.z=s*an;a.position.set(0,3+H/2,i<2?-16:16)});R.line.visible=line;R.slid.forEach((b,i)=>b.position.x=-72+i*34+now.slide*34);R.slid[2].visible=true;
   const left=[42,24,PI],bent=pose({hip:[0,26,-6],lean:1.0,nod:.05,hL:[-9,14,14],hR:[9,14,14],fL:[-6,0,0,-.3,0],fR:[6,0,0,.3,0],kL:[-.4,0,1],kR:[.4,0,1]});R.held.visible=!line&&!now.swap&&u<=0;R.held.position.set(32,10,0);R.held.rotation.y=PI/2*0;R.pumpBox.forEach(b=>b.visible=true);
   if(line){R.mei.at([88,34,PI]).pose(work);R.kai.at(null)}else if(u>0){R.mei.at([40,0,-PI/2]).pose(hold(17,y+30>34?36:34,16));R.kai.at(now.swap?[112,44,PI]:null)}else{R.mei.at([50,0,-PI/2]).pose(bent);R.kai.at(null)}}
  return S};
 S.set();return g};

/* ---------- the shop ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/** Low hills and a town far off. It covers half the way around and is mirrored for the rest. */
const skyline=()=>{const W=2048,H=512,[c,g]=canvas(W,H),r=rng(31),Y=d=>H-(d+6)/40.1*H,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.8)]);g.fillStyle=color;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*abs(sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,H);g.fill()};
 ridge(1.2,6.4,1.7,'#a9b7c4',25);ridge(.8,4.4,2.4,'#94a096',29);for(let i=0;i<110;i++){const x=r()*W,h=.8+r()*2.2,w=16+r()*44;g.fillStyle=['#b3b2ac','#a29f98','#c3bfb5','#8d9094'][r()*4|0];g.fillRect(x,Y(h),w,H)}
 {const h=g.createLinearGradient(0,Y(2.2),0,Y(-.3));h.addColorStop(0,'rgba(178,170,152,0)');h.addColorStop(1,'rgba(172,160,138,1)');g.fillStyle=h;g.fillRect(0,Y(2.2),W,H);g.fillStyle='#ac9f8a';g.fillRect(0,Y(-.3),W,H)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.bwHall=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#5b97c4',haze:'#c6d2d6',under:'#8f8672',skyline:skyline()}};root.scale.setScalar(1/12);
 L.uHub.value.set(F(-40),F(620),F(-80));L.uPool.value.set(60,160,.8);L.uDeep.value.set(100,460);L.uHaze.value.set('#aea591');
 const lamp=(i,x,y,z,color,k,fade)=>{L.uLp.value[i].set(F(x),F(y),F(z),fade);const c=new T.Color(color).multiplyScalar(k);L.uLc.value[i].set(c.r,c.g,c.b)};lamp(0,-500,215,-60,'#fff1d8',.9,.025);lamp(1,-230,215,-60,'#fff1d8',.9,.025);lamp(2,60,215,-60,'#fff1d8',.9,.025);lamp(3,350,215,-60,'#fff1d8',.9,.025);
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L),dirt={is:'soil',bev:0},con={is:'concrete',bev:.12},foot=(x,y)=>.74+.26*clamp(y/30,0,1);
 const X0=-640,X1=560,ZF=170,H=232;
 {const S=pile(11);for(let x=X0;x<X1;x+=120)for(let z=ZB;z<ZF;z+=107.5)S.box(x+.15,x+119.85,-8,0,z+.15,z+107.35,'#7c8380',{...con,vary:.04});for(const s of [-1,1])S.box(X0+30,X1-30,0,.12,62+s*2-2,62+s*2+0,'#d9a91f',{is:'coat',bev:0});
  S.box(-2200,2200,-12,-3,ZF,1600,'#8b8272',{is:'soil',bev:0,mottle:.35});S.box(-2200,2200,-12,-3,-1600,ZB-8,'#8d8677',{is:'soil',bev:0,mottle:.35});S.box(-6000,6000,-20,-12,-6000,6000,'#a7966f',dirt);piece('ground',null,S.mesh(mat))}
 /* back wall with a big door on the right */
 {const S=pile(5),D0=340,D1=460,DH=150;for(const [a,b] of [[X0,D0],[D1,X1]]){S.box(a,b,0,40,ZB-8,ZB,'#8b918f',{is:'paint',bev:0,shade:foot});S.box(a,b,40,42,ZB-8,ZB+.6,'#5d686d',{is:'coat',bev:.2});S.box(a,b,42,H,ZB-8,ZB-1,'#b4bdbd',{is:'coat',bev:0});for(let x=a+6;x<b-3;x+=12)S.box(x,x+3,42,H,ZB-1,ZB,'#bec7c6',{is:'coat',bev:.2})}S.box(D0,D1,DH,H,ZB-8,ZB-1,'#b4bdbd',{is:'coat',bev:0});
  for(const x of [D0,D1])S.box(x-4,x+4,0,DH+4,ZB,ZB+5,'#d9a91f',{is:'coat',bev:.3});S.box(D0-4,D1+4,DH,DH+18,ZB,ZB+18,'#7d898e',{is:'coat',bev:.6});
  for(let x=X0+2;x<=X1;x+=200)if(x<D0||x>D1)S.box(x-4,x+4,0,H,ZB,ZB+7,'#7d898e',{is:'coat',bev:.4});
  for(const x of [-300,-80,120]){S.box(x-46,x+46,150,196,ZB-.6,ZB+1.4,'#5b676d',{is:'coat',bev:.3});S.quad([x-42,154,ZB+1.6],[x+42,154,ZB+1.6],[x+42,192,ZB+1.6],[x-42,192,ZB+1.6],'#d3e4ee',{is:'glow',glow:.9});for(const u of [-14,14])S.box(x+u-1,x+u+1,154,192,ZB+1.4,ZB+2.4,'#5b676d',{is:'coat',bev:.1})}
  S.box(264,312,0,88,ZB,ZB+2,'#3f4c53',{is:'coat',bev:.2});S.box(268,308,1,84,ZB+1,ZB+3,'#7b8d96',{is:'coat',bev:.3});S.box(272,304,38,41,ZB+3,ZB+5.4,'#c3c9cc',{is:'metal',bev:.3});S.rod(248,44,ZB+5,3.2,17,'y','#b52a20',{is:'coat',seg:18,bevel:1.2});S.rod(248,54,ZB+5,1,3,'y','#1d2023',{seg:9});
  /* a fixed rack with cartons, and lockers */
  const r=S.r;for(const x of [-96,8])for(const b of [2,30])S.box(x,x+2.6,0,112,ZB+b,ZB+b+2.6,'#2b5f92',{is:'coat',bev:.1});for(const y of [12,46,80]){S.box(-96,10.6,y,y+3.4,ZB+2,ZB+4.4,'#d9601f',{is:'coat',bev:.1});S.box(-96,10.6,y,y+3.4,ZB+30,ZB+32.6,'#d9601f',{is:'coat',bev:.1});S.box(-94,9,y+3.4,y+4.2,ZB+2,ZB+32,'#b98d5b',{is:'woodX',bev:.1});for(let x=-92;x<-8;x+=21){const h=10+r()*9;S.box(x,x+19,y+4.2,y+4.2+h,ZB+6,ZB+28,['#b98d5b','#c39a68','#a97f50'][r()*3|0],{is:'paper',bev:.2,vary:.05})}}
  for(let i=0;i<5;i++){const x=-240+i*19;S.box(x,x+18.6,3,74,ZB+1,ZB+17,'#5d7482',{is:'coat',bev:.4});S.box(x+5,x+13,62,63,ZB+17,ZB+17.3,'#2e3a42',{is:'coat',bev:0});S.box(x+5,x+13,58,59,ZB+17,ZB+17.3,'#2e3a42',{is:'coat',bev:0});S.box(x+14,x+15.4,36,41,ZB+17,ZB+18.4,'#c3c9cc',{is:'metal',bev:.1})}
  piece('back',null,S.mesh(mat));const m=new T.Mesh(new T.PlaneGeometry(30,8.6),P.bwExit());m.position.set(288,97,ZB+2.4);root.add(m)}
 for(const [n,x,s] of [['left',X0,-1],['right',X1,1]]){const S=pile(7);S.box(x,x+s*8,-3,40,ZB-8,ZF,'#8b918f',{is:'paint',bev:0,shade:foot});S.box(x+s,x+s*8,40,H,ZB-8,ZF,'#b4bdbd',{is:'coat',bev:0});for(let z=ZB+4;z<ZF;z+=12)S.box(x,x+s,42,H,z,z+3,'#bec7c6',{is:'coat',bev:.1});piece(n,[min(x,x+s*8),max(x,x+s*8),0,H,ZB,ZF],S.mesh(mat))}
 {const S=pile(9);S.box(X0-10,X1+10,H,H+6,ZB-12,ZF+16,'#8d989c',{is:'coat',bev:.3});for(let x=X0+40;x<X1;x+=120)S.box(x-3,x+3,H-12,H,ZB,ZF,'#6d787d',{is:'coat',bev:.3});for(const x of [-500,-230,60,350])S.box(x-30,x+30,H-16,H-13.4,-66,-54,'#fff6e2',{is:'glow',glow:1,bev:.2});piece('roof',[X0-10,X1+10,H-20,H+6,ZB-12,ZF+16],S.mesh(mat))}
 {const B=pile(17),shop=(x0,x1,z0,z1,h,c)=>{B.box(x0,x1,-6,h,z0,z1,c,{is:'paint',bev:.5});B.box(x0-4,x1+4,h,h+6,z0-4,z1+4,'#d5d3cb',{is:'coat',bev:.4});for(let y=44;y<h-40;y+=100)for(let x=x0+26;x<x1-60;x+=92)B.box(x,x+54,y,y+50,z1-.4,z1+1,'#26333c',{is:'plastic',rough:.2,bev:.1})};shop(40,640,-1500,-1100,260,'#b0705a');shop(760,1300,-1500,-1000,220,'#c2ac88');piece('neighbors',null,B.mesh(mat))}
 return Pl};
})();
