/* Rig gear: a small warehouse with two exits, and the lot outside where people meet. For course/play/get-out.js. Inches in, feet out.
   const g=Rig.Gear.getOut(), S=g.userData;
   The room runs from x -300 to 300 and z -150 (back wall) to 150. The front and right walls are cut away. Exit A is in the left wall at z 30, exit B in the back wall at x 235. The lot is left of the building.
   S.set({...})   leave out what does not change
     way         how wide the lane to exit B is where the pallet stands, in inches. 44 is all of it
     chain       a chain holds the panic bar of exit B          doorA,doorB  0..1 how far each exit stands open, always outward
     signB       0 its sign is dark                             notExit      1 the plain door says that it is no exit
     plan        1 line four of the emergency plan is filled in
     waste       the oily rags and the box beside the can       lid          0..1 the lid of the covered can
     lock        a lock and tag hold the switch of the conveyor off
     oil         a small oil leak under the motor               trio         three extinguishers stand beside it
     ext         where the extinguisher hangs: x on the back wall. null takes it away        gauge  0 needle in the red, 1 in the green
     path        1 draws the walk from the motor to the extinguisher.  S.walk() is that walk in feet, S.hang(ft) the x that gives it
     alarm       1 handle down, horn and light on               fire,smoke   0..1 the waste bin
     routeA,routeB 0..1 arrows along the floor to each exit     crew         'in' 'lane' 'out' or null      you  [x,z,turn] or null
     fighter     1 you, with the extinguisher in your hands. S.refs.fighter is the thing to carry      spray 0..1   sweep -1..1   pin 1 the pin is out
   Rig.places.stockroom   the walls, the roof, the floor and the lot */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const X=300,Z=150,H=144,AZ=30,BX=235,CX=130,PULL=62,MOTOR=[-212,122],BIN=[165,102],WAYX=213,SIGN=[-640,40];

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`},mid=(g,t,x,y,max)=>{g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y,max);g.textAlign='left';g.textBaseline='alphabetic'};
const exitFace=lit=>Rig.print(660,300,(g,w,h)=>{g.fillStyle=lit?'#fdfdf6':'#6d7370';g.fillRect(0,0,w,h);g.fillStyle=lit?'#d3170f':'#4a4644';font(g,262,900);mid(g,'EXIT',w/2,h/2+12,600)},lit?{lit:false}:{roughness:.7});
const plate=(px,h0,bg,fg,lines,o={})=>Rig.print(px,h0,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);if(o.edge){g.strokeStyle=fg;g.lineWidth=o.edge;g.strokeRect(o.edge,o.edge,w-o.edge*2,h-o.edge*2)}g.fillStyle=fg;for(const [t,y,s,wt] of lines){font(g,s,wt||900);mid(g,t,w/2,y,w-36)}},{roughness:.6});
const row=(n,head,line,empty)=>Rig.print(1000,150,(g,w,h)=>{g.fillStyle=empty?'#fff4cf':'#fbfaf5';g.fillRect(0,0,w,h);g.fillStyle='#17567a';g.fillRect(0,0,92,h);g.fillStyle='#fff';font(g,76,900);mid(g,String(n),46,h/2+4);g.fillStyle='#14181b';font(g,50,900);g.fillText(head,116,62);if(line){font(g,42,600);g.fillStyle='#2b3338';g.fillText(line,116,120,w-140)}else{g.strokeStyle='#8d8d86';g.lineWidth=5;g.setLineDash([22,14]);g.beginPath();g.moveTo(116,122);g.lineTo(w-40,122);g.stroke();g.setLineDash([])}},{roughness:.75});
const PLAN=[['Report a fire','Pull the red box. Then call 911 from outside.'],['Get out','Packing: left exit. Stock room: back exit.'],['Before you leave','Dana stops the conveyor. Nobody else stays.'],['After you are out','Meet at the green sign. Rosa counts.'],['Rescue and first aid','Rescue: fire department. First aid: Sam.'],['Questions?','Ask Rosa, the shift lead.']];
const klass=(letters,under,bg='#f4f3ee')=>Rig.print(600,620,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);const col={A:'#1f8a44',B:'#c4211c',C:'#1f5fae',D:'#d59a00'},n=letters.length,s=n>1?128:300;letters.forEach((l,i)=>{const x=w/2+(i-(n-1)/2)*(s+14);g.fillStyle=col[l];g.fillRect(x-s/2,60,s,s*1.3);g.fillStyle='#fff';font(g,s*1.02,900);mid(g,l,x,60+s*.68)});g.fillStyle='#14181b';under.forEach((t,i)=>{font(g,i?40:52,900);mid(g,t,w/2,(n>1?330:512)+i*66,430)})},{roughness:.55});
const gaugeFace=()=>Rig.print(400,400,(g,w)=>{const c=w/2,arc=(a,b,col)=>{g.strokeStyle=col;g.lineWidth=62;g.beginPath();g.arc(c,c,132,a,b);g.stroke()};g.fillStyle='#fbfbf6';g.beginPath();g.arc(c,c,c,0,7);g.fill();arc(PI*.86,PI*1.3,'#d3170f');arc(PI*1.3,PI*1.7,'#1e9a4a');arc(PI*1.7,PI*2.14,'#d3170f');g.fillStyle='#14181b';font(g,40,900);mid(g,'RECHARGE',c,300);font(g,30,800);mid(g,'BELOW GREEN',c,340)},{roughness:.4});
const tagFace=()=>Rig.print(360,600,(g,w,h)=>{g.fillStyle='#fdf6d8';g.fillRect(0,0,w,h);g.fillStyle='#c4211c';g.fillRect(0,60,w,96);g.fillStyle='#fff';font(g,46,900);mid(g,'YEARLY SERVICE',w/2,108,w-30);g.fillStyle='#14181b';font(g,40,800);mid(g,'Done: March',w/2,196);font(g,36,900);mid(g,'MONTHLY LOOK',w/2,262);const m=['J','F','M','A','M','J','J','A','S','O','N','D'];m.forEach((t,i)=>{const x=36+i%4*76,y=296+(i/4|0)*92;g.strokeStyle='#5a5a52';g.lineWidth=3;g.strokeRect(x,y,68,82);g.fillStyle='#14181b';font(g,28,700);g.fillText(t,x+6,y+28);if(i<8){g.strokeStyle='#1f4f9e';g.lineWidth=7;g.beginPath();g.moveTo(x+18,y+54);g.lineTo(x+32,y+70);g.lineTo(x+58,y+34);g.stroke()}})},{roughness:.8});
const meet=()=>Rig.print(720,760,(g,w,h)=>{g.fillStyle='#0f8a4b';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=16;g.strokeRect(20,20,w-40,h-40);g.fillStyle='#fff';const man=(x,y,s)=>{g.beginPath();g.arc(x,y,30*s,0,7);g.fill();g.beginPath();g.roundRect(x-38*s,y+38*s,76*s,120*s,26*s);g.fill();g.fillRect(x-30*s,y+130*s,25*s,110*s);g.fillRect(x+5*s,y+130*s,25*s,110*s)};man(w/2,150,1.25);man(w/2-150,190,1);man(w/2+150,190,1);font(g,108,900);mid(g,'MEETING',w/2,540);mid(g,'POINT',w/2,650)},{roughness:.5});
const carton=()=>Rig.print(400,260,(g,w,h)=>{g.fillStyle='#f5f4ee';g.fillRect(0,0,w,h);g.fillStyle='#14181b';font(g,40,900);g.fillText('PARTS',24,58);for(let i=0;i<42;i++)g.fillRect(24+i*8.2,90,i*7%5+1.6,80);font(g,26,600);g.fillText('This side up',24,218)},{roughness:.8});

Object.assign(Rig.PARTS,{
 goExitA:['Exit on the left','A door straight to the outside, with a lit sign over it.'],goExitB:['Exit at the back','A door straight to the outside, with a sign over it.'],goSignA:['Left exit sign','Lit from inside, with letters 7 inches high.'],goSignB:['Back exit sign','It has to be lit all the time.'],
 goChain:['Chain and padlock','Somebody wanted to keep thieves out.'],goPanic:['Push bar','Lean on it from the inside and the door opens.'],goHinge:['Hinges','On the outside, because the door swings out.'],goPane:['Window in the door','Lets you see what is on the other side.'],goLeafB:['Back door','Steel, hinged at the side.'],goLeafA:['Left door','Steel, hinged at the side.'],
 goCloset:['Plain door','No sign on it.'],goNotExit:['“Not an exit” sign','Tells you before you lose time.'],goDock:['Roll-up door','For trucks and freight.'],goLight:['Emergency light','Runs on a battery when the power goes out.'],
 goPallet:['Pallet of boxes','A delivery that has to go somewhere.'],goBins:['Parts rack','Stands beside the lane, and stays there.'],goBay:['Pallet spot','Marked on the floor, out of the lane.'],goLane:['Exit lane','44 inches wide and always empty.'],goShelf:['Shelves','Stock for the packing table.'],goTotes:['Totes','Empty plastic boxes.'],
 goPlan1:['Line 1, Report a fire','How you tell everybody.'],goPlan2:['Line 2, Get out','Which exit is yours.'],goPlan3:['Line 3, Before you leave','Who shuts something down first, if anyone does.'],goPlan4:['Line 4, After you are out','Where you meet, and who counts.'],goPlan5:['Line 5, Rescue and first aid','Who does it.'],goPlan6:['Line 6, Questions','Who can explain the plan.'],goBoard:['Plan board','The emergency action plan, where everybody can read it.'],
 goSwitch:['Conveyor switch','Turns the power off. A lock on it keeps it off.'],goMotor:['Conveyor motor','It runs on 480 volts and gets warm.'],goOil:['Oil leak','A drip that nobody fixed.'],goConveyor:['Conveyor','Moves boxes to the packing table.'],goRags:['Oily rags','Used to wipe the motor.'],goCan:['Covered metal can','For oily waste. The lid falls shut by itself.'],goBox:['Cardboard box','Open, and full of paper.'],
 goExt:['Fire extinguisher','Dry chemical, for A, B and C.'],goGauge:['Pressure gauge','Shows if there is enough pressure inside to push the powder out.'],goPin:['Pin and seal','Keeps the handle from being squeezed by accident.'],goTag:['Service tag','Shows the yearly service and the monthly looks.'],goHose:['Hose','Aims the powder.'],goLabel:['Label','Shows which fires it is made for.'],
 goWater:['Silver one, A','Water under pressure.'],goAbc:['Red one, A B C','Dry chemical powder.'],goMetal:['Yellow one, D','Powder for burning metal.'],
 goPull:['Alarm pull box','Pull the handle down and the whole building hears it.'],goHorn:['Alarm horn and light','Loud, and it flashes for people who cannot hear it.'],goBin:['Waste bin','Paper and tape from the packing table.'],goTable:['Packing table','Where you work.'],
 goYou:['You','At your place by the packing table.'],goFighter:['You, with the extinguisher','Trained this year, and named in the plan.'],goCrew:['The others','They work here with you.'],goPath:['The walk','The way your feet have to go, around things.'],goRouteA:['Way to the left exit','Shortest from the packing table.'],goRouteB:['Way to the back exit','The second way out.'],
 goMeet:['Meeting point','Far enough from the building, and always the same place.'],goCar:['Parked car','Not a place to wait.']});

const STEEL=['paint',{color:'#8b9498',rough:.5}],DARK=['paint',{color:'#30393f'}],DOOR=['paint',{color:'#3d6f7c',rough:.45}],FRAME=['paint',{color:'#2b3b43',rough:.5}],CARD=['paper',{color:'#b98d5c',rough:.92}],CARD2=['paper',{color:'#a97e50',rough:.92}],TAPE=['paper',{color:'#d8c08f'}],RED=['gloss',{color:'#c41a1f',rough:.3}],BLK=['plastic',{color:'#1a1d20',rough:.5}],YEL=['paint',{color:'#f2c230',rough:.55}],BLUE=['plastic',{color:'#2c6db0',rough:.5}],GRAY=['plastic',{color:'#6f7b82',rough:.55}];
/** A carton with tape over the top and a label in front. */
const box=(k,w,h,d,x,y,z,o={})=>{const q=k.at(x,y,z,[0,o.turn||0,0]);q.box(o.dark?CARD2:CARD,w,h,d,0,h/2,0,{r:.25});q.box(TAPE,2.4,h*.34,d+.12,0,h*.86,0,{r:.04,s:1});q.box(TAPE,2.4,.12,d,0,h+.02,0,{r:.04,s:1});if(o.label!==false)q.print(P.goCarton||(P.goCarton=carton()),Math.min(8,w*.5),Math.min(5.2,h*.45),w*.18,h*.4,d/2+.06)};
/** An extinguisher standing at zero, front to +z. names puts its pieces under their own names. */
function bottle(k,o={}){
 const {body=RED,r=2.7,h=16,label=klass(['A','B','C'],['DRY CHEMICAL','Powder']),names=false}=o,N=(n)=>names?k.part(n):k.at(0,0,0),out={};
 k.lathe(body,[[0,h],[r*.42,h-.1,.3],[r*.97,h-1.9,1.4],[r,1,.5],[r*.86,.15,.15],[0,.3]],0,0,0,{seg:36,steps:5});const L=N('goLabel');L.lathe(label,[[r+.03,h-3.4],[r+.03,h-3.4-r*2.8]],0,0,0,{from:-1.25,arc:2.5,seg:30});
 k.cyl('chrome',r*.32,1.2,0,h+.4,0,{seg:24});k.box('aluminum',1.3,1.5,1.8,0,h+1.6,0,{r:.14});
 k.box(BLK,.85,.26,4.8,0,h+2.5,1.2,{r:.1,rot:[.1,0,0]});k.box(BLK,.85,.26,5,0,h+3.8,1.1,{r:.1,rot:[-.16,0,0]});
 const g=N('goGauge');g.cyl('chrome',1.18,.42,-1.75,h+1.5,.95,{axis:'z',seg:36});g.many(P.goGauge||(P.goGauge=gaugeFace()),new T.CircleGeometry(1.06,40),[[-1.75,h+1.5,1.18,0,0,0]]);const nd=g.at(-1.75,h+1.5,1.22);nd.group.userData.keep=true;out.needle=nd.group;nd.box(['plastic',{color:'#0f1113'}],.1,.95,.05,0,.36,0,{r:.02});nd.cyl(['plastic',{color:'#0f1113'}],.14,.08,0,0,0,{axis:'z',seg:14});g.box('chrome',1.1,.5,.5,-.8,h+1.5,.4,{r:.1});
 const p=N('goPin');p.group.userData.keep=true;out.pin=p.group;p.cyl('steel',.1,2.4,.7,h+3.1,-.1,{axis:'x',seg:10});p.ring('steel',.72,.09,2.5,h+3.1,-.1,{axis:'z',seg:28});p.wire(['plastic',{color:'#e8b80f'}],[[1.8,h+3.1,-.1],[1.7,h+2.5,.7],[1.2,h+1.9,1],[.7,h+2.4,.9],[1.5,h+3.2,.2]],.08,{seg:6,steps:24});
 const t=N('goTag');if(o.tag){const q=t.at(3.9,h-1.4,1.7,[0,-.12,-.04]);q.box(['paper',{color:'#fdf6d8'}],3.3,5.5,.06,0,-2.7,0,{r:.02,s:1});q.print(P.goTag||(P.goTag=tagFace()),3.3,5.5,0,-2.7,.05);t.wire('steel',[[1,h+1.2,.6],[2.6,h+.6,1.3],[3.9,h-1.5,1.7]],.05,{seg:5})}
 const s=N('goHose');if(!o.nohose){s.tube(['rubber',{color:'#121416'}],[[.6,h+1.5,-.3],[r+.8,h+1.3,-.3],[r+1.1,h-3,0],[r+.75,5.4,.3]],.42,{bend:1.5,seg:10});s.cyl(BLK,.62,2.8,r+.72,4.1,.3,{r2:.5,seg:16})}
 out.top=h;return out}

/** A steel exit door in its frame, facing +z, its middle at x 0. Hinged at the right, and it swings away from you. */
function exit(k,ref,ab){
 const f=k;for(const s of [-1,1])f.box(FRAME,3,83,8,s*19.6,41.5,-3,{r:.3});f.box(FRAME,42.2,3,8,0,82.6,-3,{r:.3});f.box('aluminum',36,.5,7,0,.25,-3,{r:.1});
 const leaf=f.part(ab==='B'?'goLeafB':'goLeafA',18,0,-1);leaf.group.userData.keep=true;ref.leaf=leaf.group;const d=leaf.at(-18,0,0);
 d.box(DOOR,35.4,80,1.8,0,40.6,-.9,{r:.2});const w=d.part('goPane');w.box(FRAME,8.4,26,.5,-8,58,.15,{r:.15});w.box(['enamel',{color:'#a9c6d2',rough:.12}],6.4,24,.3,-8,58,.4,{r:.1});
 d.box(['steel'],32,9,.14,0,6,.05,{r:.03,s:1});const b=d.part('goPanic');for(const x of [-14.4,14.4])b.box(['steel'],4,5,2.6,x,38,1.4,{r:.4});b.box(['paint',{color:'#d7dcdc',rough:.35}],26,2.8,1.6,0,38,2.8,{r:.5});b.print(plate(520,70,'#d7dcdc','#b3151c',[['PUSH TO OPEN',38,50]]),13,1.75,0,38,3.64);
 const h=f.part('goHinge');for(const y of [12,41,70])h.cyl('steel',.7,5,18.3,y,-2.6,{seg:14})
 const s=f.part(ab==='B'?'goSignB':'goSignA',0,93,0);s.box(['paint',{color:'#22292e'}],23.4,11.4,3.4,0,0,1.6,{r:.4});const lit=s.at(0,0,3.36),dim=s.at(0,0,3.36);lit.group.userData.keep=dim.group.userData.keep=true;lit.print(P.goExitLit||(P.goExitLit=exitFace(true)),22,10,0,0,0);dim.print(P.goExitDim||(P.goExitDim=exitFace(false)),22,10,0,0,0);ref.lit=lit.group;ref.dim=dim.group;
 const l=f.part('goLight',0,109,0);l.box(['plastic',{color:'#dcdad0'}],13,5,3.6,0,0,1.8,{r:.5});for(const q of [-1,1]){l.cyl(['plastic',{color:'#dcdad0'}],2.6,2.6,q*4.6,3.6,3.4,{axis:'z',seg:22});l.cyl(['enamel',{color:'#eef3f2',rough:.1}],2.2,.3,q*4.6,3.6,4.8,{axis:'z',seg:22})}
 return f}

G.getOut=()=>{const R={A:{},B:{}};const g=Rig.gear((k,part)=>{
 /* the two exits, the plain door and the roll-up door */
 {const a=part('goExitA',-X,0,AZ,[0,PI/2,0]);exit(a,R.A,'A');const b=part('goExitB',BX,0,-Z);exit(b,R.B,'B')}
 {const c=part('goChain',BX,38,-Z+3);c.group.userData.keep=true;R.chain=c.group;const n=15,pt=i=>{const t=i/(n-1);return[mix(-11,-22.6,t),-4.6*4*t*(1-t)*.8-(1-t)*1.4,mix(3,3.2,t)]};for(let i=0;i<n;i++){const [x,y,z]=pt(i);c.ring('steel',.98,.24,x,y,z,{rot:[i%2?PI/2:.35,0,.5-i*.07],thin:6,seg:16})}for(let i=0;i<5;i++)c.ring('steel',.98,.24,-11+(i%2)*.2,-1.6+i*1.0,1.4+Math.sin(i/4*PI)*2.6,{rot:[i%2?PI/2:0,i%2?0:PI/2,0],thin:6,seg:16});
  c.box('galv',2.2,5,.4,-23.2,0,2,{r:.1});c.ring('steel',1.3,.3,-23,0,3,{rot:[0,0,PI/2],thin:8,seg:20});const l=c.at(-17,-7.6,3.7,[0,0,.12]);l.box('brass',4.2,3.6,1.5,0,-1.6,0,{r:.35});l.tube('chrome',[[-1.35,0,0],[-1.35,2.7,0],[1.35,2.7,0],[1.35,0,0]],.38,{bend:1.3,seg:12});l.box(BLK,.5,1.1,.1,0,-1.9,.78,{r:.05})}
 {const c=part('goCloset',CX,0,-Z);for(const s of [-1,1])c.box(FRAME,3,83,3,s*19.6,41.5,.6,{r:.3});c.box(FRAME,42.2,3,3,0,82.6,.6,{r:.3});c.box(DOOR,36,81,1.6,0,40.6,.2,{r:.2});c.box('steel',2.2,6,.3,-14,38,1.2,{r:.1});c.ball('chrome',1.5,-14,38.6,3,{seg:18});c.cyl('chrome',.6,2,-14,38.6,2,{axis:'z',seg:12});
  const n=part('goNotExit',CX,58,-Z+1.2);n.group.userData.keep=true;R.notExit=n.group;n.print(plate(640,330,'#f2c230','#14181b',[['NOT AN EXIT',118,92],['Supply closet',236,62,800]],{edge:12}),19,9.8,0,0,.1)}
 {const d=part('goDock',-120,0,-Z);const m=['paint',{color:'#a7afb0',rough:.55}];d.box(FRAME,4,110,4,-50,55,1,{r:.3});d.box(FRAME,4,110,4,50,55,1,{r:.3});for(let i=0;i<9;i++)d.box(m,96,11.7,1.4,0,6+i*12,.4,{r:.35});d.box(FRAME,108,14,13,0,116,5,{r:.6});d.box(YEL,5,30,5,-56,15,4,{r:.6});d.box(YEL,5,30,5,56,15,4,{r:.6});d.print(plate(900,170,'#1d3440','#ffffff',[['TRUCKS ONLY',88,104]]),40,7.6,0,72,1.2)}

 /* the lanes, painted on the floor */
 {const l=part('goLane');l.box(YEL,X+BX+22,.14,2.4,(BX+22-X)/2,.07,AZ+23.2,{r:.02,s:1});l.box(YEL,X+BX-22,.14,2.4,(BX-22-X)/2,.07,AZ-23.2,{r:.02,s:1});for(const [x,a,b] of [[BX-23.2,-Z,AZ-22],[BX+23.2,-Z,AZ+24.4]])l.box(YEL,2.4,.14,b-a,x,.07,(a+b)/2,{r:.02,s:1});
  const m=plate(900,200,'#8d9190','#e9d489',[['KEEP CLEAR',104,130]]);l.print(m,60,13,-60,.09,AZ,[-PI/2,0,0]);l.print(m,60,13,BX,.09,-34,[-PI/2,0,PI/2]);
  const b=part('goBay'),w=['paint',{color:'#e8ebe8'}];for(const x of [260.6,298.6])b.box(w,1.8,.13,56,x,.07,-80,{r:.02,s:1});for(const z of [-108,-52])b.box(w,39.8,.13,1.8,279.6,.07,z,{r:.02,s:1})}
 {const p=part('goPallet',0,0,-80);p.group.userData.keep=true;R.pallet=p.group;const w=['wood',{color:'#b08a58'}];for(const x of [-18.2,0,18.2])p.box(w,2.6,3.6,46,x,2.4,0,{r:.12});for(let i=0;i<7;i++)p.box(w,39,.8,5,0,4.6,-20.4+i*6.8,{r:.1});for(const z of [-20,0,20])p.box(w,39,.7,4.4,0,.4,z,{r:.1});
  for(const [x,z,q] of [[-9.6,-11.4,0],[9.8,-11.6,1],[-9.8,11.6,1],[9.6,11.4,0]]){box(p,18.4,15,21.6,x,5,z,{dark:q});box(p,18.2,15,21.4,x+(q?.4:-.3),20.1,z,{dark:!q})}box(p,20,11,18,-7,35.2,6,{turn:.12,dark:1})}
 {const s=part('goBins',191,0,-76);for(const x of [-18,18])for(const z of [-34,34])s.box(DARK,1.6,27,1.6,x,13.5,z,{r:.2});for(const y of [5,24])s.box(STEEL,37,1.4,70,0,y,0,{r:.2});for(const y of [5.7,24.7])for(let i=0;i<6;i++){const q=(i+(y>9?1:0))%3?BLUE:GRAY;for(const x of [-8.8,8.8])s.box(q,15.6,9,10,x,y+4.6,-28+i*11.2,{r:.7})}}
 {const s=part('goShelf',-X+13,0,-84);for(const z of [-62,0,62])for(const x of [-10.6,10.6])s.box(DARK,2,98,2,x,49,z,{r:.2});for(const y of [6,34,62,90])s.box(STEEL,23,1.8,126,0,y,0,{r:.2});const r=rng(5);for(const y of [6.9,34.9,62.9])for(let i=0;i<6;i++){const h=12+r()*9,w=15+r()*3;if(r()<.12)continue;box(s,18,h,w,0,y,-51+i*20.4,{dark:r()<.5,label:false})}}
 {const t=part('goTotes');for(let i=0;i<4;i++)for(const y of [0,11.6]){if(i===3&&y)continue;t.box(i%2?GRAY:BLUE,20,10.6,17,218+i*22.4,y+5.4,71,{r:.9});t.box(i%2?GRAY:BLUE,21.4,1.4,18.4,218+i*22.4,y+10.6,71,{r:.4})}}

 /* the packing table, the conveyor and its motor */
 {const t=part('goTable',-5,0,107);t.box(['wood',{color:'#c79a63'}],92,1.8,31,0,35,0,{r:.3});for(const x of [-43,43])for(const z of [-13,13])t.box(DARK,2.2,34,2.2,x,17,z,{r:.2});t.box(STEEL,86,1.2,26,0,8,0,{r:.2});box(t,17,12,14,-24,36,1,{turn:.1});box(t,12,8,10,2,36,-4,{dark:1,turn:-.2});for(let i=0;i<4;i++)t.box(i%2?CARD:CARD2,26,.7,20,-20,9+i*.75,0,{r:.05,s:1});t.lathe(['plastic',{color:'#d7b061'}],[[1.2,1.2],[2.6,1.2,.1],[2.6,-1.2,.1],[1.2,-1.2]],22,38.6,3,{axis:'z',seg:28});t.box(BLK,3,3.4,7,22,37.4,3,{r:.5})}
 {const c=part('goConveyor',-165,0,98);for(const z of [-13,13]){c.box(['paint',{color:'#3f7fae'}],132,4.6,1.6,0,28,z,{r:.3})}for(const x of [-58,0,58])for(const z of [-12,12])c.box(['paint',{color:'#3f7fae'}],2.6,26,2.6,x,13,z,{r:.2});c.many('galv',form.cyl(1.1,24,{seg:10,bevel:0}),Array.from({length:44},(_,i)=>[-64+i*2.98,29.2,0,PI/2,0,0]));box(c,16,12,15,-34,30.4,0);box(c,14,9,14,14,30.4,1,{dark:1})}
 {const d=part('goSwitch',-176,0,113);d.box(STEEL,1.6,28,1.4,0,14,-.6,{r:.2});d.box(['paint',{color:'#747e83',rough:.5}],8,11,3.6,0,22,1.4,{r:.4});d.print(plate(300,120,'#14181b','#ffffff',[['CONVEYOR',64,48]]),6.4,2.5,0,25.4,3.24);d.box(RED,1.8,4.6,1.4,1.4,20,3.8,{r:.3});
  const l=d.at(1.4,0,4.6);l.group.userData.keep=true;R.lock=l.group;l.tube('chrome',[[-.8,17.4,0],[-.8,19,0],[.8,19,0],[.8,17.4,0]],.2,{bend:.7,seg:8});l.box(RED,2.4,2.4,1.1,0,16.2,0,{r:.3});l.print(plate(300,420,'#f6f4ee','#c4211c',[['LOCKED',110,64],['OUT',190,64],['Dana',320,56,700]]),3.2,4.5,-2.6,14.6,.5)}
 {const m=part('goMotor',MOTOR[0],0,MOTOR[1]);m.box(DARK,24,2,14,0,2.4,0,{r:.3});for(const x of [-9,9])m.box(DARK,3,2,13,x,.9,0,{r:.2});const b=['paint',{color:'#5b6d78',rough:.5}];m.cyl(b,5.2,14,1,9,0,{axis:'x',seg:32});for(let i=0;i<9;i++)m.cyl(b,5.7,.45,-4.4+i*1.4,9,0,{axis:'x',seg:32,bevel:.05});m.cyl(DARK,5.5,2.6,9,9,0,{axis:'x',seg:32});m.box(b,5,3.4,4.6,1,14.4,2,{r:.4});m.box(YEL,7,17,11,-10,11.6,-5,{r:.8});m.box(YEL,7,12,8,-10,22,-10,{r:.8});m.tube(['powder',{color:'#30363a'}],[[1,16,2],[1,20,2],[8,20,-3],[8,24,-8]],.6,{bend:1.6});m.print(plate(300,170,'#f2c230','#14181b',[['480 V',84,96]]),4.4,2.5,1,14.6,4.36)}
 {const o=part('goOil',MOTOR[0]+12,0,MOTOR[1]+10);o.group.userData.keep=true;R.oil=o.group;const q=['enamel',{color:'#120d07',rough:.42}];const blob=[[0,9],[5,8],[10,4],[11,-1],[7,-5],[1,-6],[-6,-5],[-10,-1],[-8,5]].map(([x,y])=>[x,y,4]);o.plate(q,blob,.16,0,.1,0,{rot:[-PI/2,0,0],bevel:.05});o.plate(q,blob.map(([x,y])=>[x*.3,y*.3,1]),.16,14,.1,3,{rot:[-PI/2,0,.4],bevel:.05})}
 /* oily waste: the can, the box beside it */
 {const c=part('goCan',-100,0,130),m=['gloss',{color:'#c3201d',rough:.35}];c.lathe(m,[[7.6,20.5],[8,20.4,.2],[8,1.4,.3],[7.4,1.3],[7.4,.3],[0,.3]],0,0,0,{seg:36});c.lathe(BLK,[[7.4,20],[7.4,2],[0,2]],0,0,0,{seg:30});for(const y of [5,16])c.ring(m,8.05,.22,0,y,0,{thin:6,seg:36});c.lathe(plate(1000,300,'#f2c230','#14181b',[['OILY WASTE',100,112],['Keep the lid shut',214,74,800]]),[[8.08,14.6],[8.08,7.6]],0,0,0,{from:-1.35,arc:2.7,seg:32});c.box(BLK,5,.8,5,0,1,9.6,{r:.3});
  const l=c.at(0,20.6,-7.8);l.group.userData.keep=true;R.lid=l.group;l.lathe(m,[[0,2.4],[5,2.1,1],[8.4,.5,.3],[8.4,0],[0,.3]],0,0,7.8,{seg:36});l.box(BLK,4,1,1.6,0,.6,-.2,{r:.2})}
 {const b=part('goBox',-68,0,134);b.group.userData.keep=true;R.box=b.group;b.box(CARD,18,.6,14,0,.4,0,{r:.1});for(const z of [-7,7])b.box(CARD,18,13,.5,0,6.5,z,{r:.1});for(const x of [-9,9])b.box(CARD2,.5,13,14,x,6.5,0,{r:.1});b.box(CARD,18,.4,6,0,12.2,9.8,{r:.1,rot:[.7,0,0]});b.box(CARD2,6,.4,14,-11.6,12.2,0,{r:.1,rot:[0,0,.7]});for(let i=0;i<9;i++)b.ball(['paper',{color:i%2?'#e9e4d6':'#d9d2bf'}],3,-5.6+i%3*5.4,9.4+i%2,-3.6+(i/3|0)*3.8,{seg:8})}
 {const t=part('goWater',-172,0,133);t.group.userData.keep=true;const u=part('goAbc',-148,0,133);u.group.userData.keep=true;const v=part('goMetal',-122,0,133);v.group.userData.keep=true;R.trio=[t.group,u.group,v.group];const a=bottle(t,{body:['stainless',{rough:.32}],r:3.5,h:20,label:klass(['A'],['WATER'])}),b=bottle(u,{r:3,h:18}),c=bottle(v,{body:['gloss',{color:'#e9b20e',rough:.32}],r:3.9,h:21,label:klass(['D'],['METAL FIRES'])});R.greens=[a.needle,b.needle,c.needle]}

 /* on the back wall: the plan, the alarm and the extinguisher */
 {const b=part('goBoard',-226,62,-Z);b.box(['wood',{color:'#7a5a3a'}],48,50,1.4,0,0,.7,{r:.4});b.box(['paper',{color:'#c9d3d2'}],45,47,.3,0,0,1.5,{r:.05,s:1});b.print(plate(1000,140,'#17567a','#ffffff',[['IF THERE IS A FIRE',74,88]]),41,5.7,0,19.6,1.72);
  PLAN.forEach(([h,l],i)=>{const y=13-i*6.55,q=part('goPlan'+(i+1),-226,62+y,-Z+1.74);q.print(row(i+1,h,l),41,6.15,0,0,0);if(i===3){const f=q.group.children[0];f.userData.keep=true;f.position.z=0;R.line4=f;const e=q.at(0,0,.04);e.group.userData.keep=true;R.gap4=e.group;e.print(row(4,h,'',true),41,6.15,0,0,0)}})}
 {const p=part('goPull',PULL,48,-Z);p.box(['gloss',{color:'#c41a1f',rough:.35}],8,10.6,3,0,0,1.5,{r:.5});p.print(plate(420,140,'#c41a1f','#ffffff',[['FIRE',72,104]]),6.6,2.2,0,3.6,3.06);p.print(plate(420,110,'#c41a1f','#ffffff',[['PULL DOWN',58,68]]),6.6,1.7,0,-4,3.06);p.print(plate(700,260,'#ffffff','#c41a1f',[['FIRE ALARM',134,112]],{edge:12}),15,5.6,0,10.8,.4);const h=p.at(0,1.6,3.1);h.group.userData.keep=true;R.handle=h.group;h.box(['plastic',{color:'#f4f3ee'}],5.4,1.5,1.1,0,0,.5,{r:.3});h.box(['plastic',{color:'#f4f3ee'}],1.5,3,1,0,-1.4,.4,{r:.3})}
 {const h=part('goHorn',PULL,88,-Z);h.box(['gloss',{color:'#c41a1f',rough:.35}],8,9,2.4,0,0,1.2,{r:.6});h.cyl(['plastic',{color:'#7d1013'}],2.8,.4,0,-1.8,2.5,{axis:'z',seg:28});for(let i=-2;i<=2;i++)h.box(BLK,4,.24,.3,0,-1.8+i*.8,2.72,{r:.05});h.box(['enamel',{color:'#eef3f4',rough:.08}],5.6,2.2,1.6,0,2.7,2.8,{r:.5})}
 {const e=part('goExt',0,26,-Z+4.3);e.group.userData.keep=true;R.ext=e.group;const b=bottle(e,{names:true,tag:true});R.needle=b.needle;R.pinWall=b.pin;e.box('steel',2.4,9,.5,0,12,-3.4,{r:.1});e.box('steel',2,1,3,0,15.6,-1.8,{r:.1});e.print(plate(520,760,'#c41a1f','#ffffff',[['FIRE',150,150],['EXTIN-',300,120],['GUISHER',430,112],['▼',620,190]]),13,19,0,38,-4)}
 /* the bin where it starts */
 {const b=part('goBin',BIN[0],0,BIN[1]);b.lathe(['paint',{color:'#4a555c',rough:.5}],[[8.6,23],[9.2,23,.2],[7.6,.6,.3],[0,.4]],0,0,0,{seg:36});b.lathe(BLK,[[8.5,22.6],[7.2,3],[0,3]],0,0,0,{seg:30});b.ring(['paint',{color:'#4a555c'}],9,.4,0,23,0,{thin:8,seg:36});const r=rng(8);for(let i=0;i<13;i++){const a=r()*6.28,q=r()*5.4;b.ball(['paper',{color:i%3?'#d8d1bd':'#b98d5c'}],2.4+r()*1.2,Math.cos(a)*q,18.4+r()*3.4,Math.sin(a)*q,{seg:8})}}
 /* outside: the sign and two cars */
 {const s=part('goMeet',SIGN[0],0,SIGN[1]);s.cyl('galv',1.5,98,0,49,-1.6,{seg:16});s.box(['paint',{color:'#e8ebe8'}],34,36,.6,0,82,0,{r:.2});s.print(meet(),33,34.8,0,82,.34);s.print(meet(),33,34.8,0,82,-.34,[0,PI,0]);const w=['paint',{color:'#1fa25c'}];for(const x of [-84,84])s.box(w,4,.2,124,x,.1,16,{r:.02,s:1});for(const z of [-46,78])s.box(w,172,.2,4,0,.1,z,{r:.02,s:1})}
 for(const [i,x,c] of [[0,-820,'#7d2f2b'],[1,-930,'#55697a']]){const v=k.part('goCar',x,0,-190+i*4),b=['gloss',{color:c,rough:.25}];v.box(b,66,20,170,0,22,0,{r:7,s:4});v.box(['enamel',{color:'#17222b',rough:.1}],58,18,88,0,39,-8,{r:7,s:4});v.box(b,52,3,62,0,47.4,-10,{r:1.4});for(const q of [-1,1]){for(const z of [-54,54]){v.cyl(['rubber'],12.4,8,q*30,12.4,z,{axis:'x',seg:26});v.cyl('aluminum',7,8.4,q*30.2,12.4,z,{axis:'x',seg:18})}v.box(['enamel',{color:'#f3f1e4',rough:.1}],13,5,1.4,q*22,24,84.6,{r:.6})}v.box(BLK,60,5,3,0,13,84.4,{r:1})}
 },{});
 const root=g.children[0],S=g.userData;S.refs=R;

 /* ---------- people ---------- */
 const man=(name,o,parent=g)=>{const q=new T.Group();q.name=name;q.userData.part=name;q.userData.keep=true;q.add(G.person({sit:false,...o}));parent.add(q);return q};
 const HI='#d5dc2a',you=man('goYou',{color:HI,pants:'#39424b',pose:'stand',cut:'short',fine:.5});
 const crew=new T.Group();crew.name='goCrew';crew.userData.part='goCrew';crew.userData.keep=true;g.add(crew);
 const LOOKSL=[['#3f6f96','bun','#c58f6c','#2b2019'],['#a5533b','bald','#8a5a3c','#2b2019'],['#5d7f57','tail','#e0b894','#5b3b22'],['#7a6a9a','curly','#a87450','#1d1613']];
 const mates=LOOKSL.map(([color,cut,skin,hair],i)=>{const q=new T.Group();q.userData.keep=true;q.add(G.person({color,cut,skin,hair,pants:i%2?'#3b3f45':'#4b4a42',sit:false,pose:i===2?'hips':i?'stand':'cup',fine:.25}));crew.add(q);return q});
 const list6=Rig.gear(k=>{const q=k.at(0,46,16.5,[-.95,0,0]);q.box(['wood',{color:'#8a6238'}],9,12.5,.25,0,0,0,{r:.1});q.box(['paper',{color:'#fbfaf5'}],8,10.6,.08,0,-.4,.18,{r:.02,s:1});q.box('steel',3.4,1,.5,0,5.6,.25,{r:.1})});list6.userData.keep=true;mates[0].add(list6);
 const SPOT={in:[[-190,66,0],[-120,62,.2],[-52,-84,PI*1.1],[-250,-60,-PI/2]],lane:[[-105,34,-PI/2],[-160,22,-PI/2],[-214,36,-PI/2],[-266,28,-PI/2]],out:[[-640,68,-.15],[-694,104,2.2],[-586,98,-2.1],[-676,142,2.7]]};

 /* you, with the extinguisher. It stands right in the stage, so it can be carried. */
 const fighter=man('goFighter',{color:HI,pants:'#39424b',pose:'cup',cut:'short',fine:.5});R.fighter=fighter;
 {const e=Rig.gear(k=>{const q=k.at(7.4,27.6,17);q.group.userData.keep=true;R.hand=bottle(q,{nohose:true});k.tube(['rubber',{color:'#121416'}],[[7.4,45.2,17],[2,46.6,21],[-4,44,24],[-6.4,47.4,19]],.45,{soft:true,steps:26,seg:9});k.cyl(BLK,.75,5,-6.4,47,21.6,{rot:[PI/2+.3,0,0],r2:.55,seg:16})});fighter.add(e);R.hand.needle.rotation.z=0}
 const spray=Rig.plume({at:[-6.4/12,46.2/12,24/12],dir:[0,-.42,1],len:5,wide:1.3,n:150,size:1.25,gap:.0,life:.75,alpha:.95,color:'#f0e6ae',rise:-.05,on:0});fighter.add(spray);

 /* rags: loose too */
 const rags=new T.Group();rags.name='goRags';rags.userData.part='goRags';rags.userData.keep=true;rags.add(Rig.gear(k=>{const c=['cloth',{color:'#a8563d'}],d=['cloth',{color:'#5b4030'}];for(const [m,x,y,z,s] of [[c,0,1.4,0,3.4],[d,2.6,1.1,1.4,2.6],[c,-2.8,1,1,2.6],[d,-.6,2.2,-1.6,2.4],[c,1.8,2.2,-.8,2.2]]){const o=k.ball(m,s,x,y,z,{seg:12});o.scale.set(1.15,.55,1)}}));g.add(rags);R.rags=rags;

 /* ---------- fire, smoke, alarm ---------- */
 const at=[BIN[0]/12,0,BIN[1]/12],list=[];for(let i=0;i<11;i++){const a=i*2.4,q=i?.18+.3*(i%3)/2:0;list.push({at:[Math.cos(a)*q,1.55+.1*(i%2),Math.sin(a)*q],dir:[Math.cos(a)*.1,1,Math.sin(a)*.1],len:.62+.34*((i*7)%5)/4,wide:.4})}
 const flames=Rig.flames(list,{rich:1,on:0,bright:.95});flames.position.set(...at);g.add(flames);
 const smoke=Rig.plume({at:[at[0],2.9,at[2]],dir:[-.05,1,-.05],len:7,wide:3.2,n:90,size:1.9,gap:.02,life:4.2,alpha:.42,color:'#3a3d40',rise:.05,on:0});g.add(smoke);
 const glow=new T.Mesh(new T.CircleGeometry(1,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#ffb347',transparent:true,opacity:.28,depthWrite:false}));glow.position.set(at[0],.03,at[2]);glow.scale.setScalar(2.6);glow.raycast=()=>{};glow.userData.keep=true;g.add(glow);
 const ring=new T.Group();ring.userData.keep=true;ring.position.set(PULL/12,88/12,(-Z+4)/12);for(let i=0;i<3;i++)for(const s of [0,PI]){const m=new T.Mesh(new T.TorusGeometry(.72+i*.36,.035,8,30,1.5),new T.MeshBasicMaterial({color:'#d3170f',transparent:true,opacity:.95-i*.25}));m.rotation.z=s-.75;m.raycast=()=>{};ring.add(m)}{const m=new T.Mesh(new T.SphereGeometry(.2,20,12),new T.MeshBasicMaterial({color:'#fffef0'}));m.scale.set(1.4,.62,.6);m.position.set(0,2.7/12,0);m.raycast=()=>{};ring.add(m)}g.add(ring);

 /* ---------- arrows and the walk ---------- */
 const inst=(name,geo,color,n)=>{const o=new T.Group();o.name=name;o.userData.part=name;o.userData.keep=true;const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color}),n);m.frustumCulled=false;o.add(m);g.add(o);return m};
 const arrow=new T.ShapeGeometry(new T.Shape([[-.42,-.5],[0,-.2],[.42,-.5],[.42,-.05],[0,.45],[-.42,-.05]].map(p=>new T.Vector2(...p)))).rotateX(-PI/2),dum=new T.Object3D();
 /** Points along a bent line, one every `gap` inches: [x, z, which way]. */
 const along=(pts,gap)=>{const l=[];let left=gap/2;for(let i=0;i<pts.length-1;i++){const [a,b]=[pts[i],pts[i+1]],d=Math.hypot(b[0]-a[0],b[1]-a[1]);let s=left;for(;s<d;s+=gap)l.push([mix(a[0],b[0],s/d),mix(a[1],b[1],s/d),Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))]);left=s-d}return l};
 const fill=(m,l,y)=>{l.forEach(([x,z,a],i)=>{dum.position.set(x/12,y,z/12);dum.rotation.set(0,a,0);dum.updateMatrix();m.setMatrixAt(i,dum.matrix)});m.instanceMatrix.needsUpdate=true;m.count=l.length;m.userData.n=l.length};
 const rA=inst('goRouteA',arrow,'#0d8f4a',30),rB=inst('goRouteB',arrow,'#0d8f4a',40);fill(rA,along([[-20,70],[-20,AZ],[-X+6,AZ]],20),.035);fill(rB,along([[20,70],[20,AZ],[BX,AZ],[BX,-Z+6]],20),.035);
 const walk=inst('goPath',new T.CylinderGeometry(.2,.2,.05,14),'#0d8f4a',140);
 const LINE=x=>[[MOTOR[0],MOTOR[1]+18],[-256,MOTOR[1]+18],[-256,AZ],[x,AZ],[x,-Z+12]],len=p=>p.slice(1).reduce((a,q,i)=>a+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0);
 const now=S.now={way:44,chain:0,doorA:0,doorB:0,signB:1,notExit:0,plan:0,waste:0,lid:0,lock:0,oil:0,trio:0,ext:8,gauge:1,path:0,alarm:0,fire:0,smoke:0,routeA:0,routeB:0,crew:'in',you:[0,68,0],fighter:0,spray:0,sweep:0,pin:0};
 S.walk=(x=now.ext)=>len(LINE(x??8))/12;S.hang=ft=>8+(ft-S.walk(8))*12;S.home=V(BIN[0]/12-9.4,0,2.6);
 let drawn=null;
 S.set=(v={})=>{Object.assign(now,v);
  R.pallet.position.x=WAYX+now.way+20+(now.way>43.9?3:0);R.chain.visible=!!now.chain;R.A.leaf.rotation.y=-now.doorA*1.75;R.B.leaf.rotation.y=-now.doorB*1.75;
  R.A.lit.visible=true;R.A.dim.visible=false;R.B.lit.visible=now.signB>.5;R.B.dim.visible=now.signB<=.5;R.notExit.visible=!!now.notExit;R.gap4.visible=!now.plan;R.line4.visible=!!now.plan;
  R.box.visible=!!now.waste;rags.visible=!!now.waste;R.lid.rotation.x=-now.lid*1.25;R.oil.visible=!!now.oil;R.lock.visible=!!now.lock;for(const q of R.trio)q.visible=!!now.trio;
  R.ext.visible=now.ext!==null;if(now.ext!==null)R.ext.position.x=now.ext;R.needle.rotation.z=mix(1.05,0,now.gauge);
  walk.parent.visible=!!now.path&&now.ext!==null;if(now.path&&now.ext!==null&&drawn!==now.ext){drawn=now.ext;fill(walk,along(LINE(now.ext),8),.04);const f=S.walk();walk.material.color.set(f<=50.01?'#0d8f4a':f<=75?'#d97a00':'#c4211c')}
  R.handle.rotation.x=now.alarm?.75:0;R.handle.position.y=now.alarm?.6:1.6;ring.visible=!!now.alarm;flames.set({on:now.fire});smoke.set({on:now.smoke});glow.visible=now.fire>.03;glow.material.opacity=.3*now.fire;
  rA.count=Math.round(rA.userData.n*now.routeA);rB.count=Math.round(rB.userData.n*now.routeB);rA.parent.visible=now.routeA>.01;rB.parent.visible=now.routeB>.01;
  you.visible=!!now.you;if(now.you){you.position.set(now.you[0]/12,0,now.you[1]/12);you.rotation.y=now.you[2]||0}
  crew.visible=!!now.crew;list6.visible=now.crew==='out';const L=SPOT[now.crew]||[];mates.forEach((m,i)=>{const p=L[i];m.visible=!!p;if(p){m.position.set(p[0]/12,0,p[1]/12);m.rotation.y=p[2]}});
  fighter.visible=!!now.fighter;R.hand.pin.visible=!now.pin;spray.set({on:now.spray,dir:[now.sweep*.2,-.42,1]});
  return S};
 S.root=root;S.set();return g};

/* ---------- the building and the lot ---------- */
/** Low hills and a pale sky line, painted once. */
const hills=()=>{const W=1024,h=512,c=document.createElement('canvas');c.width=W;c.height=h;const g=c.getContext('2d'),Y=d=>h-(d+6)/40.1*h;for(const [a,b,f,col,s] of [[2.2,7,1.6,'#a9b6c0',2],[1.2,4.6,2.7,'#96a096',7],[.4,2.4,4.2,'#7f8a70',12]]){g.fillStyle=col;g.beginPath();g.moveTo(0,h);for(let x=0;x<=W;x+=3)g.lineTo(x,Y(a+(b-a)*(.6*Math.abs(Math.sin(x/W*PI*f+s))+.4*Math.abs(Math.sin(x/W*PI*f*2.6+s*2)))));g.lineTo(W,h);g.fill()}g.fillStyle='#8e918d';g.fillRect(0,Y(-.2),W,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;return t};
Rig.places.stockroom=rig=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#5b93c6',haze:'#c3d1d8',under:'#7f8486',skyline:hills()}};root.scale.setScalar(1/12);
 L.uHub.value.set(-10,34,0);L.uPool.value.set(26,90,.7);L.uDeep.value.set(70,420);L.uHaze.value.set('#a3a8a8');
 const piece=(name,b,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box:b,k:0,want:0});return q},mat=()=>pileMat(L),con={is:'concrete',bev:.2};
 /* the floor inside, the walk and the lot */
 {const S=pile(31);for(let x=-X;x<X;x+=100)for(let z=-Z;z<Z;z+=100)S.box(x+.3,x+99.7,-5,0,z+.3,z+99.7,'#8d9190',{...con,vary:.04});
  for(let z=-Z-90;z<Z+90;z+=60){S.box(-X-66,-X-7,-5,-.2,z+.3,z+59.7,'#b0b1ab',{...con,vary:.05})}for(let x=-X;x<X+60;x+=60)S.box(x+.3,x+59.7,-5,-.2,-Z-66,-Z-7,'#b0b1ab',{...con,vary:.05});
  S.box(-4000,-X-66,-9,-1.4,-4000,4000,'#5e6365',{is:'concrete',mottle:.45,bev:0});S.box(-X-66,4000,-9,-1.4,-4000,-Z-66,'#5e6365',{is:'concrete',mottle:.45,bev:0});S.box(X,4000,-9,-1.4,-Z-66,4000,'#7f8a70',{is:'soil',bev:0});S.box(-X-66,X,-9,-1.4,Z,4000,'#7f8a70',{is:'soil',bev:0});
  for(let i=0;i<6;i++)S.box(-776-i*108,-772-i*108,-1.4,-1.1,-300,-90,'#dfe2dd',{is:'paint',bev:0});piece('ground',null,S.mesh(mat))}
 /* walls: paint over a dark band, with holes where the two exits are */
 const W={is:'paint',bev:.1},up='#c3c9bf',low='#6f8288',out='#b5a58d';
 const wall=(S,a,b,y0,y1,side)=>{const cut=[[Math.max(y0,0),Math.min(y1,46),low],[Math.max(y0,46),Math.min(y1,48.4),'#e0b23a'],[Math.max(y0,48.4),y1,up]];for(const [p,q,c] of cut)if(q>p)side==='back'?S.box(a,b,p,q,-Z-3.4,-Z,c,W):S.box(-X-3.4,-X,p,q,a,b,c,W);side==='back'?S.box(a,b,y0,y1,-Z-7,-Z-3.4,out,W):S.box(-X-7,-X-3.4,y0,y1,a,b,out,W)};
 {const S=pile(32);wall(S,-X-7,BX-19,0,H,'back');wall(S,BX+19,X+7,0,H,'back');wall(S,BX-19,BX+19,82,H,'back');for(const x of [-262,-20,170])S.box(x-3,x+3,0,H,-Z,-Z+3,'#8d9a9a',{is:'paint',bev:.3});S.pipe([[PULL,H,-Z+1],[PULL,58,-Z+1]],.6,'#b4231d',{is:'metal',seg:8});piece('back',null,S.mesh(mat))}
 {const S=pile(33);wall(S,-Z-7,AZ-19,0,H,'left');wall(S,AZ+19,Z+7,0,H,'left');wall(S,AZ-19,AZ+19,82,H,'left');S.box(-X-30,-X-7,H-34,H-31,AZ-34,AZ+34,'#46565e',{is:'metal',bev:.3});S.box(-X-12,-X-6.8,96,104,AZ-7,AZ+7,'#dfe2dd',{is:'plastic',bev:.5});piece('left',null,S.mesh(mat))}
 {const S=pile(34);S.box(-X-7,X+7,0,3,Z,Z+7,'#6f8288',W);S.box(X,X+7,0,3,-Z-7,Z+7,'#6f8288',W);piece('stub',null,S.mesh(mat))}
 /* the roof: steel deck, joists and lights. It fades when you look in from above. */
 {const S=pile(35);S.box(-X-10,X+10,H+10,H+15,-Z-10,Z+10,'#98a19f',{is:'paint',bev:.2});for(let x=-X+40;x<X;x+=74){S.box(x-2.4,x+2.4,H-1,H+1.4,-Z,Z,'#5d6a70',{is:'metal',bev:.2});S.box(x-2.4,x+2.4,H+8,H+10,-Z,Z,'#5d6a70',{is:'metal',bev:.2});for(let z=-Z+8;z<Z;z+=24)S.box(x-.6,x+.6,H+1,H+9,z,z+2,'#5d6a70',{is:'metal',bev:0})}for(const x of [-190,-40,110,240])for(const z of [-60,70]){S.box(x-26,x+26,H-6,H-2,z-5,z+5,'#cfd3d0',{is:'coat',bev:.3});S.box(x-25,x+25,H-6.5,H-6,z-4,z+4,'#fffbe8',{is:'glow',glow:2.6,bev:.05})}piece('roof',null,S.mesh(mat))}
 {const B=pile(36);const shop=(x0,x1,z0,z1,h,c)=>{B.box(x0,x1,-6,h,z0,z1,c,{is:'paint',bev:.5});B.box(x0-3,x1+3,h,h+5,z0-3,z1+3,'#d5d3cb',{is:'coat',bev:.4});for(let x=x0+24;x<x1-60;x+=90)B.box(x,x+56,40,92,z1-.6,z1+1,'#2b3a44',{is:'plastic',rough:.2,bev:.1})};shop(-1900,-1200,-1200,-760,170,'#a99d8c');shop(-1000,-300,-1500,-1050,150,'#93a09f');shop(-60,700,-1400,-980,190,'#b49b7d');shop(-2100,-1500,300,800,150,'#9d8a80');piece('neighbors',null,B.mesh(mat))}
 {const Q=pile(37),r=Q.r;for(const [x,z,h] of [[-1120,-420,190],[-1240,120,170],[-640,-560,180],[90,-420,170],[420,-460,190],[-300,-640,170]]){Q.rod(x,h*.3,z,3.4,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.4});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*30,s=26+r()*20;Q.add(new T.IcosahedronGeometry(s,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*46,z+Math.sin(a)*q)}}piece('trees',null,Q.mesh(mat))}
 /* A wall is in the way only when you stand behind it and look in. The roof goes when you look in from above. */
 const eye=rig.cam.position;Pl.when={back:v=>!(eye.z<-Z/12&&v.z>-Z/12-.4),left:v=>!(eye.x<-X/12&&v.x>-X/12-.4),roof:v=>eye.y<(H-7)/12||v.x<-X/12-.4};
 return Pl};
})();
