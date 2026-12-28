/* Rig gear: a shop with a pipe rack by the truck door, and a corner with a board and a table where the crew meets. A pipe has just come off the rack. For course/play/lead-learn.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.llShop(), S=g.userData;
   +z faces you. The back wall is at z -160. The meeting corner runs from x -345 to -92, the shop from -84 to 345. The rack stands on the left wall of the shop, its arms point to the right. The front is cut away.
   S.set({...})   leave out what does not change
     top       what lies on the top arms: 'edge' one pipe is right at the end, 'safe' it is back        fallen  1 two pipes lie on the floor
     stops     the ends of the top arms: 'none' bare, 'red' the loose kind is on, 'fold' the new kind that folds       fold  0 up, 1 folded down
     bucket    1 the loose stops lie in the bucket       wet  0..1 how much of the wet wheel tracks is left       tape  1 cones and tape       tents  1 numbered markers
     ideas     1 four ideas on a bench       truck  [x,z] of its front axle, or null      driver  1 somebody drives it      lift  how high the forks are      bundle  null, 'forks' or 'arms'
     board     null cases why work prize rate early note      stamps  0..4 how many of the case cards have their answer       placed  0..5 how many cards are in the chain       root  1 the last one is marked
     card      1 the case card is in its place      crossed  1 three of the four prizes are crossed out       marks  2..12 how many people are marked      told  0..3 cards in the box
     aid       1 first aid things on the table      logged  1 the log lies beside them       people    {amina:[x,z,turn,pose,y],tomasz,kofi}
   S.card S.box    what a student can carry, in feet          S.spots S.homes          Rig.places.llShop   the building around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const WALL=-160,PIN=58,BX=-200,BY=68,BZ=WALL+4,TX=-200,TZ=-78,TOP=88,TIP=-33,PZ=-90,CLK=-283,CAB=-118;

/* ---------- prints ---------- */
const INK='#14181b',font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.textBaseline='alphabetic';g.textAlign='left';draw(g,W,H);g.textAlign='left';g.textBaseline='alphabetic'},o);
const lines=(g,list,x,y,step)=>{for(const t of list){g.fillText(t,x,y);y+=step}};
const fitText=(g,t,x,y,max,px,w=900)=>{do{font(g,px,w);px-=2}while(g.measureText(t).width>max&&px>10);g.fillText(t,x,y)};
const label=(t,bg='#f4f2ea',c=INK,W=420,H=130)=>page(W,H,(g,w,h)=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';fitText(g,t,w/2,h/2+4,w-30,h*.66)},bg);
const cross=(g,x,y,s,c='#c8241b',k=.24)=>{g.strokeStyle=c;g.lineWidth=s*k;g.lineCap='round';g.beginPath();g.moveTo(x-s*.42,y-s*.42);g.lineTo(x+s*.42,y+s*.42);g.moveTo(x+s*.42,y-s*.42);g.lineTo(x-s*.42,y+s*.42);g.stroke();g.lineCap='butt'};
const tick=(g,x,y,s,c='#1f7a4c')=>{g.strokeStyle=c;g.lineWidth=s*.24;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(x-s*.5,y);g.lineTo(x-s*.12,y+s*.42);g.lineTo(x+s*.55,y-s*.45);g.stroke();g.lineCap='butt'};
/* four things that happened: what it is, one line, and the answer */
const CASE=[['llCasePipe','A PIPE FALLS',['It hits nobody.'],'NO CALL','#5b666c'],['llCaseHeart','HEART ATTACK',['At work. The worker','dies the same day.'],'8 HOURS','#c8241b'],['llCaseHosp','BROKEN LEG',['Falls off a truck. Goes to','the hospital for surgery.'],'24 HOURS','#c26a12'],['llCaseWatch','BUMP ON THE HEAD',['One night in the hospital,','only to be watched.'],'NO CALL','#5b666c']];
P.llCase=i=>page(960,500,(g,w,h)=>{const [,t,l]=CASE[i];g.fillStyle='#1d4c66';g.fillRect(0,0,w,136);g.fillStyle='#fff';g.textAlign='left';fitText(g,t,34,100,w-68,88);g.fillStyle=INK;font(g,66,700);lines(g,l,34,232,84);g.strokeStyle='#1d4c66';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8)},'#ffffff');
P.llStamp=i=>page(560,150,(g,w,h)=>{g.fillStyle='#fff';g.textAlign='center';fitText(g,CASE[i][3],w/2,112,w-40,104)},CASE[i][4]);
P.llHead=(a,b)=>page(1100,100,(g,w)=>{g.fillStyle='#fff';g.textAlign='center';if(b){fitText(g,a,w*.25,70,w*.46,54);fitText(g,b,w*.75,70,w*.46,54)}else fitText(g,a,w/2,72,w-60,58)},'#1d4c66');
/* the chain of whys, the last thing that happened first */
const WHY=[['It rolled off','the end of the arm.'],['The stop was not','on the arm.'],['We take it off','for every truck.'],['With the stop on,','the load does not fit.'],['New, bigger loads.','Nobody checked the rack.']];
P.llWhy=i=>page(1040,180,(g,w,h)=>{g.fillStyle='#d9962a';g.fillRect(0,0,20,h);g.fillStyle=INK;fitText(g,WHY[i][0],46,76,w-70,70,800);fitText(g,WHY[i][1],46,152,w-70,70,800)},'#ffffff');
P.llSlot=(t,h=180)=>page(1040,h,(g,w,H)=>{g.strokeStyle='#a39d8c';g.lineWidth=8;g.setLineDash([26,18]);g.strokeRect(10,10,w-20,H-20);g.setLineDash([]);g.fillStyle='#837d6d';g.textAlign='center';font(g,84,900);g.fillText(t,w/2,H/2+30)},'#dedacb');
P.llRoot=()=>page(520,180,(g,w,h)=>{g.fillStyle='#fff';g.textAlign='center';fitText(g,'FIX THIS',w/2-30,122,w-120,96);g.beginPath();g.moveTo(w-16,h/2);g.lineTo(w-76,h/2-46);g.lineTo(w-76,h/2+46);g.fill()},'#1f7a4c');
/* what goes on the board for the crew */
const NOTE=[['WHAT HAPPENED','Tuesday, 9:40: a pipe fell.','#1d4c66'],['WHY','The stop was off.','#a9601a'],['WHAT WE CHANGED','Stops that fold and stay on.','#1f7a4c'],['WHAT YOU DO NOW','Stop down? Tell Kofi.','#6b3f86'],['WHO TO BLAME','The driver.','#8c2b22']];
P.llNote=i=>page(1040,200,(g,w,h)=>{const [a,b,c]=NOTE[i];g.fillStyle=c;g.fillRect(0,0,w,96);g.fillStyle='#fff';fitText(g,a,30,74,w-60,72);g.fillStyle=INK;fitText(g,b,30,170,w-60,64,700)},'#ffffff');
/* work or not */
const JOB=[['Strap snaps back at work.','It hits an eye.'],['Slips on the wet','shop floor.'],['Burns a lip on','their own lunch.'],['Drives into work. Crashes','in our parking lot.']];
const two=(a,b,c)=>page(960,210,(g,w,h)=>{g.strokeStyle=c;g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);g.fillStyle=INK;g.textAlign='center';fitText(g,a,w/2,90,w-50,70,800);fitText(g,b,w/2,172,w-50,70,800)},'#ffffff');
P.llJob=i=>two(...JOB[i],i<2?'#1f7a4c':'#7b868c');P.llBack=()=>two('Bad back from football. Lifts a','box here. Cannot work for 2 days.','#c26a12');
P.llWork=()=>page(1100,500,(g,w,h)=>{g.fillStyle='#cfe3cf';g.fillRect(10,0,530,350);g.fillStyle='#d9dcdc';g.fillRect(560,0,530,350);g.fillStyle='#efdcae';g.fillRect(10,366,1080,126);g.fillStyle=INK;g.textAlign='center';fitText(g,'PARTLY',140,450,220,58)},'#f1eee4');
/* four prizes */
const PRIZE=[['llPrizeZero',['ZERO INJURIES','THIS MONTH?'],'$50 for everybody','#2c6f9b'],['llPrizeTell',['TELL US ABOUT','A DANGER'],'We fix it. Lunch is on us.','#1f7a4c'],['llPrizeLose',['GOT HURT?'],'Your crew loses its bonus.','#8c2b22'],['llPrizeDays',['200 DAYS','WITHOUT A REPORT'],'Keep it up: jackets for all!','#6b3f86']];
P.llPrize=i=>page(1000,520,(g,w,h)=>{const [,l,s,c]=PRIZE[i];g.fillStyle=c;g.fillRect(0,0,w,330);g.fillStyle='#fff';g.textAlign='center';if(l.length>1){fitText(g,l[0],w/2,140,w-60,116);fitText(g,l[1],w/2,272,w-60,116)}else fitText(g,l[0],w/2,212,w-60,130);g.fillStyle=INK;fitText(g,s,w/2,446,w-60,72,800)},'#ffffff');
P.llOut=()=>Rig.print(500,260,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#d3261c';g.lineWidth=26;g.lineCap='round';g.beginPath();g.moveTo(40,30);g.lineTo(w-40,h-30);g.moveTo(w-40,30);g.lineTo(40,h-30);g.stroke()},{transparent:true,roughness:.7});
/* a hundred people in five groups of twenty */
const spot=(b,i)=>[-43.4+b*21.7-6.6+(i%4)*4.4,13.2-(i/4|0)*6.7],man=(g,x,y,s,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y-s*.5,s*.36,0,7);g.fill();g.beginPath();g.moveTo(x-s*.62,y+s*.95);g.quadraticCurveTo(x-s*.62,y-.02*s,x,y-.02*s);g.quadraticCurveTo(x+s*.62,y-.02*s,x+s*.62,y+s*.95);g.fill()};
P.llCrowd=()=>page(1100,500,(g,w,h)=>{const X=x=>(x+55)*10,Y=y=>(21-y)*10;for(let b=0;b<5;b++){const x=X(-43.4+b*21.7);g.fillStyle=b<2?'#cfe0ea':'#e4e1d5';g.fillRect(x-101,14,202,380);for(let i=0;i<20;i++){const [a,c]=spot(b,i);man(g,X(a),Y(c),24,b<2?'#1d4c66':'#8f9a9f')}}g.fillStyle='#1d4c66';g.textAlign='center';fitText(g,'YOUR SHOP: 40 PEOPLE',X(-32.5),452,410,42);g.fillStyle='#5b666c';fitText(g,'60 MORE, WITH THE SAME LUCK',X(21.7),452,600,42)},'#f1eee4');
P.llHurt=()=>page(130,130,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);g.fillStyle='#e0601a';g.fillRect(8,8,w-16,w-16);man(g,w/2,w/2,46,'#fff')},'#e0601a');
P.llEarly=()=>page(1100,500,(g,w,h)=>{const pan=(x,c,t,rows)=>{g.fillStyle='#fff';g.fillRect(x,14,530,472);g.fillStyle=c;g.fillRect(x,14,530,96);g.fillStyle='#fff';g.textAlign='center';fitText(g,t,x+265,84,490,60);rows.forEach(([n,a],i)=>{const y=236+i*118;g.fillStyle=c;g.textAlign='right';font(g,104,900);g.fillText(n,x+180,y);g.fillStyle=INK;g.textAlign='left';fitText(g,a,x+204,y-20,312,46,800)})};pan(10,'#7b4a3a','LOOKS BACK',[['2','cases last year'],['5.0','for 100 people']]);pan(560,'#1f7a4c','LOOKS AHEAD',[['9','near misses told'],['8','fixed on time'],['1','still open']])},'#d9d5c8');
/* labels in the shop */
P.llBucket=()=>label('STOPS','#f2d21f',INK,300,120);P.llRackSign=()=>page(640,300,(g,w)=>{g.fillStyle=INK;g.textAlign='center';fitText(g,'MOST ON ONE ARM',w/2,96,w-50,64);font(g,130,900);g.fillText('1,200 lb',w/2,238)},'#f2c230');
P.llTent=i=>label(String(i),'#f2d21f',INK,160,150);
P.llCareful=()=>page(420,520,(g,w)=>{g.fillStyle=INK;g.textAlign='center';font(g,96,900);lines(g,['BE','MORE','CAREFUL!'].map(t=>t),w/2,170,0);g.fillStyle='#f2b81f';g.fillRect(0,0,w,520);g.fillStyle=INK;fitText(g,'BE MORE',w/2,190,w-50,110);fitText(g,'CAREFUL!',w/2,320,w-50,110);g.fillRect(24,380,w-48,10);g.fillRect(24,96,w-48,10)},'#f2b81f');
P.llLetter=()=>page(420,520,(g,w)=>{g.fillStyle='#8c2b22';g.fillRect(0,0,w,110);g.fillStyle='#fff';g.textAlign='center';fitText(g,'WARNING',w/2,80,w-50,84);g.fillStyle=INK;font(g,46,800);g.textAlign='left';lines(g,['To: Tomasz','You did not','pay attention.'],30,190,62);g.fillStyle='#b9b3a4';for(const y of [380,420,460])g.fillRect(30,y,w-60,8)},'#ffffff');
P.llPut=()=>page(300,200,(g,w)=>{g.fillStyle=INK;g.textAlign='center';fitText(g,'PUT ME',w/2,86,w-30,70);fitText(g,'BACK',w/2,160,w-30,70)},'#ffffff');
P.llWhat=(a,b)=>page(600,200,(g,w)=>{g.fillStyle=INK;g.textAlign='center';fitText(g,a,w/2,86,w-30,72);fitText(g,b,w/2,164,w-30,72)},'#ffffff');
P.llTell=()=>page(560,420,(g,w)=>{g.fillStyle='#fff';g.textAlign='center';fitText(g,'TELL US',w/2,150,w-40,128);font(g,50,800);lines(g,['What almost','happened?'],w/2,240,62);g.fillRect(40,360,w-80,8)},'#1f7a4c');
P.llSlip=()=>page(300,200,(g,w)=>{g.fillStyle='#1f7a4c';g.fillRect(0,0,w,50);g.fillStyle='#8f9a9f';for(const y of [80,116,152])g.fillRect(24,y,w-60-(y>120?70:0),12)},'#ffffff');
P.llTime=()=>page(420,200,(g,w)=>{g.fillStyle='#9fe8b4';g.textAlign='center';font(g,140,900);g.fillText('6:58',w/2,150)},'#12241a');
P.llBreak=()=>label('BREAK ROOM','#1d4c66','#fff',640,140);P.llOffice=()=>label('SHOP LEAD','#ffffff',INK,420,120);
P.llAidTag=(a,b)=>page(560,230,(g,w)=>{g.fillStyle=INK;g.textAlign='center';fitText(g,a,w/2,96,w-30,76);fitText(g,b,w/2,180,w-30,62,800)},'#d9d6cb',{roughness:1});
P.llLog=()=>page(760,520,(g,w,h)=>{g.fillStyle='#1d4c66';g.fillRect(0,0,w,104);g.fillStyle='#fff';fitText(g,'INJURY LOG',30,78,w-60,72);g.fillStyle=INK;font(g,46,800);lines(g,['A. Yusuf','Wrist, jumped back','Brace with stiff bars'],30,180,66);g.strokeStyle='#8f9a9f';g.lineWidth=4;for(const y of [340,390,440,490]){g.beginPath();g.moveTo(30,y);g.lineTo(w-30,y);g.stroke()}g.fillStyle='#c26a12';g.fillRect(30,346,w-60,72);g.fillStyle='#fff';fitText(g,'MORE THAN FIRST AID',50,400,w-100,54)},'#ffffff');

const N=o=>Object.assign(Rig.PARTS,o);
N({llHang:['Pipe at the end of the arm','Nothing holds it there.'],llPipes:['Pipes on the floor','They have come to rest.'],llTruck:['Forklift','Forks on the floor, power off.'],llLow:['Pipes on the lower arms','Each arm has a red stop at its end.'],llBare:['End of the top arm','There is a slot for a stop, and no stop in it.'],llBucket:['Bucket with loose stops','Two red steel stops. They belong on the top arms.'],llTracks:['Wet wheel tracks','They show how close the forklift came to the rack.'],llRackSign:['Sign on the rack','How much one arm may carry.'],llTape:['Cones and tape','Keep out.'],llTents:['Numbered markers','Each one belongs to a photo.'],llRack:['Pipe rack','Two steel posts with arms.'],llBundle:['Bundle of pipes','Strapped together.'],llDoor:['Truck door','It rains outside.'],
 llFoldTop:['Folding stop','It tips down for the load, and a spring lifts it again.'],llPoster:['Sign: be more careful','It hangs next to the rack.'],llLetter:['Warning letter','For the driver.'],llChain:['Red stop on a chain','It cannot get lost, but somebody has to put it in.'],llFold:['Folding stop','It is fixed to the arm. A spring lifts it.'],llBenchTop:['Bench','Four ideas lie on it.'],
 llCasePipe:['Card: a pipe falls','It hits nobody.'],llCaseHeart:['Card: heart attack','The worker dies the same day.'],llCaseHosp:['Card: broken leg','In the hospital for surgery.'],llCaseWatch:['Card: bump on the head','One night in the hospital, only to be watched.'],llBoard:['Board','Where the crew meets.'],
 llWhy1:['It rolled off the end of the arm','A card with one reason.'],llWhy2:['The stop was not on the arm','A card with one reason.'],llWhy3:['We take it off for every truck','A card with one reason.'],llWhy4:['With the stop on, the load does not fit','A card with one reason.'],llWhy5:['New, bigger loads. Nobody checked the rack','A card with one reason.'],llRoot:['Fix this','The reason that somebody can fix for good.'],
 llNote1:['What happened','One strip for the board.'],llNote2:['Why','One strip for the board.'],llNote3:['What we changed','One strip for the board.'],llNote4:['What you do now','One strip for the board.'],llNote5:['Who to blame','One strip for the board.'],
 llCard:['Card: bad back','It started with football. A box at work made it worse.'],llWorkSide:['Counts as work','Something at work caused it or made it clearly worse.'],
 llPrizeZero:['Prize for zero injuries','$50 for everybody.'],llPrizeTell:['Prize for telling','Lunch for the crew when a danger gets fixed.'],llPrizeLose:['Bonus that you lose','One injury, and it is gone.'],llPrizeDays:['Jackets for 200 days','200 days without a report.'],
 llCrowd:['A hundred people','Five groups of 20. The first two are your shop.'],llEarly:['Two kinds of numbers','One side looks back, the other looks ahead.'],
 llWrap:['Elastic wrap','Soft and stretchy.'],llCold:['Cold pack','For the swelling.'],llPills:['Pain pills from the store','Taken at the dose on the bottle.'],llBrace:['Brace with stiff bars','The bars keep the wrist from bending.'],llLogPage:['Injury log','One line for each case.'],llTable:['Table','For the crew.'],
 llBox:['Box for near misses','Short cards and a pencil.'],llClock:['Time clock','Everybody stops here twice a day.'],llCabinet:['Your cabinet','It has a lock.'],llShelf:['High shelf','Old binders and paint.'],
 llAmina:['Amina','Hard hat, glasses and vest.'],llTomasz:['Tomasz','Drives the forklift.'],llKofi:['Kofi','Keeps the shop running.']});

/* ---------- people. 0 is the top of the neck, the eyes are at y 5.25, +z is forward ---------- */
const DK=['plastic',{color:'#17191c',rough:.35}];
const IT={
 glasses(k){const z=.3;k.lathe(['glass',{color:'#cfe9f0',clear:.15,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,z,{from:-1.5,arc:3,seg:32});k.lathe(DK,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,z,{from:-1.52,arc:3.04,seg:32})},
 hat(k,color){const m=['gloss',{color,rough:.3}],a=p=>k.lathe(m,p,0,0,-.3,{seg:28}).scale.set(1,1,1.16);a([[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1],[4.1,9.9,1.2],[2.3,11.9,1.2],[0,12.4]]);a([[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]]);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.08})}};
/** Skin peeled off a figure, cut clean along planes [nx,ny,nz,d] that keep n·p+d>0, and a little fatter. */
const peel=(body,mats,planes,grow)=>{const pos=[],nor=[],uv=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),m=new T.Matrix4(),nm=new T.Matrix3();
 body.traverse(o=>{if(!o.isMesh||!mats.includes(o.material))return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);
  for(let i=0;i<(ix?ix.count:p.count);i+=3){let f=[0,1,2].map(j=>{const v=ix?ix.getX(i+j):i+j;return{p:V().fromBufferAttribute(p,v).applyMatrix4(m),n:V().fromBufferAttribute(q,v).applyMatrix3(nm).normalize()}});
   for(const [a,b,c,d] of planes){const h=x=>x.p.x*a+x.p.y*b+x.p.z*c+d,out=[];f.forEach((x,j)=>{const y=f[(j+1)%f.length],s=h(x),t=h(y);if(s>=0)out.push(x);if(s>=0!==t>=0){const u=s/(s-t);out.push({p:x.p.clone().lerp(y.p,u),n:x.n.clone().lerp(y.n,u).normalize()})}});f=out;if(f.length<3)break}
   for(let j=1;j<f.length-1;j++)for(const x of [f[0],f[j],f[j+1]]){pos.push(x.p.x+x.n.x*grow,x.p.y+x.n.y*grow,x.p.z+x.n.z*grow);nor.push(x.n.x,x.n.y,x.n.z);uv.push(x.p.x/12,x.p.y/12)}}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};
/** A worker in a vest with a hat and glasses. */
const figure=(name,o)=>{
 const man=new T.Group(),R={body:{}};if(name){man.name=name;man.userData.part=name}man.userData.keep=true;const low=o.sit?-16:0;
 for(const p of o.poses){const b=G.person({color:o.color,pants:o.pants||'#39434d',skin:o.skin,hair:o.hair||'#2f251d',cut:o.cut||'short',sit:!!o.sit,pose:p,look:p==='table'&&!o.sit?[0,.2]:[0,0],fine:o.fine||.5});
  const cloth=[Rig.skin('cloth',{color:o.color})],box=(y0,y1)=>[[1,0,0,7.1],[-1,0,0,7.1],[0,0,-1,6.2],[0,1,0,-y0-low],[0,-1,0,y1+low]];
  const v=Rig.gear(k=>{k.add(peel(b,cloth,box(38.4,56.6),.22),['cloth',{color:o.vest||'#ff6a13',rough:.75}],0,0,0);for(const [a,c] of [[40,42.2],[46.6,48.8]])k.add(peel(b,cloth,box(a,c),.36),['cloth',{color:'#e9edcf',rough:.45}],0,0,0);if(p==='table'&&!o.sit){const c=k.at(0,47.5,16.4,[-.95,0,0]);c.box(['wood',{color:'#9a6b3c'}],10,13,.4,0,0,0,{r:.15});c.box(['paper',{color:'#f4f2ea'}],8.8,11,.12,0,-.4,.28,{r:.02});c.box('steel',4,1,.5,0,6,.4,{r:.15})}});
  const q=new T.Group();q.userData.keep=true;q.add(b,v);man.add(q);R.body[p]=q}
 man.add(Rig.gear(k=>{const h=k.at(0,PIN+low,-.1);h.group.userData.keep=true;R.head=h.group;IT.glasses(h);IT.hat(h,o.hat||'#f2b81f')}));
 R.man=man;R.dress=pose=>{for(const p in R.body)R.body[p].visible=p===pose;R.head.rotation.x=pose==='table'&&!o.sit?.2:0};R.dress(o.poses[0]);return R};

/* ---------- pieces ---------- */
const RED=['paint',{color:'#cc2b20',rough:.35}],GREEN=['paint',{color:'#2c9a54',rough:.38}],DARK=['paint',{color:'#2c3338'}],BLUE=['paint',{color:'#2f62a0',rough:.42}],ORG=['paint',{color:'#e07b1c',rough:.42}],YEL=['paint',{color:'#f0b21c',rough:.45}],PINE=['wood',{color:'#c49a62'}],GAL=['galv',{color:'#c4ccd0'}],RUB=['rubber',{color:'#1b1f22'}],CREAM=['paint',{color:'#e6e4da'}],GREY=['paint',{color:'#7f8c92',rough:.45}];
/** The same kit with fewer triangles: a small rounding gets a plain box, a larger one a single step. */
const lite=k=>({...k,box:(m,w,h,d,x,y,z,o={})=>(o.r??0)<=.3?k.add(new T.BoxGeometry(w,h,d),m,x,y,z,o.rot):k.box(m,w,h,d,x,y,z,{...o,s:o.s?2:1}),cyl:(m,r,h,x,y,z,o={})=>k.cyl(m,r,h,x,y,z,{steps:1,...o,seg:o.seg||(r>4?28:16)}),lathe:(m,p,x,y,z,o={})=>k.lathe(m,p,x,y,z,{steps:2,...o}),at:(...a)=>lite(k.at(...a)),part:(...a)=>lite(k.part(...a))});
const wheel=(k,x,y,z,r,w,s)=>{const q=k.at(x,y,z,[s*PI/2,0,0]);q.lathe(RUB,[[r*.6,w/2],[r*.93,w/2,.7],[r,w*.36,.6],[r,-w*.36,.6],[r*.93,-w/2,.7],[r*.6,-w/2]],0,0,0,{seg:28});q.lathe(CREAM,[[0,w*.3],[r*.24,w*.34,.3],[r*.28,w*.1],[r*.5,w*.14],[r*.61,w*.48,.2],[r*.61,-w*.4],[0,-w*.4]],0,0,0,{seg:22})};
const R0=2.25,pipe=(q,x,y,z=PZ,t=0,len=112)=>q.sleeve(GAL,R0,len,.32,x,y,z,{rot:[PI/2,0,t],seg:18});
/** The wheels of the truck went along here: through the door, a turn, then straight at the rack. */
const WAY=[[272,-172],[266,-134],[240,-104],[200,-91],[150,PZ],[90,PZ],[40,PZ],[-2,PZ]];

G.llShop=()=>{const R={why:[],note:[],stamp:[],hurt:[],wet:[],slip:[],out:[],stopRed:[],stopFold:[]};
 const slotL=[2,4,0,3,1],noteL=[3,1,4,0,2],yW=i=>14.6-i*10,yN=i=>15-i*11.4,yNL=i=>15.6-i*10.2;
 const g=Rig.gear(kit=>{const k=lite(kit),part=k.part;
  const keep=q=>{q.group.userData.keep=true;return q.group};

  /* ---------- the rack ---------- */
  {const q=part('llRack',0,0,0);for(const z of [-128,-52]){q.box(BLUE,7,118,6,-79,59,z,{r:.3});q.box(BLUE,46,5,6,-58,2.5,z,{r:.3});for(const y of [22,54,TOP]){q.box(ORG,43,4,4,-54.5,y-2,z,{r:.3});q.plate(ORG,[[0,0],[15,0],[0,-11]],2,-75.5,y-4,z,{bevel:0})}}for(const y of [14,104])q.box(BLUE,3,4,72,-79,y,PZ,{r:.2});q.tube(BLUE,[[-79,20,-124],[-79,100,-56]],1,{seg:8});q.tube(BLUE,[[-79,20,-56],[-79,100,-124]],1,{seg:8})}
  {const q=part('llLow',0,0,0);for(const y of [22,54]){for(let i=0;i<7;i++)pipe(q,-70+i*4.7,y+R0);for(let i=0;i<(y<30?6:4);i++)pipe(q,-67.6+i*4.7,y+R0*2.76);for(const z of [-128,-52])q.box(RED,1.4,9.5,4.6,TIP+.3,y+1.4,z,{r:.2})}}
  {const q=part('llRackSign',-69,TOP+22,-48.4);q.box(DARK,25,12,.5,0,0,-.2,{r:.1});q.print(P.llRackSign(),24.4,11.4,0,0,.12)}
  /* what lies on the top arms */
  {const q=k.at();R.topA=keep(q);for(const x of [-70,-65.4])pipe(q,x,TOP+R0);const h=q.part('llHang',0,0,0);h.group.userData.keep=true;pipe(h,TIP-.6,TOP+R0,PZ,.035)}
  {const q=k.at();R.topB=keep(q);for(const x of [-70,-65.4,-60.8])pipe(q,x,TOP+R0)}
  /* the ends of the top arms: a bare slot, the loose stop, the folding one */
  {const q=part('llBare',0,0,0);R.bare=keep(q);for(const z of [-128,-52]){q.box(YEL,5,4.3,4.4,TIP-2,TOP-2,z,{r:.2});q.box(['enamel',{color:'#0b0d0f',rough:1}],2,.4,2.6,TIP-2,TOP+.05,z,{r:0});q.box(['enamel',{color:'#0b0d0f',rough:1}],.4,2.4,1.6,TIP+.45,TOP-2,z,{r:0})}}
  {const q=k.at();R.red=keep(q);for(const z of [-128,-52])q.box(RED,1.4,9.5,4.6,TIP+.3,TOP+1.4,z,{r:.2})}
  {const q=part('llFoldTop',0,0,0);R.foldG=keep(q);for(const z of [-128,-52]){q.box(DARK,4,4.4,5,TIP-1.4,TOP-2,z,{r:.2});const s=q.at(TIP+1.4,TOP-2.4,z);keep(s);R.stopFold.push(s.group);s.cyl('steel',1,6.4,0,0,0,{axis:'z',seg:14});s.box(GREEN,1.6,10.5,5.4,0,5.6,0,{r:.4});s.box(['paint',{color:'#f4f4f0'}],1.7,1.6,5.5,0,8.4,0,{r:.1});q.helix('steel',1.35,.5,4,.16,TIP+1.4,TOP-2.4,z+3.3,{axis:'z',seg:5})}}
  /* what came down */
  {const q=part('llPipes',0,0,0);R.fallen=keep(q);pipe(q,16,R0,-84,.13);pipe(q,44,R0,-74,-.24)}
  {const q=part('llBucket',-44,0,-14);R.bucket=keep(q);q.lathe(['plastic',{color:'#e9e6dc',rough:.5}],[[8.4,17,.2],[8.9,17,.2],[7.4,.4,.8],[0,.4],[0,1.4],[6.8,1.4],[8.4,17]],0,0,0,{seg:28});q.tube('steel',[[-8.9,15,0],[-8,8,8],[8,8,8],[8.9,15,0]],.25,{soft:true,seg:6});q.box(RED,5,13,1.5,-2,15.6,-1,{r:.2,rot:[.12,.5,.24]});q.box(RED,5,13,1.5,3,15,1,{r:.2,rot:[-.1,-.3,-.22]});q.print(P.llBucket(),10,4.2,0,10.6,9.2,[-.09,0,0])}
  /* wet tracks, one short piece after the other */
  {const q=part('llTracks',0,0,0);R.tracks=keep(q);const path=new T.CatmullRomCurve3(WAY.map(p=>V(p[0],0,p[1]))),wet=['gloss',{color:'#55656c',rough:.06,metal:.1}],n=46;for(let i=0;i<n;i++){const u=(i+.5)/n,p=path.getPointAt(u),t=path.getTangentAt(u),a=Math.atan2(-t.z,t.x),s=q.at(p.x,0,p.z,[0,a,0]);R.wet.push(keep(s));for(const e of [-17,17]){s.box(wet,7.9,.12,5.6,0,.1,e,{r:.02});s.box(wet,1.7,.12,7.4,2,.1,e,{r:.02});s.box(wet,1.7,.12,7.4,-2,.1,e,{r:.02})}}}
  /* cones, tape, markers */
  const cone=(q,x,z)=>{q.box(RUB,13,1.2,13,x,.6,z,{r:.3});q.lathe(['plastic',{color:'#ee5a1b',rough:.5}],[[0,29],[1.4,28.6,.4],[5,1.2],[0,1.2]],x,0,z,{seg:20});q.lathe(['plastic',{color:'#f4f4f0',rough:.4}],[[2.75,20.4],[3.95,12.4]],x,0,z,{seg:20})};
  {const q=part('llTape',0,0,0);R.tape=keep(q);const p=[[-72,40],[34,46],[122,30],[126,-62],[126,-146]];p.forEach(v=>cone(q,...v));for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);q.box(['plastic',{color:'#e23a22'}],l,2.4,.2,(a[0]+b[0])/2,25.6,(a[1]+b[1])/2,{rot:[0,-Math.atan2(b[1]-a[1],b[0]-a[0]),0]})}}
  {const q=part('llTents',0,0,0);R.tents=keep(q);[[92,-62],[24,-22],[-22,-46],[-26,-8]].forEach(([x,z],i)=>{const t=q.at(x,0,z);for(const s of [1,-1])t.box(['plastic',{color:'#f2d21f'}],9,9.6,.4,0,4.6,s*2,{rot:[-s*.42,0,0]});t.print(P.llTent(i+1),8.4,8.4,0,4.7,2.3,[-.42,0,0])})}
  /* four ideas on a bench */
  {const q=k.at(64,0,-16);R.ideas=keep(q);const b=q.part('llBenchTop',0,0,0);b.box(PINE,100,2.4,24,0,33,0,{r:.3});b.box(PINE,94,1.6,20,0,10,0,{r:.2});for(const x of [-46,46])for(const z of [-9,9])b.box(PINE,3,32,3,x,16,z,{r:.2});
   const stand=(p,m,h=24)=>{p.box(['wood',{color:'#8a6238'}],21,h+2,1,0,h/2+1.4,-1,{r:.2,rot:[-.12,0,0]});p.print(m,19.6,h,0,h/2+1.4,-.3,[-.12,0,0])};
   const Y=34.2;stand(q.part('llPoster',-37,Y,-2),P.llCareful());stand(q.part('llLetter',-12.4,Y,-2),P.llLetter());
   {const c=q.part('llChain',12.6,Y,0);c.box(ORG,5,5,16,-6,10,0,{r:.3});c.box(DARK,7,8,7,-6,4,0,{r:.3});c.box(RED,1.5,11,5.4,6,6.2,3,{r:.2,rot:[0,0,-.24]});c.wire('steel',[[-3.4,10,6],[-1,4,8],[3,2,7],[6,6,4]],.42,{seg:6,steps:20});c.print(P.llPut(),9,6,1,19,2);c.box(['wood',{color:'#9a6b3c'}],.6,9,.4,1,14.4,1.6,{r:.05});c.print(P.llWhat('SPARE STOP','ON A CHAIN'),19,6.3,-1,-3.9,12.3)}
   {const c=q.part('llFold',37,Y,0);c.box(ORG,16,5,6,-3,11,0,{r:.3});c.box(DARK,8,8.4,8,-5,4.2,0,{r:.3});c.box(DARK,4,5.4,7,5.6,11,0,{r:.2});c.cyl('steel',1.1,8.4,8.4,10.6,0,{axis:'z',seg:14});c.box(GREEN,1.8,12.6,6.6,8.4,17,0,{r:.4});c.box(['paint',{color:'#f4f4f0'}],1.9,1.8,6.7,8.4,20.6,0,{r:.1});c.helix('steel',1.5,.55,4,.2,8.4,10.6,4.4,{axis:'z',seg:6});c.print(P.llWhat('FOLDS DOWN,','SPRINGS UP'),19,6.3,-1,-3.9,12.3)}}

  /* ---------- the forklift. 0 is the floor under the front axle, and it looks toward -x ---------- */
  {const t=part('llTruck',0,0,0);R.truck=keep(t);
   t.box(DARK,34,8,24,18,11,0,{r:.8});t.box(DARK,30,6,20,48,12,0,{r:.6});t.box(DARK,26,2,36,18,14.4,0,{r:.4});t.plate(YEL,[[2,15,1],[14,15,1],[13,41,2],[7,43,2],[3,40,2]],34,0,0,0,{bevel:.5});t.box(DARK,8,3,30,9.6,42.4,0,{r:1});for(const s of [-1,1]){t.box(YEL,22,2,8.4,0,21,s*17,{r:.6});t.box(DARK,20,1.6,6.4,20,10.6,s*20,{r:.4})}
   t.plate(YEL,[[61,10,2],[79,10,5],[81,26,6],[78,43,6],[62,45,2]],39,0,0,0,{bevel:2,segs:2});t.box(YEL,33,16,36,45,22,0,{r:.8});t.box(['cloth',{color:'#24292d'}],19,3.6,20,44,31.4,0,{r:1.4});t.box(['cloth',{color:'#24292d'}],4.4,20,19,55,42,0,{r:1.6,rot:[0,0,-.12]});
   t.tube(DARK,[[10,40,0],[21,43,0]],1.3,{seg:8});t.ring(DARK,7,.65,22,44,0,{rot:[0,0,-.55],thin:7,seg:26});
   for(const s of [-1,1])t.tube(DARK,[[6,40,s*16],[13,86,s*18],[60,88,s*19],[67,42,s*19]],1.5,{bend:5,seg:8});for(let i=0;i<8;i++)t.box(DARK,1.4,1.6,37,17+i*6,87.4,0,{r:.2});t.cyl(['plastic',{color:'#f08a1c'}],2.2,3.4,62,90.4,0,{seg:16});
   for(const s of [-1,1]){wheel(t,0,9.5,s*17,9.5,7,s);wheel(t,50,8,s*16,8,5.6,s)}
   for(const s of [-1,1]){t.box(DARK,4.4,80,2.4,-5.4,45,s*10.6,{r:.3});t.cyl('chrome',1,60,-2,43,s*7.4,{seg:12})}for(const y of [10,83])t.box(DARK,3,4,20,-3.4,y,0,{r:.4});
   const inn=t.at();R.inner=keep(inn);for(const s of [-1,1])inn.box(['steel',{color:'#6f7a80'}],3.4,78,2,-6,45,s*7.8,{r:.3});inn.box(['steel',{color:'#6f7a80'}],2.4,3.4,15,-6,82,0,{r:.3});
   const f=t.at(-9,0,0);R.forks=keep(f);for(const y of [6,20])f.box(DARK,2.2,3.6,36,-1.4,y,0,{r:.3});for(let i=-3;i<=3;i++)f.box(DARK,1.2,24,1.2,-1.4,33,i*5.6,{r:.2});f.box(DARK,1.8,2,35,-1.4,45,0,{r:.3});for(const s of [-1,1])f.plate(['steel',{color:'#3c4449',rough:.5}],[[-3,23,.3],[-5.2,23,.3],[-5.2,2.2,.8],[-44,1.2,.2],[-44,.4,.2],[-4,0,1.6],[-3,1,.6]],4.6,0,0,s*9,{bevel:.12});
   const d=t.at(38,13.4,0,[0,-PI/2,0]);R.seat=keep(d)}
  {const q=part('llBundle',0,0,0);R.bundle=keep(q);for(const [x,y] of [[-9,0],[-4.5,0],[0,0],[-6.75,3.9],[-2.25,3.9]])pipe(q,x,y+R0,0);for(const z of [-34,34]){const y=['cloth',{color:'#f0b21c'}];q.tube(y,[[-11.6,1,z],[-9.4,6.2,z],[-6.8,8.7,z],[-2.2,8.7,z],[.6,6.2,z],[2.6,1,z],[0,-.1,z],[-9,-.1,z],[-11.6,1,z]],.42,{bend:1,seg:6})}}

  /* ---------- the meeting corner ---------- */
  {const q=part('llBoard',BX,BY,BZ);q.box(['wood',{color:'#8a6238'}],114,64,1.6,0,0,-1.6,{r:.3});q.box(['paper',{color:'#f1eee4'}],110,60,.6,0,0,-.7,{r:.1})}
  const face=()=>{const q=k.at(BX,BY,BZ);return[q,keep(q)]},head=(q,...t)=>{q.print(P.llHead(...t),110,9,0,25.5,.1)};
  {const [q,h]=face();R.cases=h;head(q,'LAST MONTH: FOUR THINGS HAPPENED');CASE.forEach(([n],i)=>{const c=q.part(n,i%2?27.4:-27.4,i<2?7.6:-17.2,.3);c.box(['paper',{color:'#fff'}],51,23.6,.4,0,0,0,{r:.05});c.print(P.llCase(i),50.4,23.2,0,0,.24);const s=c.at(12.6,-6.7,.7,[0,0,.05]);R.stamp.push(keep(s));s.print(P.llStamp(i),24,6.4,0,0,0)})}
  {const [q,h]=face();R.whyB=h;head(q,'THE PIPE FELL OFF THE RACK','WHY? AND WHY WAS THAT?');for(let i=0;i<5;i++)q.print(P.llSlot(String(i+1)),52,9,28,yW(i),.06);for(let i=0;i<5;i++){const c=q.part('llWhy'+(i+1),0,0,.5);R.why.push(keep(c));c.box(['paper',{color:'#fff'}],52.4,9.2,.5,0,0,0,{r:.05});c.print(P.llWhy(i),52,9,0,0,.3)}const r=q.part('llRoot',-16,yW(4),.6);R.root=keep(r);r.box(GREEN,26.4,9.2,.5,0,0,0,{r:.05});r.print(P.llRoot(),26,9,0,0,.3)}
  {const [q,h]=face();R.noteB=h;head(q,'STRIPS','WHAT WE LEARNED');for(let i=0;i<4;i++)q.print(P.llSlot(String(i+1),200),52,10,28,yN(i),.06);for(let i=0;i<5;i++){const c=q.part('llNote'+(i+1),0,0,.5);R.note.push(keep(c));c.box(['paper',{color:'#fff'}],52.2,9.8,.5,0,0,0,{r:.05});c.print(P.llNote(i),51.6,9.6,0,0,.3)}}
  {const [q,h]=face();R.workB=h;head(q,'COUNTS AS WORK','DOES NOT');q.print(P.llWork(),110,50,0,-4.4,.04);const w=q.part('llWorkSide',0,0,0);for(let i=0;i<4;i++){const c=(i<2?w:q).at(i<2?-27.5:27.5,i%2?3.4:14.6,.4);c.box(['paper',{color:'#fff'}],48.4,10.4,.4,0,0,0,{r:.05});c.print(P.llJob(i),48,10.2,0,0,.24)}}
  {const [q,h]=face();R.prizeB=h;head(q,'WHICH PRIZE DO WE HANG UP?');PRIZE.forEach(([n],i)=>{const c=q.part(n,i%2?27.4:-27.4,i<2?7.6:-17.2,.3);c.box(['paper',{color:'#fff'}],50,23.8,.4,0,0,0,{r:.05});c.print(P.llPrize(i),49.4,23.4,0,0,.24);if(i!==1){const x=c.at(0,0,.6);R.out.push(keep(x));x.print(P.llOut(),44,21,0,0,0)}})}
  {const [q,h]=face();R.rateB=h;head(q,'LAST YEAR: 2 OF 40 PEOPLE GOT HURT');const c=q.part('llCrowd',0,0,0);c.print(P.llCrowd(),110,50,0,-4.2,.04);const at=[11,6,9,14,5,16,1,18,3,12,19,0];for(let v=0;v<12;v++){const [x,y]=spot(v%5,at[v]),m=c.at(x,y-.4,.3);R.hurt.push(keep(m));m.print(P.llHurt(),4.9,6.4,0,0,0)}}
  {const [q,h]=face();R.earlyB=h;head(q,'TWO KINDS OF NUMBERS');q.part('llEarly',0,0,0).print(P.llEarly(),110,50,0,-4.4,.04)}
  /* the table and what lies on it */
  {const q=part('llTable',TX,0,TZ);q.box(PINE,84,1.8,34,0,29.2,0,{r:.3});for(const x of [-37,37])for(const z of [-13,13])q.box(['wood',{color:'#a9814f'}],2.8,28.4,2.8,x,14.2,z,{r:.2});for(const z of [-13,13])q.box(['wood',{color:'#a9814f'}],72,2.4,1.4,0,25,z,{r:.2})}
  {const q=k.at(TX,30.2,TZ);R.aid=keep(q);const tag=(p,a,b)=>p.at(0,.2,12.4,[-.8,0,0]).print(P.llAidTag(a,b),16.4,6.8,0,3.4,0),tan=['cloth',{color:'#d8b58c',rough:.9}];
   {const p=q.part('llWrap',-25.8,0,0);p.cyl(tan,3.6,4.4,0,3.6,-4,{axis:'x',seg:28});p.cyl(['cloth',{color:'#b98f63'}],1.1,4.5,0,3.6,-4,{axis:'x',seg:14});p.box(tan,4.4,.3,10,0,.2,1.4,{r:.05});for(const x of [-.8,.8])p.box('steel',.7,.2,1.6,x,.5,5,{r:.05});tag(p,'ELASTIC WRAP','soft')}
   {const p=q.part('llCold',-8.6,0,0);p.box(['gloss',{color:'#3a8fc9',rough:.25}],13,2.4,9,0,1.4,-2.4,{r:1.1});p.box(['paper',{color:'#f4f6f7'}],8,.1,4.4,0,2.62,-2.4,{r:.02});for(let i=0;i<3;i++)p.box(['paint',{color:'#1d5f94'}],5,.1,.5,0,2.72,-2.4,{r:0,rot:[0,i*PI/3,0]});tag(p,'COLD PACK','for the swelling')}
   {const p=q.part('llPills',8.6,0,0);p.cyl(['plastic',{color:'#f2f2ee',rough:.35}],3,7.6,0,3.8,-3,{seg:28});p.cyl(['plastic',{color:'#c8322a',rough:.4}],2.8,1.8,0,8.4,-3,{seg:28});p.cyl(['paper',{color:'#c8322a'}],3.06,3.4,0,3.8,-3,{seg:28});for(const [x,z] of [[-4.4,3],[4.6,2.2]])p.cyl(['plastic',{color:'#ffffff',rough:.3}],.8,.5,x,.3,z,{seg:16});tag(p,'STORE PAIN PILLS','normal dose')}
   {const p=q.part('llBrace',25.8,0,0),n=['cloth',{color:'#23292e'}],c=p.at(0,3,-2.4,[0,.12,0]);c.lathe(n,[[3.3,7,.3],[3.8,6.4,.3],[3,-1],[3.5,-6.6,.3],[3,-7,.3],[2.6,-1],[3.3,7]],0,0,0,{axis:'x',seg:28});for(const z of [-1.5,0,1.5])c.box('steel',11.6,.35,1,0,3.55-Math.abs(z)*.2,z,{r:.1});for(const x of [-4.4,0,4.4])c.sleeve(['cloth',{color:'#4b5a63'}],3.95-Math.abs(x)*.04-(x===0?.42:0),1.5,.3,x,0,0,{axis:'x',seg:26});tag(p,'BRACE','stiff steel bars')}
   const l=q.part('llLogPage',-10,8.6,-12.4,[-.22,0,0]);R.log=keep(l);l.box(['wood',{color:'#8a6238'}],26,18,.5,0,0,-.4,{r:.1});l.print(P.llLog(),24.6,16.8,0,0,0)}
  /* along the back wall */
  {const q=part('llClock',CLK,0,WALL);q.box(GREY,15,17,6,0,62,3.2,{r:.7});q.box(DARK,12.4,7,.5,0,65,6.3,{r:.1});q.print(P.llTime(),11.6,5.6,0,65,6.6);for(let i=0;i<3;i++)for(let j=0;j<3;j++)q.box(CREAM,2,1.2,.4,-3+i*3,59.4-j*1.9,6.3,{r:.1});q.box(PINE,22,1.4,11,0,40,5.5,{r:.2});for(const x of [-8,8])q.box(PINE,1.2,6,8,x,36.4,4,{r:.2})}
  {const q=part('llCabinet',CAB,0,WALL);q.box(['paint',{color:'#6d7a80',rough:.45}],19,52,20,0,26,11,{r:.4});for(let i=0;i<4;i++){q.box(['paint',{color:'#7d8b92',rough:.45}],17,11.4,.8,0,7+i*12.6,21.4,{r:.2});q.box('steel',6,.9,1,0,9.6+i*12.6,22.2,{r:.2})}q.box(['paint',{color:'#7d8b92',rough:.45}],17,1,19,0,40.4,31,{r:.1});for(const x of [-8.2,8.2])q.box(['paint',{color:'#7d8b92',rough:.45}],.6,7,19,x,43.6,31,{r:.1});q.box(['paint',{color:'#7d8b92',rough:.45}],17,11.4,.8,0,44.8,40.8,{r:.2});q.print(P.llOffice(),11,3.1,0,46.6,41.3);q.box('steel',6,.9,1,0,42.4,41.6,{r:.2})}
  {const q=part('llShelf',CAB,92,WALL);q.box(PINE,42,1.6,14,0,0,7.4,{r:.2});for(const x of [-15,15])q.box(DARK,1.2,8,10,x,-4.6,5.4,{r:.2});for(const [x,c] of [[-17,'#b3361f'],[-13.4,'#2f62a0'],[-9.8,'#c49a2c']])q.box(['plastic',{color:c}],3,12.4,10,x,7,6.4,{r:.2});q.cyl('galv',4,8,15,4.8,7,{seg:24});q.cyl(['paint',{color:'#d8d4c6'}],4.02,4.6,15,4.6,7,{seg:24})}
  {const q=k.at(-322,0,WALL);q.box(['wood',{color:'#9a6b3c'}],38,84,1.6,0,42,.8,{r:.2});q.cyl('steel',1.3,2,14,40,2.4,{axis:'z',seg:16});q.print(P.llBreak(),24,5.2,0,66,1.7)}
 },{});
 const S=g.userData;S.refs=R;
 /* the people */
 const F={amina:figure('llAmina',{poses:['stand','hips'],color:'#7a4f63',skin:'#8a5c40',cut:'bun',hair:'#17110e',hat:'#f4f4ee',vest:'#c8e01f'}),tomasz:figure('llTomasz',{poses:['stand','chin'],color:'#40566b',skin:'#e3ba97',cut:'short',hair:'#a07a4c',hat:'#f2b81f'}),kofi:figure('llKofi',{poses:['stand','table'],color:'#4c6b5c',skin:'#5d3d2c',cut:'short',hair:'#120e0c',hat:'#2f7fc0'})};
 F.amina.man.scale.setScalar(.95);F.tomasz.man.scale.set(1.07,1.03,1.07);for(const f in F)g.add(F[f].man);
 {const d=figure('',{poses:['table'],sit:true,color:'#40566b',skin:'#e3ba97',hair:'#a07a4c',hat:'#f2b81f',fine:.4});d.man.scale.setScalar(12);R.seat.add(d.man);R.driver=d.man}
 /* what can be carried */
 const thing=(name,make)=>{const c=new T.Group();c.name=name;c.userData.part=name;c.userData.keep=true;c.add(Rig.gear(make));c.visible=false;g.add(c);return c};
 S.card=thing('llCard',k=>{k.box(['paper',{color:'#fff'}],48.4,10.4,.5,0,0,0,{r:.05});k.print(P.llBack(),48,10.2,0,0,.3)});
 S.box=thing('llBox',k=>{const m=['paint',{color:'#1f7a4c',rough:.4}];k.box(m,15,12,.5,0,6,3.4,{r:.1});k.box(m,15,15,.5,0,7.5,-3.4,{r:.1});for(const s of [-1,1])k.box(m,.5,12,6.6,s*7.25,6,0,{r:.1});k.box(m,15,.5,7,0,.3,0,{r:.1});k.print(P.llTell(),14.6,11,0,6,3.72);k.cyl(['wood',{color:'#e0a92c'}],.32,7,8.4,8,2.6,{rot:[0,0,.12],seg:8});for(let i=0;i<3;i++){const s=k.at(-3.6+i*3.6,13.4+i*.5,-1.6+i*1.2,[-.08,.06*(i-1),.05*(1-i)]);s.group.userData.keep=true;R.slip.push(s.group);s.box(['paper',{color:'#fff'}],7,6.4,.1,0,0,0,{r:.01});s.print(P.llSlip(),6.8,4.6,0,.8,.08)}});
 const b=(x,y,z=1)=>[(BX+x)/12,(BY+y)/12,(BZ+z)/12];
 S.spots={work:b(-27.5,-7.8),not:b(27.5,-7.8),partly:b(13,-22.4),clock:[CLK/12,40.8/12,(WALL+5.6)/12],cabinet:[CAB/12,41/12,(WALL+31)/12],shelf:[CAB/12,92.9/12,(WALL+8)/12]};
 S.homes={card:b(0,-38.4),box:[(TX+4)/12,30.2/12,(TZ+4)/12]};

 const now=S.now={top:'edge',fallen:1,stops:'none',fold:0,bucket:1,wet:1,tape:0,tents:0,ideas:0,truck:[206,-24],driver:0,lift:0,bundle:null,board:null,stamps:0,placed:0,root:0,card:0,crossed:0,marks:2,told:0,aid:0,logged:0,people:{}};
 const go=(list,goal,u)=>list.forEach((q,i)=>{const [x,y]=goal(i),p=q.position;p.x+=(x-p.x)*u;p.y+=(y-p.y)*u;p.z=.5+Math.min(3,Math.abs(x-p.x)*.12)});
 const lay=u=>{if(now.board==='why')go(R.why,i=>i<now.placed?[28,yW(i)]:[-28,yW(slotL[i])],u);if(now.board==='note')go(R.note,i=>i<now.placed?[28,yN(i)]:[-28,yNL(noteL[i])],u)};
 S.set=(v={},snap)=>{const seen=now.board;Object.assign(now,v);const on=(o,q)=>{o.visible=!!q};
  on(R.topA,now.top==='edge');on(R.topB,now.top==='safe');on(R.fallen,now.fallen);on(R.bare,now.stops==='none');on(R.red,now.stops==='red');on(R.foldG,now.stops==='fold');R.stopFold.forEach(q=>q.rotation.z=-now.fold*2.7);on(R.bucket,now.bucket);
  on(R.tracks,now.wet>0);R.wet.forEach((q,i)=>{const s=clamp(now.wet*2.1-(i*.618%1),0,1);on(q,s>.03);q.scale.set(.35+.65*s,1,1);q.children.forEach(m=>m.scale.z=1)});
  on(R.tape,now.tape);on(R.tents,now.tents);on(R.ideas,now.ideas);
  on(R.truck,now.truck);if(now.truck)R.truck.position.set(now.truck[0],0,now.truck[1]);R.forks.position.y=now.lift;R.inner.position.y=Math.max(0,now.lift-40);on(R.driver,now.driver);
  on(R.bundle,now.bundle);if(now.bundle==='forks')R.bundle.position.set(now.truck[0]-31,now.lift+1.3,now.truck[1]);if(now.bundle==='arms')R.bundle.position.set(-40,TOP,PZ);
  for(const [q,n] of [[R.cases,'cases'],[R.whyB,'why'],[R.workB,'work'],[R.prizeB,'prize'],[R.rateB,'rate'],[R.earlyB,'early'],[R.noteB,'note']])on(q,now.board===n);if(snap||seen!==now.board)lay(1);
  R.stamp.forEach((q,i)=>on(q,[now.stamps>2,now.stamps>0,now.stamps>1,now.stamps>2][i]));on(R.root,now.root);R.out.forEach(q=>on(q,now.crossed));R.hurt.forEach((q,i)=>on(q,i<now.marks));R.slip.forEach((q,i)=>on(q,i<now.told));on(R.aid,now.aid);on(R.log,now.logged);
  if(now.card){S.card.position.set(...S.spots.work);S.card.visible=true}
  for(const id in F){const p=now.people[id],f=F[id];f.man.visible=!!p;if(p){f.man.position.set(p[0]/12,(p[4]||0)/12,p[1]/12);f.man.rotation.y=p[2]||0;f.dress(p[3]||'stand')}}
  return S};
 S.tick=dt=>{if(now.board==='why'||now.board==='note')lay(1-Math.exp(-dt*7))};
 S.set({},1);return g};

/* ---------- the building around it ---------- */
Rig.places.llShop=()=>{
 const L=lampSet(),root=new T.Group(),Q=n=>n/12,Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.shop,floor:null,mirror:0,sky:'#aebac0',haze:'#aebac0',env:.85,exposure:1.0}};root.scale.setScalar(1/12);
 L.uHub.value.set(Q(0),Q(320),Q(-50));L.uPool.value.set(30,90,.75);L.uDeep.value.set(90,400);L.uHaze.value.set('#96a4aa');
 const lamp=(i,x,y,z,color,k,fade)=>{L.uLp.value[i].set(Q(x),Q(y),Q(z),fade);const c=new T.Color(color).multiplyScalar(k);L.uLc.value[i].set(c.r,c.g,c.b)};lamp(0,-200,112,-20,'#fff0d8',.62,.04);lamp(1,30,122,-20,'#f3f6ff',.8,.035);lamp(2,220,122,-30,'#f3f6ff',.6,.04);
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L),shade=(x,y)=>.76+.24*clamp(y/24,0,1),pt={is:'paint',bev:0};
 {const S=pile(11);S.box(-3000,3000,-16,-6,-3000,3000,'#767d7c',{is:'concrete',bev:0});
  for(let x=-345;x<-93;x+=21)for(let z=WALL;z<90;z+=21)S.box(x+.1,Math.min(-92,x+20.9),-6,0,z+.1,Math.min(90,z+20.9),((x+345)/21+(z-WALL)/21)%2?'#8f8b7d':'#989485',{is:'coat',mottle:.1,bev:.06,vary:.02});
  for(let x=-92;x<345;x+=109.25)for(let z=WALL;z<90;z+=125)S.box(x+.3,x+108.9,-6,0,z+.3,z+124.7,'#8a9190',{is:'concrete',mottle:.2,bev:.2,vary:.03});
  for(const x of [-16,104])S.box(x-1.6,x+1.6,-.4,.06,WALL+8,86,'#d9a91f',{is:'coat',bev:0});S.box(-352,352,-6,-.6,90,94,'#626a69',{is:'concrete',bev:.3});piece('floor',null,S.mesh(mat))}
 /* the back wall: painted in the corner, ribbed steel in the shop, with the truck door standing open */
 {const S=pile(5);S.box(-352,-88,0,38,WALL-8,WALL,'#6f8f86',{...pt,shade});S.box(-352,-88,38,40,WALL-8,WALL+.5,'#4d6a62',{is:'coat',bev:.2});S.box(-352,-88,40,190,WALL-8,WALL,'#d8d2be',pt);S.box(-352,-88,0,4,WALL,WALL+.7,'#39464d',{is:'plastic',bev:.2});
  const W=(a,b,lo,hi)=>{S.box(a,b,lo,hi,WALL-8,WALL-1,'#9fb0b8',{is:'paint',bev:0,shade});for(let x=a+4;x<b-2;x+=9)S.box(x,x+3.4,lo,hi,WALL-1.4,WALL,'#a9bac2',{is:'paint',bev:.5,shade})};W(-88,212,0,150);W(334,352,0,150);W(212,334,124,150);
  for(const x of [208,334])S.box(x,x+6,0,124,WALL-9,WALL+2,'#e0b21d',{is:'coat',bev:.4});S.box(208,340,124,132,WALL-9,WALL+4,'#59666c',{is:'metal',bev:.5});for(let i=0;i<4;i++)S.box(214,334,106+i*4.6,110+i*4.6,WALL-6,WALL-4,'#8b979d',{is:'metal',bev:.3});piece('back',null,S.mesh(mat))}
 /* outside: a wet yard, a fence, a grey sky */
 {const S=pile(6);S.box(120,430,-6,-.3,-900,WALL-8,'#4c5458',{is:'coat',mottle:.35,bev:0});for(let x=60;x<540;x+=60)S.box(x,x+2.4,0,84,-520,-517,'#79848a',{is:'metal',bev:.2});for(const y of [20,44,68,83])S.box(60,540,y,y+1.4,-520,-518.6,'#79848a',{is:'metal',bev:.1});S.box(-100,700,0,120,-700,-690,'#6f7d7a',{is:'paint',bev:0});S.quad([-500,0,-1000],[1100,0,-1000],[1100,700,-1000],[-500,700,-1000],'#c2cdd2',{is:'glow',glow:.7,k:[.9,.9,1.1,1.1]});piece('yard',null,S.mesh(mat))}
 {const S=pile(7);S.box(-92,-84,0,118,WALL,-26,'#c9c3ae',{is:'paint',bev:.2,shade});S.box(-93,-83,0,118,-28,-24,'#4d6a62',{is:'coat',bev:.3});piece('middle',[-93,-83,0,118,WALL,-24],S.mesh(mat))}
 {const S=pile(8);S.box(-352,-345,0,118,WALL-8,40,'#c9c3ae',{is:'paint',bev:.2,shade});piece('left',[-352,-345,0,118,WALL,40],S.mesh(mat))}
 {const S=pile(9);S.box(345,352,0,150,WALL-8,40,'#9fb0b8',{is:'paint',bev:.2,shade});piece('right',[345,352,0,150,WALL,40],S.mesh(mat))}
 {const S=pile(10);for(let x=-345;x<-93;x+=24)for(let z=WALL;z<10;z+=24)S.box(x+.5,Math.min(-92,x+23.5),118,119,z+.5,z+23.5,'#dcd9cd',{is:'paper',vary:.03,bev:.1});piece('ceiling',[-345,-92,116,120,WALL,150],S.mesh(mat))}
 {const S=pile(12);S.box(-88,352,160,166,WALL-8,30,'#8e9a9f',{is:'metal',bev:.3});for(let z=WALL+20;z<30;z+=60){S.box(-88,352,150,152.4,z,z+3,'#66737a',{is:'metal',bev:.3});for(let x=-80;x<340;x+=28)S.box(x,x+1.6,152,160,z+.6,z+2.4,'#66737a',{is:'metal',bev:.1})}for(const x of [30,220]){S.box(x-5,x+5,134,140,-60,10,'#dfe3e2',{is:'glow',glow:1.1});S.box(x-6,x+6,140,142,-62,12,'#8b959a',{is:'metal',bev:.3})}piece('roof',[-88,352,130,170,WALL,150],S.mesh(mat))}
 return Pl};
})();
