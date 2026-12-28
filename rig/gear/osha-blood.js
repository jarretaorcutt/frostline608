/* Rig gear: a wash corner, a first aid corner and a mechanical room with an open ceiling, side by side. For course/play/blood.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.bbRooms(), S=g.userData;
   +z faces you. The back wall is at z -44. Wash corner x -310 to -128, first aid corner x -122 to 178, mechanical room x 184 to 400. The front is cut away.
   S.set({...})   leave out what does not change
     scene     people cloths hands ceiling box spill glass sort shot eye plan check: which things are out
     same      1 the three cloths carry the same tag          crew   1 the three jobs that the rule covers are marked
     gl        0..5 how far the gloves are: 0 both on, 1 the first is off, 2 both off, 3 in the can, 4 hands under the water
     tongs     0..1 to the needle, 1..2 to the box, 3 done    level  0..1 how full the box is        lid  0..1 the lid of the box is shut
     sp        0..5 how far the spill is                      swept  1 the glass is in the hard box  pan  [x,y,z] in inches
     tow       0..1 the wet towel on its way to the red bag   tied   1 the red bag is shut
     day       0..15 the marked working day                   papers 1 the yes and the no paper      eye  0..3 water, phone, form
     plan      1 the date is new                              chk    0..4 how far the check is
   S.pan   the dust pan a student can carry, in feet          Rig.places.bbRooms   the building around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const INK='#14181b',ORANGE='#f26a1b',GREEN='#1f7a4c',BLUE='#1d4c66',WALL=-44,PIN=58;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const fit=(g,t,x,y,max,px,w=900)=>{do{font(g,px,w);px-=2}while(g.measureText(t).width>max&&px>10);g.fillText(t,x,y)};
const page=(w,h,draw,bg='#f6f4ec',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.textBaseline='middle';g.textAlign='center';g.fillStyle=INK;draw(g,W,H)},o);
const label=(t,bg='#f6f4ec',c=INK,W=600,H=180)=>page(W,H,(g,w,h)=>{g.fillStyle=c;const l=t.split('|');l.forEach((q,i)=>fit(g,q,w/2,h*(i+.5)/l.length+h*.02,w-40,h/l.length*.7))},bg);
const tick=(g,x,y,s,c=GREEN)=>{g.strokeStyle=c;g.lineWidth=s*.26;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(x-s*.5,y);g.lineTo(x-s*.12,y+s*.42);g.lineTo(x+s*.55,y-s*.45);g.stroke();g.lineCap='butt'};
/** The biohazard sign, drawn from its proportions: three rings that are open to the outside, and one ring that ties them together. s is half its width. */
const bio=(g,X,Y,s,ink,bg)=>{const u=s/26,at=(i,d)=>{const a=-PI/2+i*2*PI/3;return[Math.cos(a)*d,Math.sin(a)*d]},disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};g.save();g.translate(X,Y);g.scale(u,u);
 for(let i=0;i<3;i++)disc(...at(i,11),15,ink);for(let i=0;i<3;i++)disc(...at(i,15),10.5,bg);for(let i=0;i<3;i++){const [x,y]=at(i,1);g.save();g.rotate(i*2*PI/3);g.fillStyle=bg;g.fillRect(-.5,-9,1,9);g.fillRect(-2,-27,4,6);g.restore();void x;void y}disc(0,0,3,bg);
 for(let i=0;i<3;i++){g.save();g.beginPath();g.arc(...at(i,15),9.5,0,7);g.clip();g.strokeStyle=ink;g.lineWidth=3.5;g.beginPath();g.arc(0,0,11.75,0,7);g.stroke();g.restore()}g.restore()};
P.bbBio=()=>page(560,560,(g,w,h)=>{bio(g,w/2,232,205,INK,ORANGE);g.fillStyle=INK;fit(g,'BIOHAZARD',w/2,496,w-40,92)},ORANGE);
P.bbCross=()=>page(400,400,(g,w)=>{g.fillStyle='#fff';g.fillRect(w/2-46,60,92,280);g.fillRect(60,w/2-46,280,92)},'#1c8a4e');
P.bbJob=(t,a,b,c)=>page(900,620,(g,w)=>{g.fillStyle=c;g.fillRect(0,0,w,200);g.fillStyle='#fff';fit(g,t,w/2,106,w-50,150);g.fillStyle=INK;fit(g,a,w/2,310,w-40,120,800);fit(g,b,w/2,490,w-40,120,800)},'#ffffff');
P.bbCovered=()=>page(640,170,(g,w)=>{g.fillStyle='#fff';fit(g,'COVERED',w/2,90,w-60,120)},GREEN);
P.bbName=(a,b)=>page(760,330,(g,w)=>{g.fillStyle=BLUE;g.fillRect(0,0,w,140);g.fillStyle='#fff';fit(g,a,w/2,74,w-40,104);g.fillStyle=INK;fit(g,b,w/2,236,w-40,92,800)},'#ffffff');
P.bbSame=()=>page(760,330,(g,w,h)=>{bio(g,130,h/2,105,INK,ORANGE);g.fillStyle=INK;fit(g,'GLOVES ON',w/2+110,112,470,92);fit(g,'every time',w/2+110,226,470,78,800)},ORANGE);
P.bbLine=()=>page(900,150,(g,w,h)=>{g.fillStyle='#d01f1a';g.fillRect(0,0,w,26);g.fillStyle=INK;fit(g,'FULL LINE',w/2,92,w-60,100)},'#ffffff');
const DAYS=['MON','TUE','WED','THU','FRI','SAT','SUN'];
P.bbCal=S=>page(1120,860,(g,w,h)=>{g.fillStyle=BLUE;g.fillRect(0,0,w,120);g.fillStyle='#fff';fit(g,'NEW CLEANER: THUY',w/2,64,w-60,84);const cw=w/7,ch=(h-190)/4;DAYS.forEach((d,i)=>{g.fillStyle=i>4?'#8d989d':INK;fit(g,d,cw*(i+.5),158,cw-20,50)});
 for(let r=0;r<4;r++)for(let c=0;c<7;c++){const x=c*cw,y=190+r*ch,n=r?(r-1)*5+c+1:0,off=c>4,on=!off&&r&&n<=S.now.day,last=on&&n===S.now.day;g.fillStyle=off?'#d3d7d7':last?ORANGE:on?'#cfe6d5':'#ffffff';g.fillRect(x+4,y+4,cw-8,ch-8);if(!r&&c===4){g.fillStyle=GREEN;g.fillRect(x+4,y+4,cw-8,ch-8);g.fillStyle='#fff';fit(g,'START',x+cw/2,y+ch/2,cw-22,60)}else if(r&&!off){g.fillStyle=last?'#fff':on?'#28543a':'#8d989d';font(g,96,900);g.fillText(n,x+cw/2,y+ch/2+4)}}},'#b9c2c4');
P.bbPaper=(t,l,c)=>page(720,760,(g,w)=>{g.fillStyle=c;g.fillRect(0,0,w,240);g.fillStyle='#fff';fit(g,t,w/2,124,w-50,170);g.fillStyle=INK;l.forEach((q,i)=>fit(g,q,w/2,340+i*118,w-60,84,800))},'#ffffff');
const PLAN={bbPlJobs:['Jobs with risk','First aiders, cleaners, laundry'],bbPlTrain:['Training for all of them','March 2026'],bbPlShots:['Free hepatitis B shots','Offered to all. Papers on file'],bbPlDate:['Whole plan checked','May 2025'],bbPlCall:['If blood gets in your eye or a cut','Water. Tell the lead. Clinic: 555-0142']};
P.bbPlan=(n,v)=>page(1200,220,(g,w,h)=>{g.strokeStyle='#6b757a';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);g.textAlign='left';g.fillStyle='#3f4a50';fit(g,PLAN[n][0],30,52,w-60,60,700);g.fillStyle='#12305a';fit(g,v||PLAN[n][1],30,146,w-60,98,800)},v?'#dff0e2':'#ffffff');
P.bbPlanTop=()=>page(1200,250,(g,w)=>{g.fillStyle='#fff';fit(g,'BLOOD SAFETY PLAN',w/2,92,w-80,122);fit(g,'Exposure control plan',w/2,196,w-80,66,700)},'#8f2417');
P.bbToday=()=>page(560,560,(g,w)=>{g.fillStyle='#d01f1a';g.fillRect(0,0,w,150);g.fillStyle='#fff';fit(g,'TODAY',w/2,80,w-60,110);g.fillStyle=INK;fit(g,'December',w/2,270,w-50,110);fit(g,'2026',w/2,430,w-90,190)},'#ffffff');
P.bbCheck=S=>page(900,820,(g,w)=>{g.fillStyle=GREEN;g.fillRect(0,0,w,130);g.fillStyle='#fff';fit(g,'KIT CHECK',w/2,70,w-60,100);const l=['Sharps box has room','Gloves, 3 sizes','Goggles and mask','Tongs, dust pan','Phone numbers tried'];g.textAlign='left';l.forEach((t,i)=>{const y=196+i*96;g.strokeStyle='#6b757a';g.lineWidth=7;g.strokeRect(40,y-32,64,64);if(S.now.chk>3)tick(g,72,y,52);g.fillStyle=INK;fit(g,t,140,y+2,w-180,66,800)});g.fillStyle='#3f4a50';fit(g,'Name:',40,730,200,66,700);g.strokeStyle='#8f9a9f';g.lineWidth=5;g.beginPath();g.moveTo(240,768);g.lineTo(w-40,768);g.stroke();if(S.now.chk>3){g.fillStyle='#12305a';g.font='italic 700 82px Georgia,serif';g.fillText('Your name',256,724)}},'#ffffff');
P.bbForm=S=>page(620,800,(g,w)=>{g.fillStyle='#8f2417';g.fillRect(0,0,w,150);g.fillStyle='#fff';fit(g,'WHAT HAPPENED?',w/2,80,w-50,84);g.textAlign='left';['Time','Where on you','How','Whose blood'].forEach((t,i)=>{const y=212+i*146;g.fillStyle='#3f4a50';fit(g,t,36,y,w-80,54,700);g.strokeStyle='#8f9a9f';g.lineWidth=5;g.beginPath();g.moveTo(36,y+92);g.lineTo(w-36,y+92);g.stroke();if(S.now.eye>2){g.fillStyle='#12305a';fit(g,['9:20','Left eye','Wet towel, splash','Not known yet'][i],48,y+58,w-100,60,800)}})},'#ffffff');

/* ---------- names ---------- */
Object.assign(Rig.PARTS,{
 bbAider:['First aider','Trained, and named for each shift.'],bbCleaner:['Cleaner','Cleans the locker rooms every night.'],bbLaundry:['Laundry worker','Washes the towels from the first aid room.'],bbDesk:['Ticket seller','Sits at the front desk.'],bbCounter:['Counter','A place to work.'],bbCabinet:['First aid cabinet','White cross on green.'],
 bbCloth1:['Rosa’s cloth','One small dark spot.'],bbCloth2:['Kofi’s cloth','One small dark spot.'],bbCloth3:['Cloth from the floor','One small dark spot. Nobody knows whose it is.'],bbGloveBox:['Box of gloves','For one use. Then they go in the trash.'],
 bbCuffL:['Outside of the left glove, at the wrist','Your right glove may touch it.'],bbCuffR:['Under the right cuff','The inside of the glove is clean.'],bbGloveL:['Left glove','Dirty on the outside.'],bbGloveR:['Right glove','Dirty on the outside.'],bbSkin:['Your bare arm','Clean skin.'],bbCan:['Trash can','With a bag in it.'],bbSink:['Soap and water','A tap, a sink and soap.'],bbTowels:['Paper towels','For dry hands.'],bbHands:['Your hands','Wash them each time the gloves come off.'],
 bbNeedle:['Needle','Somebody left it above the ceiling.'],bbTongs:['Long tongs','They keep your hand a foot away.'],bbLeather:['Leather gloves','Thick, for sheet metal.'],bbThinBag:['Plastic bag','Thin and soft.'],bbPort:['Small sharps box','Hard plastic with a lid.'],bbTile:['Ceiling tile','You cannot see what lies on it from below.'],bbDuct:['Air duct','The job for today.'],bbPlatform:['Platform with rails','You stand on it with both hands free.'],bbLamp:['Work light','Look first, then reach.'],
 bbBox:['Sharps box','Hard plastic. For needles, blades and broken glass.'],bbLid:['Lid','It snaps shut.'],bbFull:['Full line','Close the box when it gets here.'],
 bbSpot:['Spot on the floor','Small, but it counts.'],bbCone:['Floor sign','Keeps people out of it.'],bbWear:['Gloves and goggles','They come first.'],bbRoll:['Paper towels','They soak it up.'],bbSpray:['Disinfectant','The label says which germs it kills and how long it has to stay wet.'],bbBag:['Bag for the waste','Everything you used goes in.'],bbThuy:['Thuy','The new cleaner.'],bbBench:['Low bench','The spill kit is on it.'],
 bbPan:['Dust pan with broken glass','A few pieces have blood on them.'],bbTrash:['Trash can','A soft bag in a can.'],bbRed:['Red bag','For things that would drip. Soft, like any bag.'],bbHard:['Hard sharps box','Thick plastic, with a lid.'],
 bbRedBag:['Red bag','For things that would drip.'],bbBand:['Small bandage','One dry spot.'],bbWet:['Wet towel','Soaked. It would drip if you squeezed it.'],bbClean:['Used gloves','No spot on them.'],
 bbCal:['Calendar','It counts working days. Weekends do not count.'],bbYes:['Yes','The shots, for free.'],bbNo:['No','A signed paper, and you can change your mind.'],
 bbEyewash:['Eyewash','Clean water for both eyes.'],bbPhone:['Phone','The number of the clinic is next to it.'],bbForm:['Report form','What, where, when and how.'],bbOmar:['Omar','Works in the laundry.'],
 bbPlan:['The written plan','OSHA calls it an exposure control plan.'],bbPlJobs:['Line: jobs with risk','Who the rule covers here.'],bbPlTrain:['Line: training','Once a year.'],bbPlShots:['Line: free shots','Hepatitis B.'],bbPlDate:['Line: plan checked','When somebody last went through it.'],bbPlCall:['Line: what to do','If blood gets in your eye or a cut.'],bbToday:['Today','What month it is.'],
 bbOld:['Full box on the wall','It has reached the line.'],bbNew:['New empty box','Room for the next needle.'],bbKit:['Kit','Half of it was used last night.'],bbCard:['Check card','Your name goes on it.']});

/* ---------- small things ---------- */
const WHT=['paint',{color:'#eef0ec',rough:.4}],DARK=['paint',{color:'#2c3338'}],ST='stainless',PINE=['wood',{color:'#c49a62'}],RUB=['rubber',{color:'#1b1f22'}],GLV=['rubber',{color:'#3b82d6',rough:.42}],SPOT=['cloth',{color:'#5a2f2a',rough:1}],pl=(color,rough=.45)=>['plastic',{color,rough}],pap=color=>['paper',{color}];
const keep=q=>{q.group.userData.keep=true;return q.group};
/** Goggles or glasses. 0 is the top of the neck. */
const GLASSES=k=>{const d=pl('#17191c',.35);k.lathe(['glass',{color:'#cfe9f0',clear:.15,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,.3,{from:-1.5,arc:3,seg:32});k.lathe(d,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,.3,{from:-1.52,arc:3.04,seg:32});for(const s of [-1,1])k.tube(d,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.17,{bend:.8,seg:6})};
/** Somebody who stands. Their gloves and glasses can be shown or not. */
const worker=(name,o)=>{const m=new T.Group(),R={};m.name=name;m.userData.part=name;m.userData.keep=true;m.add(G.person({sit:false,pose:'stand',fine:.55,...o}));
 m.add(Rig.gear(k=>{const h=k.at(0,PIN,-.1);R.glasses=keep(h);GLASSES(h);const g=k.at();R.gloves=keep(g);for(const s of [-1,1]){const b=g.ball(GLV,1,s*8.45,32.4,3.6,{seg:16});b.scale.set(1.8,3.6,1.8);b.rotation.x=.34;g.cyl(GLV,1.95,3.4,s*8.6,36.1,2.2,{rot:[-.34,0,0],seg:18,r2:1.7})}
  if(o.apron){const a=k.at();a.lathe(['cloth',{color:o.apron}],[[6.7,38,.3],[7,30,.6],[7.2,22]],0,0,.2,{from:-1.25,arc:2.5,seg:24}).scale.set(1,1,.82)}}));m.R=R;return m};
/** One hand, fingers up, the back to you. s is 1 for the right one. */
const hand=(q,s,m)=>{q.box(m,3.5,3.9,1.5,0,2.2,0,{r:.7,s:3});[[-1.35,3.3],[-.45,3.9],[.45,3.75],[1.32,2.9]].forEach(([x,l])=>{const X=-s*x;q.tube(m,[[X,3.4,0],[X*1.06,3.6+l*.6,.05],[X*1.1,3.7+l,-.5]],.46,{bend:1.2,seg:10});q.ball(m,.46,X*1.1,3.7+l,-.5,{seg:12})});q.tube(m,[[-s*1.2,1.2,-.1],[-s*2.5,2.6,-.4],[-s*2.9,4.5,-.7]],.55,{bend:1,seg:10});q.ball(m,.55,-s*2.9,4.5,-.7,{seg:12});q.cyl(m,1.25,1.8,0,-.2,0,{seg:20,r2:1.5})};
/** A syringe that lies along x, with its point to the left. */
const syringe=(q,big=1)=>{const k=q.at();k.group.scale.setScalar(big);k.cyl(['glass',{color:'#e6f1f3',clear:.5}],.34,2.7,0,0,0,{axis:'x',seg:16});k.cyl(pl('#f7f7f2'),.2,2.6,1.2,0,0,{axis:'x',seg:10});k.cyl(pl('#f7f7f2'),.42,.14,2.55,0,0,{axis:'x',seg:14});k.box(pl('#f7f7f2'),.12,.4,1.3,1.35,0,0,{r:.05});k.cyl(pl(ORANGE),.24,.5,-1.6,0,0,{axis:'x',seg:12});k.cyl('steel',.045,1.5,-2.5,0,0,{axis:'x',seg:8});for(let i=0;i<5;i++)k.box(pl(INK),.03,.02,.3,-.9+i*.4,.34,0,{r:0})};
/** A sharps box with a clear front, w by h by d. fill(0..1) shows how much is in it. */
const sharps=(q,w,h,d,seed,part)=>{const R={},body=['glass',{color:'#e2383a',clear:.3,rough:.12}],red=pl('#c9242a');q.box(red,w,.5,d,0,.25,0,{r:.2});q.box(red,w,h,.4,0,h/2,-d/2+.2,{r:.15});for(const s of [-1,1])for(const z of [-1,1])q.box(red,.6,h,.6,s*(w/2-.3),h/2,z*(d/2-.3),{r:.2});for(const s of [-1,1])q.box(body,.2,h-.4,d-.8,s*(w/2-.2),h/2,0,{r:.05});q.box(body,w-.8,h-.4,.2,0,h/2,d/2-.2,{r:.05});
 for(const z of [-1,1])q.box(red,w+.4,.8,.7,0,h,z*(d/2-.2),{r:.2});for(const s of [-1,1])q.box(red,.7,.8,d,s*(w/2-.1),h,0,{r:.2});
 const r=rng(seed),a=[],n=Math.round(w*h*d/11);for(let i=0;i<n;i++)a.push([(r()-.5)*(w-4.4),.8+(i+.5)/n*(h-.6),(r()-.5)*(d-3),0,r()*PI,PI/2+(r()-.5)*.34]);
 const f=a.map(p=>{const v=V(0,1.7,0).applyEuler(new T.Euler(p[3],p[4],p[5]));return[p[0]+v.x,p[1]+v.y,p[2]+v.z,p[3],p[4],p[5]]});R.a=q.many(pl('#f1f3f0'),form.cyl(.36,2.7,{seg:8,bevel:0}),a);R.b=q.many(pl(ORANGE),form.cyl(.26,.7,{seg:8,bevel:0}),f);R.a.userData.keep=R.b.userData.keep=true;
 R.fill=v=>{const c=Math.round(n*clamp(v,0,1));R.a.count=R.b.count=c;R.a.visible=R.b.visible=c>0};
 const l=(part?q.part(part,0,h+.4,-d/2+.3):q.at(0,h+.4,-d/2+.3));R.lid=keep(l);l.box(['paint',{color:'#f3f3ee',rough:.4}],w+.6,.6,d+.5,0,.2,d/2-.2,{r:.2});l.box(['paint',{color:'#f3f3ee',rough:.4}],w*.4,.9,.9,0,.1,d+.1,{r:.2});R.shut=v=>{l.group.rotation.x=-(1-v)*1.9};return R};
/** A bag in a wire stand. */
const bagStand=(q,color,h=26)=>{const R={};for(const [x,z] of [[-7.4,-6],[7.4,-6],[-7.4,6],[7.4,6]])q.cyl(ST,.4,h+1,x,(h+1)/2,z,{seg:10});q.box(ST,16,.6,13,0,h+.8,0,{r:.2});const b=q.at();R.open=keep(b);b.lathe(pl(color,.35),[[7.3,h+1.6],[7.6,h+1,.2],[6.4,h-3,1],[7,h*.45,3],[5,2,1.5],[0,1.4]],0,0,0,{seg:28}).scale.set(1,1,.84);b.cyl(pl('#2d3539'),6.9,.1,0,h+1.2,0,{seg:28,bevel:0}).scale.set(1,1,.84);const t=q.at();R.tied=keep(t);t.lathe(pl(color,.35),[[0,h+5],[1.9,h+4.6,.3],[1,h+2.4,.4],[4.2,h+.4,1.6],[6.6,h-4,1.5],[7,h*.45,3],[5,2,1.5],[0,1.4]],0,0,0,{seg:28}).scale.set(1,1,.84);t.ring(pl('#f3f3ee'),1.1,.3,0,h+2.4,0,{seg:20,thin:8});return R};
const spray=(q,body,head,label)=>{q.box(pl(body),3.9,6.6,2.7,0,3.35,0,{r:.85,s:3});q.lathe(pl(body),[[.75,7.9],[.8,7.3,.2],[1.6,6.6,.4],[1.6,6.3]],0,0,0,{seg:18});q.cyl(pl(head),.95,.9,0,8.2,0,{seg:18,bevel:.12});q.box(pl(head),1.5,1.5,3.7,0,9.3,.4,{r:.4});q.cyl(pl('#22282c'),.42,.7,0,9.5,2.5,{axis:'z',seg:12});q.box(pl('#22282c'),.6,2.3,.5,0,7.9,1.9,{r:.2,rot:[-.35,0,0]});if(label)q.print(label,3.5,4.2,0,3.2,1.42)};
const gogg=(q)=>{q.box(['glass',{color:'#cfeaf2',clear:.35}],6.4,2.7,.25,0,1.6,.6,{r:.1});q.tube(pl('#e8862a'),[[-3.2,.3,.6],[-3.4,2.9,.6],[3.4,2.9,.6],[3.2,.3,.6],[0,.7,.6],[-3.2,.3,.6]],.32,{bend:.5,seg:8});for(const s of [-1,1])q.box(pl('#e8862a'),.5,2.3,1.6,s*3.3,1.6,-.2,{r:.2});q.tube(['cloth',{color:'#22282c'}],[[-3.4,1.6,-.6],[-2.4,1.2,-4],[0,1,-5],[2.4,1.2,-4],[3.4,1.6,-.6]],.35,{soft:true,steps:18,seg:6})};
const pairGloves=(q,m=GLV)=>{for(const s of [-1,1]){const h=q.at(s*1.9,.5,0,[-PI/2,0,s*.12]);h.group.scale.set(.85,.85,.6);hand(h,s,m)}};
const rollOf=(q)=>{q.cyl(pap('#f3f2ec'),2.7,9,0,4.5,0,{seg:28});q.cyl(pap('#9a7b55'),.8,9.1,0,4.5,0,{seg:14});q.box(pap('#f3f2ec'),4.6,8.9,.08,2.4,4.5,2.7,{r:.02})};
const cloth=(q,color,w=15,d=11)=>{const c=['cloth',{color}];q.box(c,w,.7,d,0,.35,0,{r:.3,s:3});q.box(c,w*.98,.6,d*.52,.3,.95,-d*.2,{r:.3,s:3,rot:[0,.04,0]});q.tube(c,[[-w/2,.6,d*.3],[-w*.2,.9,d*.42],[w*.2,.6,d*.34],[w/2,.8,d*.4]],.4,{soft:true,steps:20,seg:8})};
const blot=(q,x,y,z,r,m=SPOT)=>{const p=[];for(let i=0;i<22;i++){const a=i/22*PI*2,k=1+.14*Math.sin(3*a+1)+.1*Math.sin(5*a);p.push([Math.cos(a)*r*k,Math.sin(a)*r*k*.8])}return q.plate(m,p,.06,x,y,z,{rot:[-PI/2,0,0],bevel:0})};
const card=(q,m,w,h,x,y,z,t=-.2)=>{const c=q.at(x,y,z,[t,0,0]);c.box(pap('#dedbd0'),w+.4,h+.4,.2,0,h/2+.2,-.14,{r:.04});c.print(m,w,h,0,h/2+.2,0);return c};

G.bbRooms=()=>{const R={SC:{},job:[],same:[],rows:{}},S={},now={scene:'people',same:0,crew:0,gl:0,tongs:0,level:.3,lid:0,sp:0,swept:0,pan:null,tow:0,tied:0,day:0,papers:0,eye:0,plan:0,chk:0};S.now=now;
 const cal=P.bbCal(S),chk=P.bbCheck(S),form1=P.bbForm(S),bioM=P.bbBio();
 const room=Rig.gear((k,part)=>{
  const sc=(...n)=>{const q=k.at();q.group.userData.keep=true;(R.SC[n.join()]=R.SC[n.join()]||[]).push(q.group);return q};
  /* ---------- the wash corner ---------- */
  {const s=part('bbSink',-226,0,0);s.box(ST,30,8,20,0,31,-34,{r:.8,s:3});s.lathe(ST,[[8.6,35.4,.2],[8.2,35,.3],[7,30.5,1.6],[0,30]],0,0,-32,{seg:36});s.cyl(['enamel',{color:'#5d686d'}],8.2,.1,0,35.05,-32,{seg:36,bevel:0});s.cyl(ST,7.1,.1,0,35.12,-32,{seg:36,bevel:0});s.tube('chrome',[[0,35,-41],[0,45,-41],[0,45.6,-34],[0,43.4,-33]],.7,{bend:2.4,seg:14});for(const e of [-1,1]){s.cyl('chrome',.9,1.6,e*5,35.8,-40.6,{seg:16});s.box('chrome',1,.7,3.6,e*5,37,-39.4,{r:.25})}s.cyl('chrome',1.5,22,0,18,-37,{seg:18});s.tube('chrome',[[0,8,-37],[0,8,-43]],1.4,{seg:14});
   const p=s.at(11.4,35,-38);p.box(pl('#f2f4f0'),3.4,6.4,3,0,3.2,0,{r:.7,s:3});p.cyl(pl('#5b9fbf'),.7,1.6,0,7.1,0,{seg:14});p.box(pl('#5b9fbf'),1,.7,2.6,0,8.1,.8,{r:.25});p.print(label('SOAP','#5b9fbf','#fff',300,160),2.9,1.6,0,3.4,1.55);
   k.box(['paint',{color:'#b9d0d6',rough:.12,metal:.3}],28,26,.6,-226,66,-43.6,{r:.2});k.box(ST,29.4,27.4,.4,-226,66,-43.8,{r:.2});
   const w=s.at(0,0,0);R.water=keep(w);w.cyl(['glass',{color:'#d9f2fb',clear:.55}],.5,8.6,0,39.4,-33,{seg:12});w.lathe(['glass',{color:'#d9f2fb',clear:.5}],[[3.6,35.3],[2,35.9,.3],[0,36.2]],0,0,-33,{seg:20})}
  {const t=part('bbTowels',-196,60,-40);t.box(WHT,13,16,7,0,0,0,{r:.8,s:3});t.box(['enamel',{color:'#20282c'}],9.4,1,2,0,-7.4,2.9,{r:.2});t.box(pap('#f7f6f0'),8.8,5,.1,0,-9.8,2.7,{r:.02});t.print(label('PAPER TOWELS','#eef0ec',INK,700,130),10.4,2,0,2,3.56)}
  {const c=part('bbCan',-196,0,-24);c.lathe(pl('#6f7c82'),[[9.6,27,.3],[9.9,26.6,.2],[7.8,.6,.8],[0,.5]],0,0,0,{seg:32});c.lathe(['glass',{color:'#eef3f4',clear:.5,rough:.4}],[[10,24.6],[10.2,27.4,.4],[9.2,27.2,.4],[8.6,18]],0,0,0,{seg:32});c.cyl(['enamel',{color:'#2d3539'}],8.8,.1,0,17,0,{seg:32,bevel:0});c.print(label('TRASH','#6f7c82','#fff',420,130),9,2.8,0,15,9.4,[.075,0,0])}
  {const e=part('bbEyewash',-268,0,-30);e.cyl('galv',1.5,37,0,18.5,0,{seg:18});e.cyl('galv',5,.8,0,.4,0,{seg:24});e.lathe(['paint',{color:'#f0c21d',rough:.4}],[[6.4,41,.3],[5.6,38,.8],[2,36.4,.4],[0,36.4]],0,0,0,{seg:32});e.lathe(['paint',{color:'#c89d12',rough:.5}],[[0,38.4],[5,39],[6.2,41]],0,0,0,{seg:32});for(const s of [-1,1]){e.cyl('chrome',.4,3,s*2.4,40,0,{seg:12});e.cyl(pl('#2a8f57'),.9,1,s*2.4,41.8,0,{seg:14})}e.box(['paint',{color:GREEN}],5,2.4,.6,7.4,40,2,{r:.2});e.tube('galv',[[0,34,-1],[0,34,-13]],1);e.box(['paint',{color:GREEN}],16.6,10.6,.3,0,66,-13.6,{r:.1});e.print(label('EYE|WASH',GREEN,'#fff',640,400),16,10,0,66,-13.4);
   const j=e.at();R.jets=keep(j);for(const s of [-1,1])j.tube(['glass',{color:'#d9f2fb',clear:.6}],[[s*2.4,42.2,0],[s*1.9,46.4,0],[s*1.2,47.2,0],[s*.7,45.6,0]],.34,{soft:true,steps:16,seg:8})}
  /* your own hands and two gloves */
  {const q=sc('hands'),SK=['skinTone',{color:'#9c6b48'}],arm=(a,s)=>{a.tube(SK,[[0,-.6,0],[s*.5,-5,1.6],[s*1.4,-9,3.6]],1.42,{soft:true,steps:16,seg:18});a.tube(['cloth',{color:'#47687b'}],[[s*1.2,-8.2,3.2],[s*2.6,-13,6],[s*4.4,-18,9.6]],2.3,{soft:true,steps:16,seg:20});a.ring(['cloth',{color:'#3a5768'}],2.1,.42,s*1.2,-8.1,3.2,{rot:[.5,0,-s*.24],seg:24})},P0=q.part('bbHands');keep(P0);R.hands=P0.group;
   for(const s of [-1,1]){const n=s<0?'L':'R',a=P0.at(s*6.6,0,0,[-.1,0,-s*.1]);arm(a,s);if(s<0){const b=a.part('bbSkin',0,-4.4,1.4);b.cyl(SK,1.45,3.6,-.4,0,0,{rot:[-.34,0,-.1],seg:20})}
    const h=a.at();R['bare'+n]=keep(h);hand(h,s,SK);
    const g=a.part('bbGlove'+n);R['glove'+n]=keep(g);g.group.scale.set(1.09,1.03,1.16);hand(g,s,GLV);blot(g.at(s*.4,2.6,.79,[PI/2,0,0]),0,0,0,.6,['rubber',{color:'#4c4650',rough:.7}]);blot(g.at(-s*.5,6.4,.36,[PI/2,0,0]),0,0,0,.34,['rubber',{color:'#4c4650',rough:.7}]);
    const c=a.part('bbCuff'+n);R['cuff'+n]=keep(c);c.lathe(['rubber',{color:'#2b67b2',rough:.45}],[[1.8,-.5],[1.98,-.8,.2],[2.06,-3.2,.2],[2.26,-3.7,.18],[1.98,-3.8,.1],[1.7,-.6]],0,0,0,{seg:28})}
   const ball=(a,r,m,x,y,z)=>{const b=a.at(x,y,z);keep(b);b.ball(m,r,0,0,0,{seg:18}).scale.set(1.1,.9,.9);b.ball(m,r*.7,r*.6,r*.35,.2,{seg:14});b.ball(m,r*.6,-r*.6,-r*.3,.3,{seg:14});b.tube(m,[[-r*.4,r*.5,r*.4],[r*.2,r*1.1,r*.3],[r*.7,r*.8,.1]],r*.26,{soft:true,steps:12,seg:8});return b.group};
   R.ball1=ball(P0,1.7,GLV,4.6,5.2,1.6);R.ball2=ball(P0,1.9,['rubber',{color:'#8fb9ea',rough:.6}],-4.4,5.6,1.4);R.ball3=ball(q,1.9,['rubber',{color:'#8fb9ea',rough:.6}],-196,19,-22);
   const f=P0.at();R.foam=keep(f);const r=rng(4);for(const s of [-1,1])for(let i=0;i<16;i++)f.ball(['paint',{color:'#f8fbfb',rough:.3}],.3+r()*.45,s*6.4+(r()-.5)*4,1+r()*4.6,.9+r()*.4,{seg:8})}
  /* the spill kit */
  {const q=sc('spill'),b=q.part('bbBench',-168,0,12);b.box(PINE,64,1.6,15,0,17,0,{r:.3});for(const x of [-28,28])b.box(PINE,2,16.4,13,x,8.2,0,{r:.3});b.box(PINE,54,3,1.4,0,11,0,{r:.2});
   const s=q.part('bbSpot',-232,.12,30);R.spot=keep(s);blot(s,0,0,0,4.6,['gloss',{color:'#4d2b27',rough:.5}]);blot(s,7,0,2.6,.9,['gloss',{color:'#4d2b27',rough:.5}]);blot(s,-6.6,0,-2.4,.7,['gloss',{color:'#4d2b27',rough:.5}]);
   const w=q.at(-232,.1,30);R.wetF=keep(w);blot(w,0,0,0,9,['gloss',{color:'#b9d3d8',rough:.05}]);
   const l=q.at(-232,.2,30);R.lay=keep(l);for(const [x,z,t] of [[-3,-1,.2],[3,1.4,-.3],[0,3,.9]])l.box(pap('#eceae1'),9,.35,8.4,x,.2+Math.abs(t)*.3,z,{r:.1,rot:[0,t,0]});blot(l,0,.62,1,2.6,pap('#8c6c62'));
   const y=q.part('bbCone',-268,0,40,[0,.35,0]);for(const e of [-1,1]){y.box(pl('#f3c81e'),11,24,.7,0,12,e*3.4,{r:.3,rot:[-e*.28,0,0]})}y.print(label('KEEP|OUT','#f3c81e',INK,420,420),9,9,0,12.6,3.9,[-.28,0,0]);
   const a=q.part('bbWear',-191,17.9,12);R.wear=keep(a);pairGloves(a.at(-1.5,0,4.4));gogg(a.at(1,0,-3.4));const o=q.part('bbRoll',-176,17.8,11);R.roll=keep(o);rollOf(o);const v=q.part('bbSpray',-161,17.8,12);R.spray=keep(v);spray(v,'#eef3ee','#2463b5',page(420,500,(g,w)=>{g.fillStyle='#2463b5';g.fillRect(0,0,w,190);g.fillStyle='#fff';fit(g,'KILLS',w/2,64,w-30,84);fit(g,'GERMS',w/2,144,w-30,84);g.fillStyle=INK;fit(g,'STAY WET',w/2,284,w-30,84);fit(g,'10 min',w/2,404,w-30,120)}));
   const c=q.part('bbBag',-145,17.8,12);R.bagF=keep(c);c.box(pl('#c9242a',.35),11,1.4,9,0,.7,0,{r:.5,s:3});c.box(pl('#c9242a',.35),10,.9,5,0,1.7,1,{r:.4,s:3});c.box(pap(ORANGE),7.4,7.4,.2,0,5.4,1.2,{r:.03,rot:[-.22,0,0]});c.print(bioM,7,7,0,5.4,1.36,[-.22,0,0]);
   const f=q.at(-206,0,34);R.bagT=keep(f);f.lathe(pl('#c9242a',.35),[[0,14.6],[1.7,14.2,.3],[.9,12.2,.4],[4,10.4,1.4],[6,6,2],[5,.8,1],[0,.4]],0,0,0,{seg:26});f.ring(pl('#f3f3ee'),1,.3,0,12.2,0,{seg:20,thin:8});f.print(bioM,5.4,5.4,0,6,5.95)}
  /* phone and form */
  {const q=sc('eye'),p=q.part('bbPhone',-174,58,-43);p.box(['paint',{color:BLUE}],13,20,.8,0,1,.2,{r:.2});p.box(pl('#e9e8e0'),8.4,9.4,2.2,0,-2,1.5,{r:.5});p.box(pl('#d6d5cc'),2.6,8.8,2,-2.7,-2,3.3,{r:.8,s:3});for(let i=0;i<12;i++)p.box(pl('#3a4146'),1,.8,.5,.6+(i%3)*1.3,.2-Math.floor(i/3)*1.25,2.7,{r:.12});p.print(label('CLINIC|555-0142',BLUE,'#fff',620,280),12,5.4,0,7.6,.7);
   const f=q.part('bbForm',-150,58,-43);f.box(['wood',{color:'#9a6b3c'}],13.6,18.6,.6,0,0,.3,{r:.2});f.print(form1,12,15.5,0,-.6,.7);f.box('steel',4.4,1.4,.8,0,8.4,.8,{r:.2})}

  /* ---------- the first aid corner ---------- */
  {const c=part('bbCounter',10,0,-30.5),M=['paint',{color:'#5f8796',rough:.5}];c.box(M,103,30.4,24,0,18.4,0,{r:.2});c.box(DARK,100,3.4,21,0,1.7,-.6,{r:.1});c.box(['paint',{color:'#d8d6cb',rough:.35}],106,1.8,27,0,35.1,0,{r:.4,s:2});for(let i=0;i<4;i++){c.box(['paint',{color:'#6d98a8',rough:.45}],24.6,28,.8,-38.6+i*25.7,18.6,12.3,{r:.25});c.box('chrome',.6,5,.8,-38.6+i*25.7+(i%2?-9.4:9.4),25,13.2,{r:.2})}}
  {const c=part('bbCabinet',-26,68,-40);c.box(WHT,24,26,7,0,0,0,{r:.5});c.box(WHT,22.6,24.6,.6,0,0,3.6,{r:.3});c.print(P.bbCross(),13,13,0,1.6,3.95);c.print(label('FIRST AID','#eef0ec','#1c8a4e',620,130),18,3.8,0,-8.6,3.95);c.box('chrome',.7,3.4,.9,10,0,4.2,{r:.2})}
  /* four people with their jobs */
  {const q=sc('people'),c=['#1f7a4c','#1d4c66','#6b3f86','#8a5a1c'];[['bbAider','FIRST AIDER','Helps people','who are hurt',-39],['bbCleaner','CLEANER','Cleans up blood','in locker rooms',-5],['bbLaundry','LAUNDRY','Washes towels','with blood on them',29],['bbDesk','TICKETS','Sells tickets.','No cleaning',63]].forEach(([n,t,a,b,x],i)=>{const p=q.at(x,0,42);p.box(['wood',{color:'#8a6238'}],31,21.8,.8,0,11.6,-.5,{r:.2,rot:[-.16,0,0]});p.print(P.bbJob(t,a,b,c[i]),30,20.6,0,11.65,.05,[-.16,0,0]);for(const s of [-1,1])p.box(['wood',{color:'#8a6238'}],1.4,17,1.2,s*9,8,-4.6,{r:.2,rot:[.26,0,0]});if(i<3){const m=p.at(0,26,-1);R.job.push(keep(m));m.print(P.bbCovered(),25,6.6,0,0,0);m.box(pl(GREEN),25.4,7,.3,0,0,-.2,{r:.1})}})}
  /* three cloths */
  {const q=sc('cloths');[['bbCloth1','ROSA','“I am healthy.”','#8b98a0',-22],['bbCloth2','KOFI','Never had a test','#7d8f86',2],['bbCloth3','FROM THE FLOOR','Nobody knows','#99907f',26]].forEach(([n,a,b,c,x])=>{const p=q.part(n,x,36,-29);cloth(p,c);blot(p,1.6,1.27,-1.6,1.15);card(q,P.bbName(a,b),18.4,8,x,25,-15.6,0);const m=card(q,P.bbSame(),18.4,8,x,25,-15.2,0);R.same.push(keep(m))});
   const g=q.part('bbGloveBox',49,36,-28);g.box(pap('#3b82d6'),11,5.4,6.4,0,2.7,0,{r:.15});g.box(pap('#245a9c'),5.4,.1,2.6,0,5.42,0,{r:.02});g.ball(GLV,1.3,0,5.4,0,{seg:14}).scale.set(1.5,.8,.8);g.print(label('GLOVES','#3b82d6','#fff',500,190),9.6,3.6,0,2.6,3.24)}
  /* the big sharps box */
  {const q=sc('box'),b=q.part('bbBox',10,36,-28);const m=sharps(b,13,14,8,7,'bbLid');R.big=m;const f=b.part('bbFull',0,10.8,4.16);f.print(P.bbLine(),6.4,1.07,-2.6,-.55,0);f.box(pl('#d01f1a'),12.6,.3,.16,0,0,-.02,{r:.05});b.print(bioM,5.4,5.4,0,4.4,4.14);
   const g=q.part('bbGloveBox',-24,36,-30);g.box(pap('#3b82d6'),11,5.4,6.4,0,2.7,0,{r:.15});g.box(pap('#245a9c'),5.4,.1,2.6,0,5.42,0,{r:.02});g.ball(GLV,1.3,0,5.4,0,{seg:14}).scale.set(1.5,.8,.8);g.print(label('GLOVES','#3b82d6','#fff',500,190),9.6,3.6,0,2.6,3.24);}
  /* three ways to throw it away */
  {const q=sc('glass'),t=q.part('bbTrash',-14,0,8);t.lathe(pl('#6f7c82'),[[9.6,27,.3],[9.9,26.6,.2],[7.8,.6,.8],[0,.5]],0,0,0,{seg:32});t.lathe(['glass',{color:'#eef3f4',clear:.5,rough:.4}],[[10,24.6],[10.2,27.4,.4],[9.2,27.2,.4],[8.6,18]],0,0,0,{seg:32});t.cyl(['enamel',{color:'#2d3539'}],8.8,.1,0,17,0,{seg:32,bevel:0});t.print(label('TRASH','#f6f4ec',INK,420,170),11,4.4,0,15,9.5,[.075,0,0]);
   const r=q.part('bbRed',22,0,8);const a=bagStand(r,'#c9242a',25);a.tied.visible=false;R.redA=a;r.print(label('RED BAG','#f6f4ec',INK,420,170),11,4.4,0,20.2,6.6);r.print(bioM,7,7,0,11.4,6.3);
   const h=q.part('bbHard',58,0,8);R.hard=sharps(h,17,22,13,11);R.hard.fill(.16);h.print(label('HARD BOX','#f6f4ec',INK,420,170),11,4.4,0,18.4,6.6);h.print(bioM,7,7,0,10.4,6.6);const g=h.at(0,6.6,0);R.inBox=keep(g);const n=rng(3);for(let i=0;i<9;i++)g.plate(['glass',{color:'#8fc6bd',clear:.7}],[[-1.6-n(),-1],[1.4+n(),-1.2+n()*.6],[.4,1.6+n()]],.2,(n()-.5)*11,n()*1.4,(n()-.5)*7,{rot:[-1.3+n()*.6,n()*6,0],bevel:0});
   const s=q.at(-58,0,10);s.cyl(PINE,10,1.4,0,22,0,{seg:28});for(let i=0;i<3;i++){const f=i*2.094+.5;s.tube(PINE,[[Math.cos(f)*5,21.4,Math.sin(f)*5],[Math.cos(f)*9,.3,Math.sin(f)*9]],.8,{seg:8})}}
  /* what goes in the red bag? */
  {const q=sc('sort');const tray=(x,a,b)=>{q.box(ST,19,.6,13,x,36.4,-30,{r:.2});for(const z of [-6.3,6.3])q.box(ST,19,1.3,.5,x,37,-30+z,{r:.15});for(const e of [-9.3,9.3])q.box(ST,.5,1.3,13,x+e,37,-30,{r:.15});card(q,P.bbName(a,b),19.4,8.4,x,24.6,-15.6,0)};tray(-14,'BANDAGE','One dry spot');tray(10,'TOWEL','Soaked. It would drip');tray(34,'GLOVES','No spot on them');
   const b=q.part('bbBand',-14,36.8,-30);b.box(pl('#d9b48c',.7),10,.24,2.8,0,.2,0,{r:.1,rot:[0,.3,0]});b.box(['cloth',{color:'#f3efe4'}],3.4,.3,2.6,0,.26,0,{r:.1,rot:[0,.3,0]});blot(b,0,.43,0,.5);
   const w=q.part('bbWet',10,36.9,-30);R.wetT=keep(w);const m=['gloss',{color:'#28404f',rough:.32}];w.cyl(m,2.5,13,0,2.4,-1.4,{axis:'x',seg:22,bevel:.8});w.cyl(m,2.1,12,.4,2,2.6,{axis:'x',seg:22,bevel:.7});w.cyl(m,1.9,11,-.3,5.2,.4,{axis:'x',seg:22,bevel:.6});R.pud=keep(q.at(10,36.78,-30));Rig.kit(R.pud).box(['gloss',{color:'#3a2f33',rough:.06}],15,.06,10,0,0,0,{r:.02});
   const g=q.part('bbClean',34,36.8,-29);pairGloves(g.at(0,0,2.6));
   const r=q.part('bbRedBag',53,0,0);R.redB=bagStand(r,'#c9242a',27);r.print(label('RED BAG','#f6f4ec',INK,420,170),11,4.4,0,22.4,6.6);r.print(bioM,8,8,0,12.6,6.4)}
  /* the calendar, and two papers */
  {const q=sc('shot'),c=q.part('bbCal',18,68,-43.4);c.box(['wood',{color:'#8a6238'}],48,37.6,.8,0,0,-.1,{r:.2});c.print(cal,46.4,35.6,0,0,.5);
   const y=q.part('bbYes',2,36,-26);R.yes=keep(y);card(y,P.bbPaper('YES',['The whole set','of shots.','You pay $0.'],GREEN),12.6,13.3,0,0,0,-.16);const n=q.part('bbNo',30,36,-26);R.no=keep(n);card(n,P.bbPaper('NO',['Sign the paper.','You may say yes','any time later.'],'#5b666c'),12.6,13.3,0,0,0,-.16)}
  /* the written plan */
  {const q=sc('plan'),p=q.part('bbPlan',4,36,-32,[-.12,0,0]);p.box(['paint',{color:'#8f2417',rough:.5}],31,33.4,.9,0,16.9,-.8,{r:.3});p.box(pap('#eceae0'),29.6,32,.3,0,17,-.2,{r:.05});p.print(P.bbPlanTop(),28.8,6,0,29.6,.02);Object.keys(PLAN).forEach((n,i)=>{const r=p.part(n,0,23.6-i*5.2,.08),m=r.print(P.bbPlan(n),28.4,5.2*.97,0,0,0);m.userData.keep=true;R.rows[n]=m});p.box(ST,34,1.2,5,0,-.2,1,{r:.2});
   const t=q.part('bbToday',29,36,-24,[-.2,-.2,0]);t.box(['wood',{color:'#8a6238'}],12.4,12.6,1.4,0,6.3,-.8,{r:.3});t.print(P.bbToday(),11.4,11.4,0,6.3,0)}
  /* the check after the night shift */
  {const q=sc('check'),o=q.part('bbOld',12,54,-38);R.old=sharps(o,11,13,8,21);R.old.fill(.76);keep(o);R.oldG=o.group;o.box(pl('#d01f1a'),10.6,.3,.16,0,9.9,4,{r:.05});o.print(bioM,5,5,0,4,3.96);q.box(ST,15,1,10,12,53,-38.6,{r:.2});for(const e of [-1,1])q.box(ST,1,7,8,12+e*6,49,-39.6,{r:.2});
   const n=q.part('bbNew',33,36,-27);R.new=sharps(n,11,13,8,22);R.new.fill(0);keep(n);R.newG=n.group;n.box(pl('#d01f1a'),10.6,.3,.16,0,9.9,4,{r:.05});n.print(bioM,5,5,0,4,3.96);
   const c=q.part('bbCard',38,71,-43);c.box(['wood',{color:'#9a6b3c'}],23,21.4,.7,0,0,.2,{r:.2});c.print(chk,21.6,19.7,0,-.2,.62);
   const b=q.part('bbKit',-18,36,-29);const W=['paint',{color:'#1c8a4e',rough:.45}];b.box(W,32,.8,15,0,.4,0,{r:.2});for(const z of [-7.2,7.2])b.box(W,32,5,.7,0,2.8,z,{r:.2});for(const e of [-15.7,15.7])b.box(W,.7,5,15,e,2.8,0,{r:.2});b.box(W,32,15,.8,0,12,-9,{r:.3,rot:[-.24,0,0]});b.print(P.bbCross(),9.6,9.6,0,12.4,-8.2,[-.24,0,0]);b.print(label('GLOVES     GOGGLES     TONGS','#1c8a4e','#fff',1200,130),29,3.1,0,2.8,7.6);for(const e of [-5.2,5.2])b.box(WHT,.4,4,13.6,e,2.6,0,{r:.1});
   const f=b.at();R.fillK=keep(f);for(const [x,c1] of [[-13.2,'#3b82d6'],[-10.4,'#2f6cb4'],[-7.6,'#245a9c']]){f.box(pap(c1),2.5,6.4,11,x,4,0,{r:.1})}gogg(f.at(0,3,1.6));f.box(pap('#f4f4ef'),8,2,5,0,1.8,-3.6,{r:.2});const t=f.at(10.4,4.4,0,[0,PI/2,0]);for(const e of [-1,1])t.box(ST,12.4,.4,.8,0,.4*e,e*.7,{r:.15,rot:[0,e*.1,0]})}

  /* ---------- the mechanical room ---------- */
  {const Y=102,q=sc('ceiling'),grid=['paint',{color:'#f1f1ec',rough:.5}],x0=196,z0=-42;
   for(let i=0;i<=4;i++)q.box(grid,1.2,1.6,76,x0+i*48,Y,z0+38,{r:.1});for(let j=0;j<=2;j++)q.box(grid,192,1.6,1.2,x0+96,Y,z0+j*38,{r:.1});
   const t=q.part('bbTile');for(let i=0;i<4;i++)for(let j=0;j<2;j++){if(i===2&&j===1||i===2&&!j)continue;t.box(['drywall',{color:'#c9c5b6'}],46.6,.9,36.6,x0+i*48+24,Y+.4,z0+j*38+19,{r:.1})}
   {const d=q.part('bbDuct');d.box(['galv',{color:'#b9c2c6'}],190,15,20,x0+96,Y+27,-31,{r:.3});for(let x=20;x<190;x+=44)d.box('galv',1.6,17,22,x0+x,Y+27,-31,{r:.2});for(const x of [50,150])for(const z of [-42,-20])q.cyl('steel',.3,30,x0+x,Y+34,z,{seg:8})}
   q.cyl('copper',1.1,192,x0+96,Y+14,-8,{axis:'x',seg:14});for(let x=8;x<192;x+=48)q.cyl('steel',.25,34,x0+x,Y+17,z0+38,{seg:6});
   const p=q.part('bbPlatform',316,0,-6),YL=['paint',{color:'#f0b21c',rough:.45}];p.box('aluminum',48,2.4,30,0,58,0,{r:.3});for(const x of [-23,23])for(const z of [-14,14]){p.cyl(YL,1.2,99,x,52,z,{seg:14});p.cyl(RUB,2.4,1.8,x,2.4,z,{axis:'x',seg:18})}for(const y of [80,99]){for(const z of [-14,14])p.cyl(YL,1,46,0,y,z,{axis:'x',seg:12});for(const x of [-23,23])p.cyl(YL,1,28,x,y,0,{axis:'z',seg:12})}for(const y of [12,24,36,48])p.cyl(YL,.9,28,23,y,0,{axis:'z',seg:12});for(const z of [-14,14])p.box(YL,46,4,.8,0,61,z,{r:.2});
   q.box(['paint',{color:'#3d5663'}],44,1,15,316,100.6,3,{r:.2});for(const z of [-4.4,10.4])q.box(['paint',{color:'#3d5663'}],44,2,.6,316,101.4,z,{r:.15});
   const n=q.part('bbNeedle',282,Y+1.5,2,[0,.35,0]);R.needle=keep(n);syringe(n,1.55);
   const g=q.part('bbTongs',306,102.6,-1);R.tongs=keep(g);for(const e of [-1,1]){g.box(ST,14,.35,.9,-1,0,e*.8,{r:.15,rot:[0,e*.07,0]});g.box(pl('#22282c'),2.6,.7,1.2,-8.6,0,e*.36,{r:.25})}g.cyl(ST,.9,1.2,6.4,0,0,{axis:'z',seg:16});const h=g.at(5.6,.7,1.2,[0,0,PI/2]);R.grab=keep(h);hand(h.at(0,-3,0),1,GLV);h.tube(['cloth',{color:'#47687b'}],[[0,-4,0],[0,-9,1],[0,-16,4]],1.9,{soft:true,steps:12,seg:18});
   const l=q.part('bbLeather',305,101.4,7);{const a=l.at(0,.4,2.2);a.group.scale.setScalar(.78);pairGloves(a,['cloth',{color:'#b98243'}])}
   const b=q.part('bbThinBag',319,101.4,3);b.box(['glass',{color:'#eef4f4',clear:.55,rough:.3}],8,.5,10,0,.3,0,{r:.2,rot:[0,.2,0]});b.box(['glass',{color:'#eef4f4',clear:.6,rough:.3}],6,.8,6,.4,.7,-.6,{r:.3,rot:[0,-.2,0]});
   const s=q.part('bbPort',331,101.2,3);R.port=sharps(s,8,9,7,31);R.port.fill(.12);s.print(bioM,4.6,4.6,0,3.8,3.56);R.inPort=keep(s.at(0,2.4,0,[0,.5,0]));syringe(Rig.kit(R.inPort),1.2);
   const w=q.part('bbLamp',344,Y+2,-14);w.box(pl('#22282c'),5,4,3,0,2,0,{r:.5,rot:[0,-.7,0]});w.box(['enamel',{color:'#fff6da',glow:'#fff1c8'}],4,3,.3,-1.1,2,1.2,{r:.1,rot:[0,-.7,0]})}
 },{});
 const g=new T.Group();g.add(room);S.refs=R;
 const own=(name,build)=>{const q=Rig.gear(build);q.name=name;q.userData.part=name;q.userData.keep=true;g.add(q);return q};
 S.pan=own('bbPan',k=>{const m=pl('#2c7fb0');k.box(m,12,.6,11,0,.3,0,{r:.2});k.box(m,12,3.6,.6,0,2,-5.4,{r:.2});for(const s of [-1,1])k.plate(m,[[-5.4,0],[5.6,0],[5.6,3.4],[-5.4,.8]],.6,s*5.8,.2,0,{rot:[0,PI/2,0],bevel:.05});k.box(m,2.2,1.4,8,0,2.6,-9.4,{r:.5,s:3});const s=k.at();R.shards=keep(s);const r=rng(12);for(let i=0;i<11;i++)s.plate(['glass',{color:'#8fc6bd',clear:.7}],[[-1.3-r(),-1],[1.2+r(),-1+r()*.6],[.3,1.4+r()]],.2,(r()-.5)*7,1+r()*.9,(r()-.3)*6,{rot:[-1.35+r()*.6,r()*6,0],bevel:0});blot(s,1.6,1.5,1,.4);blot(s,-2,1.6,2.6,.3);const b=k.at(9.4,0,-2);b.box(m,2,1.2,12,0,2.2,0,{r:.5,s:3});b.box(['cloth',{color:'#e9e4d2'}],1.8,1.8,7,0,.9,2.4,{r:.2})});
 const man=(name,o)=>{const m=worker(name,o);g.add(m);return m},W={aider:man('bbAider',{color:'#2f8f5b',pants:'#38424a',skin:'#7a4a2e',hair:'#1f1814',cut:'bun'}),cleaner:man('bbCleaner',{color:'#2f7f92',pants:'#3a4650',skin:'#d8ab86',hair:'#5a3a24',cut:'short',apron:'#27566a'}),laundry:man('bbLaundry',{color:'#8a5aa0',pants:'#3c3f4a',skin:'#a97149',hair:'#2a1c14',cut:'curly'}),desk:man('bbDesk',{color:'#d2a03c',pants:'#4b4038',skin:'#e8c4a4',hair:'#9a5a30',cut:'bob',pose:'hips'}),thuy:man('bbThuy',{color:'#2f7f92',pants:'#3a4650',skin:'#dcb38a',hair:'#191411',cut:'tail',apron:'#27566a'}),omar:man('bbOmar',{color:'#8a5aa0',pants:'#3c3f4a',skin:'#a06a43',hair:'#1c1512',cut:'part'}),lean:man('bbOmar',{color:'#8a5aa0',pants:'#3c3f4a',skin:'#a06a43',hair:'#1c1512',cut:'part',lean:[0,.8]})};
 const see=(o,v)=>{o.visible=!!v},at=(m,p)=>{see(m,p);if(p){m.position.set(p[0]/12,0,p[1]/12);m.rotation.y=p[2]||0}},wear=(m,a,b)=>{see(m.R.glasses,a);see(m.R.gloves,b)};
 const L=(a,b,t)=>a+(b-a)*t,keyed={};const redraw=(k,v,m)=>{if(keyed[k]!==v){keyed[k]=v;m.userData.redraw()}};
 S.set=(v={})=>{Object.assign(now,v);const s=now.scene,n=now;
  for(const k in R.SC)for(const q of R.SC[k])see(q,k.split(',').includes(s));
  const p=s==='people';at(W.aider,p&&[-39,14,.1]);at(W.cleaner,p&&[-5,14,.04]);at(W.laundry,p&&[29,14,-.04]);at(W.desk,p&&[63,14,-.1]);for(const k of ['aider','laundry','desk'])wear(W[k],0,0);wear(W.cleaner,0,0);
  R.job.forEach(q=>see(q,n.crew));R.same.forEach(q=>see(q,n.same));
  /* gloves */
  {const h=n.gl;see(R.gloveL,h<1);see(R.cuffL,h<1);see(R.gloveR,h<2);see(R.cuffR,h<2);see(R.bareL,h>=1);see(R.bareR,h>=2);see(R.ball1,h>=1&&h<2);see(R.ball2,h>=2&&h<3);see(R.ball3,h>=3);see(R.foam,h>=4);const k=clamp(h-3,0,1);R.hands.position.set(-226+L(3,0,k),L(47,37.6,k),L(-6,-27.4,k));R.hands.rotation.x=L(0,-.62,k);R.hands.scale.setScalar(L(1,.86,k))}
  see(R.water,s==='hands'&&n.gl>=4||s==='spill'&&n.sp>=5);see(R.jets,s==='eye'&&n.eye>=1);
  /* the needle */
  {const t=n.tongs,a=clamp(t,0,1),b=clamp(t-1,0,1),e=[306,102.6,-1],f=[291.8,104,4.4],u=[322,119,5.4],w=[340.6,113.6,5.4],T1=t<=1?e.map((q,i)=>L(q,f[i],a)+(i===1?Math.sin(a*PI)*6:0)):b<.5?f.map((q,i)=>L(q,u[i],b*2)):u.map((q,i)=>L(q,w[i],b*2-1));const done=t>=3;R.tongs.position.set(...(done?[306,102.6,-1]:T1));R.tongs.rotation.set(0,done?0:-.24*a,0);see(R.grab,t>.01&&!done);see(R.needle,!done);if(!done&&t>1)R.needle.position.set(T1[0]-9.8,T1[1]-.5,T1[2]-2.4);else R.needle.position.set(282,103.5,2);see(R.inPort,done);R.port.shut(done?1:0)}
  R.big.fill(n.level);R.big.shut(n.lid);
  /* the spill */
  {const k=n.sp;see(R.spot,k<3);see(R.lay,k>=2&&k<3);see(R.wetF,k>=3&&k<5);see(R.wear,k<1);see(R.roll,1);see(R.spray,1);see(R.bagF,k<4);see(R.bagT,k>=4)}
  const T2=s==='spill'?[-146,-16,-.5]:s==='shot'&&[53,-4,-.3];at(W.thuy,T2);wear(W.thuy,s==='spill'&&n.sp>=1&&n.sp<5,s==='spill'&&n.sp>=1&&n.sp<4);
  /* glass */
  see(S.pan,s==='glass');{const q=n.pan||[-58,22.8,10];S.pan.position.set(q[0]/12,q[1]/12,q[2]/12);S.pan.rotation.set(n.pan&&n.pan[3]||0,0,0)}see(R.shards,!n.swept);see(R.inBox,n.swept);R.hard.shut(n.swept?n.lid:0);
  /* the wet towel */
  {const t=n.tow,x=L(10,53,t),y=t<.5?L(36.9,58,Math.sin(t*PI)):L(58,24,(t-.5)*2),z=L(-30,0,t);R.wetT.position.set(x,y,z);R.wetT.scale.setScalar(t>.5?L(1,.8,(t-.5)*2):1);see(R.wetT,t<.98);see(R.redB.open,!n.tied);see(R.redB.tied,n.tied);see(R.pud,t<=0)}
  see(R.yes,n.papers);see(R.no,n.papers);
  at(W.omar,s==='eye'&&n.eye<1&&[-240,16,.3]);at(W.lean,s==='eye'&&n.eye>=1&&[-287,-28,PI/2]);wear(W.omar,0,0);wear(W.lean,0,0);
  if(keyed.plan!==n.plan){keyed.plan=n.plan;R.rows.bbPlDate.material=P.bbPlan('bbPlDate',n.plan?'December 2026':'')}
  {const k=n.chk;R.old.shut(k>=1?1:0);if(k>=2){R.oldG.position.set(-52,0,10);R.newG.position.set(12,54,-38)}else{R.oldG.position.set(12,54,-38);R.newG.position.set(33,36,-27)}R.new.shut(0);see(R.fillK,k>=3)}
  redraw('cal',n.day,cal);redraw('chk',n.chk>3,chk);redraw('form',n.eye>2,form1);return S};
 Object.assign(g.userData,S);const U=g.userData;U.now=now;U.set=S.set;S.set();return g};

/* ---------- the building ---------- */
Rig.places=Rig.places||{};
Rig.places.bbRooms=()=>{
 const L=lampSet(),root=new T.Group(),Q=n=>n/12,Pl={L,pieces:[],group:root,night:.45,look:{...Rig.LOOKS.shop,floor:null,mirror:0,sky:'#b3bdc0',haze:'#b3bdc0',env:.85,exposure:1.02}};root.scale.setScalar(1/12);
 L.uHub.value.set(Q(40),Q(360),Q(-20));L.uPool.value.set(30,90,.78);L.uDeep.value.set(90,400);L.uHaze.value.set('#98a5a9');
 const lamp=(i,x,y,z,color,k,fade)=>{L.uLp.value[i].set(Q(x),Q(y),Q(z),fade);const c=new T.Color(color).multiplyScalar(k);L.uLc.value[i].set(c.r,c.g,c.b)};lamp(0,-215,116,30,'#f4f8ff',.6,.045);lamp(1,20,122,40,'#fff2de',.7,.035);lamp(2,300,150,40,'#fff2de',.7,.04);
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L),shade=(x,y)=>.78+.22*clamp(y/24,0,1),pt={is:'paint',bev:0};
 {const S=pile(11);S.box(-2400,2400,-16,-6,-2400,2400,'#7c8483',{is:'concrete',bev:0});
  for(let x=-310;x<-126;x+=12)for(let z=WALL;z<104;z+=12)S.box(x+.12,Math.min(-125,x+11.88),-6,0,z+.12,z+11.88,((x+310)/12+(z-WALL)/12)%2?'#8e9ea1':'#99a8aa',{is:'coat',bev:.06,vary:.03});
  for(let x=-125;x<181;x+=25.5)for(let z=WALL;z<104;z+=24.6)S.box(x+.12,x+25.38,-6,0,z+.12,z+24.5,((x+125)/25.5+Math.round((z-WALL)/24.6))%2?'#a39a86':'#aca38f',{is:'coat',mottle:.1,bev:.06,vary:.02});
  S.box(181,404,-6,0,WALL,104,'#878d8b',{is:'concrete',mottle:.25,bev:.1});S.box(-316,408,-6,-.6,104,108,'#5f6867',{is:'concrete',bev:.3});piece('floor',null,S.mesh(mat))}
 {const S=pile(5);S.box(-316,-125,0,150,WALL-7,WALL-.8,'#d9e0de',pt);for(let x=-310,i=0;x<-126;x+=9.2,i++)for(let y=0;y<56;y+=9.2)S.box(x+.15,x+9.05,y+.15,y+9.05,WALL-.9,WALL,(i*3+Math.round(y/9.2)*5)%7?'#a9cbc8':'#8fbab6',{is:'coat',bev:.08,vary:.03});S.box(-310,-126,56,58,WALL-.9,WALL+.4,'#4f7f7d',{is:'coat',bev:.2});
  S.box(-125,181,0,150,WALL-7,WALL,'#d8cfb8',pt);S.box(-125,181,0,40,WALL-6,WALL+.2,'#b8ab8c',{...pt,shade});S.box(-125,181,40,42,WALL,WALL+.8,'#7d6f52',{is:'coat',bev:.2});S.box(-125,181,0,5,WALL,WALL+1,'#4e473a',{is:'plastic',bev:.2});
  for(let y=0,r=0;y<176;y+=8,r++)for(let x=181-(r%2)*8;x<404;x+=16)S.box(Math.max(181,x)+.15,Math.min(404,x+15.85),y+.15,y+7.85,WALL-7,WALL,'#98a3a1',{is:'concrete',bev:.12,vary:.05});S.box(181,404,0,176,WALL-7,WALL-.4,'#7f8987',{is:'concrete',bev:0});piece('back',null,S.mesh(mat))}
 for(const [n,x,z,h,c] of [['left',-316,60,120,'#c7d3d1'],['mid1',-128,2,120,'#cfd3c6'],['mid2',178,2,176,'#c6c0ad'],['right',404,60,176,'#8f9a98']]){const S=pile(n.length*9+3);S.box(x,x+6,0,h,WALL-7,z,c,{is:'paint',bev:.2,shade});S.box(x-.6,x+6.6,0,h,z,z+3,'#5b6a6c',{is:'coat',bev:.3});piece(n,[x-1,x+7,0,h,WALL,z+3],S.mesh(mat))}
 return Pl};
})();
