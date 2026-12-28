/* Rig gear: a building site beside a street with power lines. For course/play/con-shock.js. Inches in, feet out.
   const g=Rig.Gear.shockSite(), S=g.userData;
   The front of the site faces +z. The street and its overhead lines run along x at the back, the nearest wire at z -230. The house frame stands at x 130 to 400, z -90 to 150. The post with temporary power is at x 0, z 190.
   S.set({...})   leave out what does not change
     crane       1 the crane is here            swing  degrees: 0 the boom points at the line, -90 it points along it, away from the house     elev  degrees above level
     rope        inches from the tip of the boom down to the load          hot  1 the boom is on the wire     ring  0..1 how far the live ground around the crane is drawn
     flags       the flag line 20 feet from the wire, and the spotter      near  0..1 the flag line moved up to 10 feet     crew  0..1 the two helpers: 0 beside the crane, 1 far back. null: they are not here
     ground      the utility has put its ground cables on the wires        sign  the warning sign is up
     lad         three ladders lean on the container                       flat  0..1 the good one comes down and is carried level
     scaf        [x,z,turn] of the scaffold in inches, or null. S.scaf is the thing to carry, S.scafGap() its distance to the wire in feet
     fixed       the plain outlet has become one with buttons              lamp  null, 0 dark or 1 lit     pop  1 the RESET button has popped out
     months      months between two tests, on the log board, or null       barrow  0..1 the wheelbarrow on its way over the cord, or null     redtag  the cord is out of service
     cords       the five cords on the front of the house                  mend  1 the four bad ones are put right
     dig         feet from the bucket to the red mark, or null             end  where the trench stops, when the machine has backed off     hand  the hole dug by hand, with somebody in insulated gloves
     off         the HOUSE breaker is off and tagged     gen  1 the generator feeds the same wire     off2  its switch is locked and tagged     test  the electrician is here
   S.gap()       feet from the nearest part of the crane, its rope or its load to the wire.  S.swingFor(feet) the swing that gives it
   Rig.places.shockSite   the ground, the street, the hills and the sky */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,D=PI/180,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const PX=[-460,440],LZ=-250,NEAR=-230,WY=272,SAG=14,HX0=130,HX1=400,HZ0=-90,HZ1=150,CR=[-150,110],POST=[0,190],GEN=[-92,186],BOOM=410,BOX=[450,690,96],MARKZ=350;
const wireY=x=>{const t=(x-PX[0])/(PX[1]-PX[0]),s=t-Math.floor(t);return WY-4*SAG*s*(1-s)};

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`},mid=(g,t,x,y,max)=>{g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y,max);g.textAlign='left';g.textBaseline='alphabetic'};
const plate=(w0,h0,bg,fg,lines,o={})=>Rig.print(w0,h0,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);if(o.edge){g.strokeStyle=fg;g.lineWidth=o.edge;g.strokeRect(o.edge,o.edge,w-o.edge*2,h-o.edge*2)}g.fillStyle=fg;for(const [t,y,s,c] of lines){g.fillStyle=c||fg;font(g,s,900);mid(g,t,w/2,y,w-30)}},{roughness:.6,...o.m});
const live=(w,h,first,draw,o)=>{let st=first,was=JSON.stringify(first);const m=Rig.print(w,h,(g,W,H)=>draw(g,W,H,st),{roughness:.8,...o});return{m,set(v){const k=JSON.stringify(v);if(k===was)return;was=k;st=v;m.userData.redraw()}}};
const warnSign=()=>Rig.print(900,620,(g,w,h)=>{g.fillStyle='#f6f4ee';g.fillRect(0,0,w,h);g.fillStyle='#cf2318';g.fillRect(0,0,w,190);g.fillStyle='#fff';font(g,150,900);mid(g,'DANGER',w/2,102);g.fillStyle='#14181b';font(g,104,900);mid(g,'POWER LINES',w/2,310,w-50);mid(g,'OVERHEAD',w/2,430);font(g,58,800);mid(g,'Live. Stay away.',w/2,552)});
const slots=(g,x,y,s)=>{g.fillStyle='#22272a';g.fillRect(x-30*s,y-34*s,11*s,40*s);g.fillRect(x+19*s,y-30*s,11*s,32*s);g.beginPath();g.arc(x,y+30*s,13*s,0,7);g.fill()};
const outlet=buttons=>Rig.print(300,460,(g,w,h)=>{g.fillStyle=buttons?'#f3f1e8':'#e3d9b8';g.fillRect(0,0,w,h);for(const y of buttons?[94,372]:[126,334])slots(g,w/2,y,1.7)});
const weld=()=>Rig.print(300,460,(g,w,h)=>{g.fillStyle='#2a3036';g.fillRect(0,0,w,h);g.fillStyle='#111416';g.beginPath();g.arc(w/2,h/2,120,0,7);g.fill();g.fillStyle='#c9a24a';g.fillRect(w/2-74,h/2-46,20,76);g.fillRect(w/2+54,h/2-46,20,76);g.beginPath();g.arc(w/2,h/2+66,22,0,7);g.fill()});
const cards=()=>Rig.print(300,560,(g,w,h)=>{g.fillStyle='#e9ebe8';g.fillRect(0,0,w,h);['HOUSE','OUTLETS','WELDER','LIGHTS'].forEach((t,i)=>{g.fillStyle='#14181b';font(g,50,900);mid(g,t,w/2,72+i*139,w-16)})});
const tagFace=(who,what)=>Rig.print(360,560,(g,w,h)=>{g.fillStyle='#f6f4ee';g.fillRect(0,0,w,h);g.fillStyle='#cf2318';g.fillRect(0,60,w,120);g.fillStyle='#fff';font(g,74,900);mid(g,'DANGER',w/2,122);g.fillStyle='#14181b';font(g,60,900);mid(g,'DO NOT',w/2,240);mid(g,'TURN ON',w/2,312,w-24);font(g,42,800);mid(g,what,w/2,410,w-24);mid(g,who,w/2,480,w-24)});
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];

const N=o=>Object.assign(Rig.PARTS,o);
N({csLine:['Overhead line','Bare wires on poles along the street.'],csPole:['Power pole','Carries the lines, and a transformer.'],csClamps:['Ground cables','Put on by the utility. They tie the dead wires to the earth.'],csSign:['Warning sign','Tells everybody on the site where the danger is.'],
 csTemp:['Temporary power','A post with a panel and outlets, only for the time of the building work.'],csPanel:['Temporary panel','Breakers for the circuits of the site.'],csHouseBreaker:['HOUSE breaker','Feeds the wire to the house from the panel.'],csOutPlain:['120 volt outlet, 20 amps','No buttons on it.'],csOutGfci:['120 volt outlet with buttons','A GFCI. It shuts off when current goes missing.'],csOutWeld:['240 volt outlet, 50 amps','For a welder.'],csTest:['TEST button','Makes a small fault on purpose.'],csReset:['RESET button','Turns the outlet back on.'],csLamp:['Test lamp','It shows if there is power.'],csGenSwitch:['Generator switch','Connects the generator to the same house wire.'],csHouseWire:['House wire','Runs from the post to the house.'],
 csGen:['Portable generator','Makes its own power, wherever you put it.'],csMarks:['Red marks and flags','A buried electric line runs below them.'],
 csHouse:['House frame','Two floors of studs.'],csGable:['Side wall','It gets new siding.'],csBox:['Storage container','Steel, for tools and materials.'],
 csCrane:['Crane','Lifts loads and swings them around.'],csCab:['Seat in the cab','Where the operator sits.'],csStep:['Step of the cab','One foot here, one foot on the ground.'],csBoom:['Boom','The long arm. It is steel.'],csRope:['Hoist rope','Steel, so it carries current too.'],csLoad:['Load','A bundle of roof boards.'],csFoot:['Outrigger','A steel leg that stands on the ground.'],csFlags:['Flag line','20 feet from the nearest wire.'],csSpotter:['Spotter','Has one job: watch the distance.'],csHelpers:['Helpers','They work on the ground around the crane.'],csHot:['Contact','Here the boom touches the wire.'],csZone:['Live ground','Current spreads out through the earth from the machine.'],
 csLadAl:['Silver ladder','Aluminum all the way through.'],csLadFg:['Orange ladder','Fiberglass rails with aluminum rungs.'],csLadWood:['Gray ladder','Wood under a thick coat of paint.'],
 csScaffold:['Scaffold','Steel frames, 15 feet up to the planks.'],
 csLog:['Cord log','Shows when each cord was tested, and when it is due again.'],csCoil:['Extension cord','Orange, with a band of tape.'],csBarrow:['Wheelbarrow','Full of gravel.'],csRedTag:['Red tag','Nobody uses this cord until it has passed the test.'],
 csCordStaple:['Stapled cord','Steel staples hold it to the studs.'],csCordNail:['Cord on a nail','All its weight hangs on one thin edge.'],csCordDoor:['Cord in the door','The door is shut on it.'],csCordWorn:['Worn cord','You can see bare copper.'],csCordRamp:['Cord under a ramp','A rubber ramp covers it where people walk through.'],csFrontDoor:['Door','A plain site door.'],
 csDigger:['Small excavator','A digging machine on tracks.'],csHole:['Hole dug by hand','The buried line is in sight.'],csHands:['Digging by hand','Insulated gloves on, in case the shovel finds the line.'],csTrench:['Trench','Shallow so far.'],csTester:['Electrician','Tests the wire before anybody touches it.']});

/* ---------- finishes ---------- */
const STEEL=['paint',{color:'#8b9498',rough:.5}],DARK=['paint',{color:'#2b3338'}],BLK=['plastic',{color:'#1a1d20',rough:.5}],YEL=['paint',{color:'#f0b51e',rough:.42}],RUB=['rubber',{color:'#1b1e20'}],PINE=['wood',{color:'#cfa56c'}],PLANK=['wood',{color:'#b98c55'}],OSB=['osb'],CORD=['rubber',{color:'#e8641a',rough:.6}],RED=['gloss',{color:'#cf2318',rough:.3}],GAL=['galv'],COP=['copper'],GLS=['glass',{color:'#bcd8e2',clear:.3}],WOODP=['wood',{color:'#6d5440'}],DIRT=['soil',{color:'#6a5038'}],GRAY=['paint',{color:'#a7aeb0',rough:.5}];
const lock=(k,x,y,z)=>{const q=k.at(x,y,z);q.tube('chrome',[[-.8,0,0],[-.8,1.7,0],[.8,1.7,0],[.8,0,0]],.2,{bend:.7,seg:8});q.box(RED,2.5,2.3,1.1,0,-1.1,0,{r:.3});return q};
const plug=(k,x,y,z,m=BLK)=>{k.box(m,2.2,2.2,1.6,x,y,z+.8,{r:.4});k.cyl(m,.7,1.4,x,y-.6,z+2,{axis:'z',seg:14})};
/** A ladder standing at zero, front to +z, H inches long. */
const ladder=(k,rail,rung,H=120)=>{for(const s of [-1,1]){k.box(rail,1.3,H,3,s*8.4,H/2,0,{r:.25});k.box(RUB,2,2,4.4,s*8.4,1,.2,{r:.3})}for(let y=12;y<H-4;y+=12)k.cyl(rung,.75,16.4,0,y,0,{axis:'x',seg:14})};

/* ---------- people: hard hat, safety glasses and a high-visibility vest on everyone ---------- */
const crewman=(name,o={})=>{const m=new T.Group();m.name=name;m.userData.part=name;m.userData.keep=true;const {hat='#f4f4ee',sit=false,...q}=o;m.add(G.person({color:'#d3dc22',pants:'#3a4650',pose:sit?'table':'stand',cut:'short',fine:.35,sit,...q}));
 const dy=sit?-16:0;m.add(Rig.gear(k0=>{const k=k0.at(0,dy,0),s=['cloth',{color:'#e6e9e6',rough:.5}],h=['gloss',{color:hat}];for(const e of [-1,1]){k.tube(s,[[e*3.4,56.4,3.5],[e*3.9,58.2,0],[e*3.2,54.6,-4.5],[e*3.4,42,-4.9]],.62,{soft:true,steps:20,seg:7});k.tube(s,[[e*3.4,56.4,3.5],[e*3.7,49,4.7],[e*4,41.4,5]],.62,{soft:true,steps:14,seg:7})}
  k.tube(s,Array.from({length:21},(_,i)=>{const f=i/20*PI*2;return[Math.sin(f)*6.7,42.6,Math.cos(f)*5.2]}),.8,{soft:true,steps:36,seg:7});
  k.lathe(h,[[0,69.7],[2.6,69.3,1],[4.9,66.3,1.4],[5.2,63.9],[0,63.9]],0,0,-.3,{seg:30});k.cyl(h,5.8,.4,0,63.9,.5,{seg:30,bevel:.15});
  for(const e of [-1,1]){k.box(['glass',{color:'#bfe0ea'}],2.1,1.35,.14,e*1.32,62.95,5.1,{r:.05});k.box(BLK,2.3,.28,.24,e*1.32,63.65,5.1,{r:.08});k.box(BLK,.2,.3,5,e*3.05,63.5,2.6,{r:.05})}
  o.extra?.(k)}));return m};
const stand=(m,x,z,ry=0,y=0)=>{m.position.set(x/12,y/12,z/12);m.rotation.y=ry;m.visible=true};

G.shockSite=()=>{const R={};const keep=(k,n)=>{k.group.userData.keep=true;R[n]=k.group;return k};
 const log=live(760,520,3,(g,w,h,n)=>{g.fillStyle='#f7f5ec';g.fillRect(0,0,w,h);g.fillStyle='#17567a';g.fillRect(0,0,w,104);g.fillStyle='#fff';font(g,64,900);mid(g,'CORD LOG',w/2,56);g.fillStyle='#14181b';font(g,48,800);g.fillText('Cord 14, orange',36,176);font(g,44,700);g.fillText('Tested:',36,262);g.fillText('Test again by:',36,346);font(g,54,900);g.fillText('January 5',400,262);const ok=n<=3;g.fillStyle=ok?'#11733f':'#b3231a';g.fillText(MON[n%12]+' 5',400,346,w-420);font(g,46,800);mid(g,n+(n===1?' month':' months')+' between tests',w/2,452,w-50)});
 const g=Rig.gear((k,part)=>{
 /* the overhead line */
 {const p=part('csPole');for(const x of PX){const q=p.at(x,0,LZ);q.cyl(WOODP,6,312,0,156,0,{r2:4.4,seg:18});q.box(WOODP,4.6,5,56,0,WY-6,0,{r:.3});for(const z of [-20,0,20])q.lathe(['gloss',{color:'#5a3426'}],[[0,6],[1.8,5.6],[1.5,4.4],[3.2,3.8],[3.2,2.8],[1.6,2.4],[3.2,1.8],[3.2,.8],[1.2,0],[0,0]],0,WY-4,z,{seg:14})}
  p.at(PX[1],0,LZ).lathe(['paint',{color:'#8d979b'}],[[0,242],[10,241,1.5],[10,206,1.5],[0,205]],0,0,15,{seg:26});
  const l=part('csLine');for(const z of [LZ-20,LZ,LZ+20]){const pts=[];for(let x=PX[0]-900;x<=PX[1]+900;x+=50)pts.push([x,wireY(x)+2.6,z]);l.wire(['powder',{color:'#23272a'}],pts,.85,{steps:88})}}
 {const c=keep(part('csClamps'),'clamps'),x=PX[0]+70;for(const [i,z] of [LZ-20,LZ,LZ+20].entries()){const y=wireY(x)+2;c.box(['brass'],2.6,4.4,2.6,x,y-1,z,{r:.4});c.cyl(['paint',{color:'#f0b51e'}],.5,9,x,y-7,z,{seg:10});c.wire(['rubber',{color:'#2f9d57'}],[[x,y-11,z],[x-22,y-44+i*5,z*.5+LZ*.5],[PX[0]+9,190,LZ+4]],.95,{seg:9,steps:26})}c.wire(['rubber',{color:'#2f9d57'}],[[PX[0]+9,190,LZ+4],[PX[0]+8,90,LZ+5],[PX[0]+10,6,LZ+7],[PX[0]+16,2,LZ+16]],.95,{seg:9});c.cyl(['copper'],.9,16,PX[0]+18,5,LZ+20,{seg:12});c.print(plate(560,360,'#2f9d57','#ffffff',[['GROUNDED',130,96],['by the utility',246,66]],{edge:12}),30,19,PX[0]+2,166,LZ+7.4)}
 {const s=keep(part('csSign',-250,0,-160),'sign');for(const x of [-20,20])s.box(PINE,3.4,96,3.4,x,48,-1.6,{r:.2});s.box(OSB,54,38,.8,0,76,.6,{r:.1});s.print(warnSign(),52,36,0,76,1.1)}

 /* the house frame */
 {const h=part('csHouse'),W=HX1-HX0,L=HZ1-HZ0,cx=(HX0+HX1)/2,cz=(HZ0+HZ1)/2,B=(m,a,b,c,x,y,z)=>h.box(m,a,b,c,x,y,z,{r:.12,s:1});
  B(['concrete',{color:'#a5a7a3'}],W+10,7,L+10,cx,-.6,cz);
  const stud=[],lay=[],door=[[212,256],[318,390]],Y0=3;
  for(const [y0,y1] of [[Y0,105],[117,216]]){const n=y1-y0-4.5;for(const z of [HZ0+1.8,HZ1-1.8]){B(PINE,W,3,3.5,cx,y1-1.5,z);for(let x=HX0+1;x<=HX1;x+=15.85){if(y0<9&&z>0&&door.some(([a,b])=>x>a+1&&x<b-1))continue;stud.push([x,y0+1.5+n/2,z,0,0,0,1,n/98,1])}if(!(y0<9&&z>0))B(PINE,W,1.5,3.5,cx,y0+.8,z)}
   for(const x of [HX0+1.8,HX1-1.8]){B(PINE,3.5,3,L-7,x,y1-1.5,cz);B(PINE,3.5,1.5,L-7,x,y0+.8,cz);for(let z=HZ0+16;z<HZ1-6;z+=16)lay.push([x,y0+1.5+n/2,z,0,0,0,1,n/98,1])}}
  for(const [a,b] of [[HX0,212],[256,318],[390,HX1]])B(PINE,b-a,1.5,3.5,(a+b)/2,3.8,HZ1-1.8);for(const [a,b] of door)B(PINE,b-a+3,9,3.4,(a+b)/2,90,HZ1-1.8);
  h.many(PINE,form.box(1.5,98,3.5,.1,1),stud);h.many(PINE,form.box(3.5,98,1.5,.1,1),lay);
  B(PINE,W,9.5,1.6,cx,109.5,HZ1-1);B(PINE,W,9.5,1.6,cx,109.5,HZ0+1);const jo=[];for(let x=HX0+8;x<HX1;x+=16)jo.push([x,109.5,cz]);h.many(PINE,form.box(1.5,9.4,L-4,.1,1),jo);B(OSB,W,.9,L,cx,114.7,cz);
  /* roof: rafters and a ridge */
  const rise=66,half=L/2+12,len=Math.hypot(half,rise),a=Math.atan2(rise,half),raf=[];for(let x=HX0+1;x<=HX1;x+=24.3)for(const s of [-1,1])raf.push([x,216+rise/2+2,cz+s*half/2,s*a,0,0]);h.many(PINE,form.box(1.5,5.5,len,.1,1),raf);B(PINE,W,8,1.5,cx,216+rise+1,cz);
  B(OSB,W-2,98,.6,cx,54,HZ0-.6)}
 {const s=part('csGable',HX0,0,0);const L=HZ1-HZ0,cz=(HZ0+HZ1)/2;for(let i=0;i<5;i++)for(const y of [54,166])s.box(['osb',{color:i%2?'#b8925c':'#ad8650'}],.7,y<99?104:104,L/5-.4,-.5,y,HZ0+L/5*(i+.5),{r:.05,s:1});s.plate(OSB,[[-L/2,0],[L/2,0],[0,60]],.7,-.5,218,cz,{rot:[0,PI/2,0],bevel:.02});for(let i=0;i<9;i++)s.box(['paint',{color:i%2?'#8fa7b0':'#89a1aa'}],1,8.6,L+.6,-1.4,8+i*8.4,cz,{r:.12,s:1})}
 /* the storage container */
 {const c=part('csBox'),[a,b,z]=BOX,cx=(a+b)/2,m=['paint',{color:'#2f6e8c',rough:.55}];c.box(m,b-a,100,92,cx,51,z-48,{r:.8});const rib=[];for(let x=a+8;x<b-4;x+=11)rib.push([x,51,z-1.4]);c.many(m,form.box(5.4,88,2.6,.5,1),rib);for(const x of [a+1.5,b-1.5])c.box(DARK,4,102,4,x,51,z-3,{r:.3});for(const y of [2,100])c.box(DARK,b-a,4,4,cx,y,z-3,{r:.3})}

 /* the post with temporary power */
 {const [x,z]=POST,p=part('csTemp',x,0,z),sub=(n,X,Y,Z)=>p.part(n,X-x,Y,Z-z);for(const s of [-1,1])p.box(PINE,3.5,92,3.5,s*24,46,-3,{r:.2});p.box(OSB,58,48,.9,0,57,-.8,{r:.1});p.box(GAL,60,1,14,0,84,4,{r:.2,rot:[.16,0,0]});
  p.cyl(GRAY,1.4,42,-16,20,1,{seg:16});p.cyl(GRAY,.9,8,8,63,1,{axis:'x',seg:12});
  const b=sub('csPanel',x-15,57,z);b.box(GRAY,22,34,5,0,0,2.2,{r:.5});b.box(['paint',{color:'#6c757a'}],18,30,.5,0,0,4.9,{r:.2});b.print(cards(),8.6,25,3.8,0,5.22);b.print(plate(520,110,'#14181b','#ffffff',[['TEMPORARY POWER',58,58]]),17,3.4,0,-15.6,5.2);
  R.bk=[];for(let i=0;i<4;i++){const q=(i?b:sub('csHouseBreaker',x-15,57,z)).at(-5,9.4-i*6.2,5.2);q.box(BLK,7,3.6,.9,0,0,.3,{r:.2});const n=q.at(0,0,1);n.group.userData.keep=true;R.bk.push(n.group);n.box(['plastic',{color:'#e6e4da'}],2.4,2.2,1.4,0,0,0,{r:.25})}
  const face=(name,dx,m,l)=>{const q=sub(name,x+dx,42,z);q.box(GRAY,9.4,13,3,0,0,1.2,{r:.5});q.print(m,6.4,9.8,0,-.4,2.76);q.print(plate(420,200,'#f6f4ee','#14181b',[[l[0],62,76],[l[1],148,72]]),9.2,4.4,0,9.2,.6);return q};
  const a=face('csOutPlain',2.4,outlet(false),['120 V','20 A']);const mended=keep(a.at(0,0,.06),'mended');mended.print(outlet(true),6.4,9.8,0,-.4,2.76);mended.box(BLK,2.3,.85,.5,0,.35,2.9,{r:.12});mended.box(RED,2.3,.85,.5,0,-1.15,2.9,{r:.12});
  face('csOutGfci',13.2,outlet(true),['120 V','20 A']);face('csOutWeld',24,weld(),['240 V','50 A']);
  const t=sub('csTest',x+13.2,42.35,z+2.9);t.box(BLK,2.7,1.15,.7,0,0,0,{r:.15});t.print(plate(240,96,'#1a1d20','#ffffff',[['TEST',50,76]]),2.4,.96,0,0,.37);
  const r=keep(sub('csReset',x+13.2,40.85,z+2.9),'reset');r.box(RED,2.7,1.15,.9,0,0,0,{r:.15});r.print(plate(240,96,'#cf2318','#ffffff',[['RESET',50,70]]),2.4,.96,0,0,.47);
  const l=keep(sub('csLamp',x+13.2,0,z),'lamp');plug(l,0,38.2,2.8);l.wire(BLK,[[0,37.4,5.4],[2,32,6.6],[7,30,5],[6.6,27.6,4.4]],.3,{steps:26,seg:8});const c=l.at(6.6,20,4.4);c.cyl(['rubber',{color:'#e8b41a'}],1.1,6,0,5,0,{seg:18});R.bulb=new T.MeshStandardMaterial({color:'#f4eccb',emissive:'#ffd35a',emissiveIntensity:0,roughness:.35});const bu=c.at(0,0,0);bu.group.userData.keep=true;bu.group.add(new T.Mesh(new T.SphereGeometry(1.9,24,16),R.bulb));for(let i=0;i<8;i++){const f=i*PI/4;c.tube(YEL,[[Math.cos(f)*1,2.4,Math.sin(f)*1],[Math.cos(f)*2.9,.8,Math.sin(f)*2.9],[Math.cos(f)*2.7,-2.4,Math.sin(f)*2.7],[0,-3.6,0]],.14,{soft:true,steps:12,seg:5})}c.ring(YEL,2.9,.16,0,0,0,{thin:6,seg:26});l.wire(BLK,[[6.6,26,4.4],[7,30,3],[6.8,33.6,1]],.14,{seg:6});
  const w=sub('csGenSwitch',x+13,69,z);w.box(['paint',{color:'#c9681c',rough:.45}],19,15,5,0,0,2.2,{r:.5});w.print(plate(640,230,'#14181b','#ffffff',[['GENERATOR',72,96],['TO HOUSE',172,90]]),15,5.4,-.6,4,4.76);w.print(plate(200,360,'#c9681c','#ffffff',[['ON',72,96],['OFF',290,96]]),3.6,6.6,-5.4,-3,4.76);const v=w.at(1,-3,5);v.group.userData.keep=true;R.gsw=v.group;v.cyl(BLK,1.9,.8,0,0,0,{axis:'z',seg:22});v.box(RED,6.4,1.6,1.3,2.6,0,.9,{r:.4});
  const tg=(ref,px,py,pz,m)=>{const q=keep((ref==='tagA'?sub('csHouseBreaker',px,py,pz):sub('csGenSwitch',px,py,pz)),ref);lock(q,0,0,0);q.at(0,-6.6,.7,[0,0,.05]).print(m,5.4,8.4,0,0,0)};tg('tagA',x-23.4,66,z+7.4,tagFace('Rosa','House wiring'));tg('tagB',x+20.6,65,z+7.8,tagFace('Rosa','House wiring'));
  const hw=part('csHouseWire');hw.tube(['rubber',{color:'#3a4146'}],[[x+22,66,z-5],[x+22,-3,z-5]],1.1,{seg:12});hw.tube(['rubber',{color:'#3a4146'}],[[HX0-6,-3,142],[HX0-6,47,142]],1.1,{seg:12});hw.box(GRAY,5,13,9,HX0-5.6,52,142,{r:.5});hw.print(plate(200,120,'#f6f4ee','#14181b',[['HOUSE',62,54]]),7,4.2,HX0-8.15,52,142,[0,-PI/2,0])}
 /* the generator and its cable */
 {const q=part('csGen',GEN[0],0,GEN[1]),fr=['paint',{color:'#22282c'}];for(const z of [-11,11])q.tube(fr,[[-19,3,z],[-19,25,z],[19,25,z],[19,3,z],[-19,3,z]],.75,{bend:3,seg:10});for(const y of [4,25])for(const x of [-15,15])q.cyl(fr,.7,22,x,y,0,{axis:'z',seg:12});q.box(YEL,30,7,19,0,20.6,0,{r:1.6});q.cyl(DARK,1.8,1,-4,24.6,0,{seg:18});q.box(DARK,14,11,15,-9,10.6,0,{r:1});for(let i=0;i<6;i++)q.box(['paint',{color:'#565f64'}],12.4,.5,15.6,-9,7+i*1.5,0,{r:.1});q.cyl(['paint',{color:'#565f64'}],5.6,13,8,10.6,0,{axis:'x',seg:28});q.box(GRAY,13,9,1,7,12,10.2,{r:.3});q.print(plate(420,200,'#a7aeb0','#14181b',[['7,000 WATTS',100,60]]),8,3.8,7,14,10.76);for(const x of [3,8,12])q.cyl(BLK,1.3,.5,x,9.6,10.8,{axis:'z',seg:18});for(const z of [-13,13])q.cyl(RUB,5.4,3,15,5.4,z,{axis:'z',seg:24});
  q.tube(['rubber',{color:'#2a2e31'}],[[12,9.6,11.4],[12,1.3,15],[52,1.3,15],[76,1.3,2],[84,1.3,-3],[POST[0]-GEN[0]+12,1.3,-3],[POST[0]-GEN[0]+12,66,-3]],.95,{bend:4,seg:10})}
 /* the buried line: red paint and red flags */
 {const m=part('csMarks',POST[0],0,0),red=['paint',{color:'#d8231b',rough:.8}];for(let z=POST[1]+22;z<620;z+=30)m.box(red,4.4,.16,19,0,.1,z,{r:.03,s:1});for(let x=36;x<HX0-14;x+=30)m.box(red,19,.16,4.4,x+4,.1,POST[1]-5-(x-22)*.42,{rot:[0,.4,0],r:.03,s:1});for(let z=POST[1]+40;z<620;z+=60){m.cyl('steel',.14,22,3.6,11,z+13,{seg:6});m.plate(['plastic',{color:'#e02a20'}],form.rect(9,6.6,.2,8.2,19),.12,0,0,z+13)}}

 /* the crane */
 {const c=keep(part('csCrane',CR[0],0,CR[1]),'crane');c.box(YEL,62,13,150,0,35,0,{r:2});c.box(DARK,46,9,154,0,26,0,{r:1});for(const x of [-34,34])for(const z of [-46,46]){c.cyl(RUB,23,17,x,23,z,{axis:'x',seg:36,bevel:3});c.cyl(YEL,11,17.8,x,23,z,{axis:'x',seg:22})}
  const o=c.part('csFoot');for(const z of [-66,66])for(const s of [-1,1]){o.box(YEL,42,7,7,s*46,30,z,{r:.6});o.cyl('chrome',2,24,s*66,18,z,{seg:16});o.cyl(DARK,3.4,16,s*66,27,z,{seg:18});o.box(DARK,15,1.6,15,s*66,4.6,z,{r:.4});o.box(PLANK,25,4,25,s*66,2,z,{r:.3})}
  const u=c.at(0,0,0);u.group.userData.keep=true;R.turn=u.group;u.cyl(DARK,20,6,0,44,0,{seg:36});u.box(YEL,40,30,58,12,60,16,{r:2});u.box(DARK,58,28,18,4,60,46,{r:2.4});for(const x of [2,22])u.box(YEL,3,34,20,x,80,20,{r:.8});
  const b=u.at(12,86,20);b.group.userData.keep=true;R.boom=b.group;const bm=b.part('csBoom'),live=plate(900,150,'#f0b51e','#14181b',[['LOOK UP AND LIVE',80,96]]);bm.box(YEL,15,17,210,0,0,-95,{r:1.2});bm.box(YEL,12,14,150,0,0,-250,{r:1});bm.box(['paint',{color:'#d79a10'}],9.4,11.4,100,0,0,-355,{r:.8});bm.box(DARK,11,14,12,0,-1,-BOOM+4,{r:.8});for(const x of [-3,3])bm.cyl(DARK,6.4,2,x,-3,-BOOM+2,{axis:'x',seg:26});bm.print(live,84,14,-7.6,0,-90,[0,-PI/2,0]);bm.print(live,84,14,7.6,0,-90,[0,PI/2,0]);
  const cy=u.at(12,58,-10);cy.group.userData.keep=true;R.ram=cy.group;cy.cyl('chrome',2.8,1,0,.5,0,{seg:18,bevel:0});const cb=u.at(12,58,-10);cb.group.userData.keep=true;R.ramB=cb.group;cb.cyl(DARK,4.4,40,0,20,0,{seg:22});
  const s=u.part('csCab',-24,48,-4);s.box(YEL,30,5,50,0,1.4,0,{r:.8});for(const x of [-13.8,13.8])for(const z of [-23.4,23.4])s.box(YEL,2.4,56,2.4,x,31,z,{r:.4});s.box(YEL,31,3.4,51,0,60,0,{r:1});s.box(YEL,29,19,2,0,13,-23.8,{r:.4});s.box(YEL,2,19,48,13.8,13,0,{r:.4});s.box(GLS,26,36,.4,0,41,-23.6,{r:.1});s.box(GLS,.4,36,44,13.8,41,0,{r:.1});s.box(BLK,17,4,17,0,15,8,{r:1.4});s.box(BLK,16,24,4,0,28,17,{r:1.6,rot:[.12,0,0]});for(const x of [-9.4,9.4]){s.cyl(BLK,.6,11,x,18,-6,{seg:10});s.ball(BLK,1.6,x,24,-6,{seg:14})}
  const st=u.part('csStep',-42,0,-4);for(const y of [22,36])st.box(DARK,7,1.8,20,0,y,0,{r:.3});for(const z of [-9.6,9.6])st.box(DARK,1.8,32,1.8,1,35,z,{r:.3});st.box(YEL,1.6,1.6,1.6,1,52,-9.6,{r:.3})}
 {const r=keep(part('csRope'),'rope');for(const x of [-2.6,2.6])r.cyl(['steel',{color:'#59636a'}],.7,1,x,-.5,0,{seg:8,bevel:0})}
 {const l=keep(part('csLoad'),'load');for(let i=0;i<7;i++)l.box(['osb',{color:i%2?'#c09a62':'#ad8650'}],96,2.3,48,0,1.3+i*2.4,0,{r:.1,s:1});const y=['cloth',{color:'#d9b320'}];for(const x of [-28,28]){l.tube(y,[[x,0,-24.6],[x,17.4,-24.6],[0,48,0]],.8,{bend:1.4,seg:8});l.tube(y,[[x,0,24.6],[x,17.4,24.6],[0,48,0]],.8,{bend:1.4,seg:8});l.box(y,2.6,.7,50,x,-.3,0,{r:.1})}l.tube('steel',[[0,58,0],[0,53,0],[2.6,50.4,0],[1,47.4,0],[-1.8,48.6,0]],1,{bend:1.6,seg:10});l.box(DARK,9,9,6,0,62,0,{r:1.4})}
 {const f=keep(part('csFlags'),'flags'),z=NEAR+240,a=-540,b=112,n=7,rope=['cloth',{color:'#f0ede0'}];for(let i=0;i<=n;i++){const x=mix(a,b,i/n);f.box(['concrete',{color:'#8f9497'}],16,5,16,x,2.5,z,{r:1});f.cyl(YEL,1.2,96,x,50,z,{seg:14})}
  for(let i=0;i<n;i++){const u=mix(a,b,i/n),v=mix(a,b,(i+1)/n),pts=[];for(let j=0;j<=8;j++){const t=j/8;pts.push([mix(u,v,t),95-5*4*t*(1-t),z])}f.wire(rope,pts,.45,{steps:14});for(let j=1;j<5;j++){const t=j/5;f.plate(['cloth',{color:j%2?'#e5341f':'#f07a1c'}],[[-5.4,0],[5.4,0],[0,-14]],.16,mix(u,v,t),94.6-5*4*t*(1-t),z,{bevel:0})}}
  for(let x=a;x<b;x+=44)f.box(['paint',{color:'#f4f4ee'}],30,.16,4,x+15,.1,z,{r:.03,s:1})}

 /* three ladders on the container */
 {const lean=(name,x,rail,rung)=>{const q=keep(part(name,x,0,BOX[2]+34),name);ladder(q,rail,rung);q.group.rotation.x=-Math.asin(30/120);return q};
  const a=lean('csLadAl',500,'aluminum','aluminum');a.print(plate(200,420,'#dfe3e6','#14181b',[['ALU-',130,64],['MINUM',210,60]]),2.4,5,-8.4,66,1.56);const f=lean('csLadFg',560,['paint',{color:'#e2701c',rough:.45}],'aluminum');lean('csLadWood',620,['paint',{color:'#7f868a',rough:.8}],['paint',{color:'#7f868a',rough:.8}]);R.fg=f.group;
  f.print(plate(200,520,'#f6f4ee','#14181b',[['FIBER-',150,56],['GLASS',230,56],['RAILS',330,56]]),2.4,6.2,-8.4,66,1.56)}

 /* the log board, the cord and the wheelbarrow */
 {const l=keep(part('csLog',500,62,BOX[2]+.6),'log');l.box(['wood',{color:'#7a5a3a'}],47,33,1.2,0,0,.4,{r:.3});l.print(log.m,44,30.1,0,0,1.1);
  const c=keep(part('csCoil',508,0,BOX[2]+42),'coil');for(let i=0;i<6;i++)c.ring(CORD,13-(i%2)*1.6,.85,0,1+i*1.15,0,{thin:9,seg:40});c.tube(CORD,[[13,1.2,0],[24,1.1,14],[60,1.1,18],[96,1.1,10],[118,1.1,16]],.85,{soft:true,steps:50,seg:9});R.band=new T.MeshStandardMaterial({color:'#23a05a',roughness:.6});for(const a of [.7,2.6]){const q=c.at(Math.cos(a)*12.4,4,Math.sin(a)*12.4,[0,-a,0]);const o=q.box(BLK,5,8.4,5.6,0,0,0,{r:.8});o.material=R.band}c.box(BLK,6,2.4,2.6,121,1.6,16.6,{r:.7});
  const t=keep(part('csRedTag',508+100,0,BOX[2]+62),'redtag');t.wire('steel',[[0,2.2,-8],[0,4,-2],[0,1,2]],.14,{seg:6});t.at(0,6.2,7,[-PI/2+1,0,0]).print(plate(340,420,'#a8120c','#ffffff',[['DO NOT',110,84],['USE',215,110],['Test first',330,64]]),14,17.2,0,0,0)}
 {const b=keep(part('csBarrow'),'barrow'),h=PINE,tr=['paint',{color:'#2f6db3',rough:.45}];b.cyl(RUB,8,4,0,8,-26,{axis:'x',seg:30,bevel:1});b.cyl(STEEL,3.4,4.6,0,8,-26,{axis:'x',seg:18});for(const s of [-1,1]){b.tube(h,[[s*4,8,-27],[s*8,17,0],[s*11,27,33]],1.1,{bend:4,seg:9});b.tube(STEEL,[[s*8,18,6],[s*9.4,1,12],[s*9.4,1,18],[s*9.8,22,20]],.7,{bend:1.5,seg:8});b.cyl(RUB,1.4,6,s*10.8,26,31,{rot:[PI/2-.29,0,s*-.08],seg:12})}
  b.plate(tr,[[-14,30,2],[14,30,2],[11,16,3],[-11,16,3]],34,0,0,-2,{bevel:.6});b.ball(['concrete',{color:'#8b867e'}],14,0,25,-2,{seg:24}).scale.set(.74,.72,1)}

 /* five cords on the front of the house */
 {const z=HZ1+1.3;const a=part('csCordStaple');keep(a,'c1');a.tube(CORD,[[128,4,z+.4],[134,34,z+.4],[204,34,z+.4]],.85,{bend:5,seg:10});a.box(BLK,6,2.6,2.6,206,34,z+.4,{r:.7});for(let i=0;i<5;i++)a.tube('steel',[[132.4+i*15.85-.0,32.6,z-.9],[132.4+i*15.85,35.6,z-.9],[132.4+i*15.85,35.6,z+1.5],[132.4+i*15.85,32.4,z+1.5],[132.4+i*15.85,32.4,z-.9]],.32,{bend:.3,seg:7});
  const n=keep(part('csCordNail'),'c2'),nx=179.4;n.cyl('steel',.36,6,nx,73,z+1.6,{axis:'z',seg:10});n.cyl('steel',.9,.4,nx,73,z+4.6,{axis:'z',seg:12});for(let i=0;i<4;i++){const s=i*1.1;n.tube(CORD,[[nx,73.8,z+.8+s*.8],[nx+6+s,64,z+1+s*.5],[nx+5+s,47,z+1+s*.5],[nx,42-s,z+1+s*.5],[nx-5-s,47,z+1+s*.5],[nx-6-s,64,z+1+s*.5],[nx,73.8,z+.8+s*.8]],.8,{soft:true,steps:44,seg:9})}
  const d=part('csFrontDoor',213.4,0,HZ1-1);const q=keep(d,'door');q.box(['paint',{color:'#7c8f66',rough:.6}],41.6,82,1.7,20.8,44.4,0,{r:.2});for(const y of [24,62])q.box(['paint',{color:'#6d7f59',rough:.6}],30,30,.4,20.8,y,1,{r:.3});q.ball('chrome',1.4,38,42,2.6,{seg:16});
  const e=keep(part('csCordDoor'),'c3');e.tube(CORD,[[256.4,26,z-6],[256.8,20,z-1],[259,12,z+3],[258,2,z+7],[250,1,z+18],[238,1,z+24]],.85,{soft:true,steps:36,seg:10});e.box(BLK,6,2.4,2.8,235,1.4,z+25.4,{r:.7,rot:[0,.44,0]});e.ball(CORD,1.3,256.8,20,z-.6,{seg:14}).scale.set(.45,1.3,1.1);
  const w=keep(part('csCordWorn'),'c4');w.tube(CORD,[[268,1.1,z+9],[280,1.1,z+16],[287,1.1,z+15]],.95,{soft:true,steps:18,seg:10});w.tube(CORD,[[294,1.1,z+13.6],[303,1.1,z+13],[312,1.1,z+21]],.95,{soft:true,steps:18,seg:10});for(const [m,o] of [[COP,-.36],[COP,.36],[['plastic',{color:'#f1f1ea'}],0]])w.tube(m,[[286.6,1.3+Math.abs(o),z+15+o],[290.4,1.9+o,z+14.7+o*2],[294.6,1.3+Math.abs(o),z+13.6+o]],.34,{soft:true,steps:12,seg:8});w.box(BLK,3,2.4,5.6,266,1.4,z+6,{r:.7,rot:[0,.7,0]});w.box(BLK,3,2.4,5.6,314,1.4,z+24,{r:.7,rot:[0,.7,0]});
  const y=keep(part('csCordRamp'),'c5');const Y=y.at(-94,0,36);Y.tube(CORD,[[304,1,z+44],[318,1,z+30],[332,1.1,z+24],[376,1.1,z+24],[396,1,z+30]],.85,{soft:true,steps:40,seg:10});Y.box(BLK,6,2.4,2.8,399,1.4,z+31.5,{r:.7,rot:[0,-.4,0]});Y.plate(BLK,[[-14,0],[14,0],[6,3.8],[-6,3.8]],44,354,.1,z+24,{rot:[0,PI/2,0],bevel:.2});Y.plate(YEL,[[-5.4,3.6],[5.4,3.6],[5.4,4.1],[-5.4,4.1]],43.4,354,.1,z+24,{rot:[0,PI/2,0],bevel:.1});
  const m=keep(part('csCordRamp'),'good');m.box(['plastic',{color:'#2f6db3'}],2.2,7,1.6,179.4,75,z+.6,{r:.5});m.tube(['plastic',{color:'#2f6db3'}],[[179.4,73,z+1],[179.4,71,z+5.4],[179.4,75.6,z+6]],.75,{bend:1.2,seg:10})}

 /* digging */
 {const t=keep(part('csTrench'),'trench');t.box(['soil',{color:'#3d2d20'}],1,.5,34,.5,.1,0,{r:.05,s:1})}
 {const s=part('csTrench',0,0,0);keep(s,'heap');const r=rng(4);for(let i=0;i<11;i++)s.ball(DIRT,13+r()*9,-306+i*16+r()*6,1,MARKZ-46+r()*8,{seg:14}).scale.set(1.2,.72,1)}
 {const d=keep(part('csDigger'),'digger'),OR=['paint',{color:'#e07a17',rough:.42}];for(const z of [-24,24]){d.box(RUB,82,17,13,0,9.4,z,{r:7,s:4});for(let i=-3;i<=3;i++)d.cyl(DARK,4.4,13.8,i*10.4,8.4,z,{axis:'z',seg:18})}d.box(DARK,56,9,36,0,17,0,{r:1});d.box(OR,3,14,62,48,11,0,{r:.8});d.box(DARK,22,4,30,38,14,0,{r:.6});d.cyl(DARK,17,5,0,24,0,{seg:30});
  d.box(OR,74,22,56,-10,37,0,{r:4,s:3});d.box(OR,26,16,54,-34,54,0,{r:4,s:3});for(const x of [-18,24])for(const z of [-24,10])d.box(DARK,2.4,50,2.4,x,72,z,{r:.4});d.box(OR,48,3.4,40,3,98,-7,{r:1.2});d.box(GLS,.4,40,32,24.6,76,-7,{r:.1});d.box(GLS,42,40,.4,3,76,-24.6,{r:.1});d.box(BLK,17,4,17,-6,51,-7,{r:1.2});d.box(BLK,4,22,16,-15,63,-7,{r:1.4});
  d.box(DARK,14,16,14,32,38,17,{r:1.4});d.tube(OR,[[34,42,17],[52,86,17],[74,112,17],[104,106,17]],5.2,{bend:16,seg:12});d.tube(OR,[[98,112,17],[122,60,17],[128,34,17]],4.4,{bend:6,seg:12});d.tube('chrome',[[60,86,17],[86,118,17],[98,116,17]],1.5,{bend:3,seg:10});d.tube(DARK,[[36,34,17],[54,60,17],[66,92,17]],2.6,{bend:4,seg:12});
  const b=d.at(128,30,17);b.plate(DARK,[[-6,4,2],[6,5,2],[14,-6,4],[12,-20,6],[-2,-30,4],[-12,-26,2],[-3,-14,4]],28,0,0,0,{bevel:.4});for(let i=0;i<4;i++)b.box('steel',3.2,8,3,-12.4,-28,-10.4+i*7,{r:.4,rot:[0,0,-.9]})}
 {const h=keep(part('csHole',POST[0],0,MARKZ),'hole'),r=rng(9);h.cyl(['soil',{color:'#2e2118'}],19,.6,0,.25,0,{seg:36,bevel:0});h.cyl(['rubber',{color:'#c5221a'}],2.6,34,0,1.6,0,{axis:'z',seg:18});for(let i=0;i<20;i++){const a=i/20*PI*2;h.ball(DIRT,5+r()*2.6,Math.cos(a)*21,.4,Math.sin(a)*21,{seg:10}).scale.set(1.1,.7,1.1)}}
 },{});
 const S=g.userData;S.refs=R;S.root=g.children[0];
 const ft=(o,name)=>{o.name=name;o.userData.part=name;o.userData.keep=true;g.add(o);return o};

 /* the scaffold: it is carried by hand, so it stands right in the stage. Its zero is halfway up. */
 const MIDY=110,sc=ft(Rig.gear(k0=>{const k=k0.at(0,-MIDY,0),m=['paint',{color:'#2f8f5b',rough:.45}],L=84,W=52;for(const x of [-L/2,L/2]){for(const z of [-W/2,W/2]){k.cyl(m,1,220,x,113,z,{seg:12});k.box(STEEL,8,.6,8,x,2.4,z,{r:.1});k.box(PLANK,14,1.8,14,x,1,z,{r:.2})}for(const y of [10,56,62,116,122,176])k.cyl(m,.8,W,x,y,0,{axis:'z',seg:10});for(let y=20;y<176;y+=12)k.cyl(m,.6,16,x,y,-W/2+8,{axis:'z',seg:8});for(let q=0;q<3;q++)k.cyl(m,.8,46,x,33+q*60,-W/2+16,{seg:10})}
  for(const z of [-W/2,W/2])for(let q=0;q<3;q++)for(const s of [-1,1])k.cyl(STEEL,.5,Math.hypot(L,44),0,33+q*60,z+s*.6,{rot:[0,0,s*Math.atan2(L,44)],seg:8});
  for(let i=0;i<5;i++)k.box(PLANK,L+18,1.8,9.4,0,179,-W/2+6+i*10,{r:.2});for(const y of [201,221]){for(const z of [-W/2,W/2])k.cyl(YEL,.8,L,0,y,z,{axis:'x',seg:10});for(const x of [-L/2,L/2])k.cyl(YEL,.8,W,x,y,0,{axis:'z',seg:10})}for(const z of [-W/2,W/2])k.box(PLANK,L,5.4,1,0,183,z,{r:.2});for(const x of [-L/2,L/2])k.box(PLANK,1,5.4,W,x,183,0,{r:.2})}),'csScaffold');S.scaf=sc;
 const at=(x,z)=>[x/12,MIDY/12,z/12];S.spots={back:at(255,HZ0-36),corner:at(HX0-36,HZ0-4),front:at(HX0-36,72)};S.scafHome=at(-60,40);S.scafTurn=k=>{sc.rotation.y=k==='back'?0:PI/2};
 S.scafGap=()=>{sc.updateWorldMatrix(true,true);g.updateWorldMatrix(true,false);let best=1e9;for(const x of [-42,42])for(const z of [-26,26]){const p=g.worldToLocal(sc.localToWorld(V(x/12,(222-MIDY)/12,z/12))).multiplyScalar(12),top=wireY(p.x)+2.6;best=Math.min(best,Math.hypot(p.z-NEAR,Math.max(0,top-p.y)))}return best/12};

 /* people */
 const M={op:crewman('csCab',{sit:true,hat:'#f2b81f',skin:'#a8744f'}),spot:crewman('csSpotter',{color:'#f0761c',skin:'#d9b08c',cut:'tail',hair:'#5b3b22',hat:'#2f8f5b',extra:k=>{k.box(BLK,2.6,6,1.6,-8.6,33,3.6,{r:.4});k.cyl(BLK,.24,5,-9.2,38,3.6,{seg:6})}}),a:crewman('csHelpers',{skin:'#8a5a3c',hat:'#f4f4ee'}),b:crewman('csHelpers',{color:'#f0761c',skin:'#e0b894',cut:'bun',hair:'#2b2019',hat:'#2f6db3',pants:'#4b4a42'}),
  c1:crewman('csLadFg',{skin:'#c58f6c',hat:'#2f6db3'}),c2:crewman('csLadFg',{color:'#f0761c',skin:'#7d5136',cut:'curly',hat:'#f4f4ee'}),push:crewman('csBarrow',{skin:'#d9b08c',hat:'#f2b81f',pose:'stand'}),
  dig:crewman('csHands',{color:'#f0761c',skin:'#a8744f',pose:'cup',sit:false,hat:'#f4f4ee',extra:k=>{const r=['rubber',{color:'#c9241b',rough:.55}];for(const s of [-1,1]){k.tube(r,[[s*8.6,46.8,7],[s*6.7,47.3,13.6]],2.3,{seg:14});k.ball(r,2.5,s*6.3,47.6,15.6,{seg:16}).scale.set(1,1,1.3)}k.tube(PINE,[[6.6,62,14.2],[6.4,14,18.6]],.75,{seg:10});k.box(PINE,6,1.4,1.4,6.6,62.4,14.2,{r:.5});k.plate(STEEL,[[-4.4,7,1],[4.4,7,1],[4.2,-3,3],[0,-8,1],[-4.2,-3,3]],.4,6.2,8.4,19,{rot:[.1,0,0]})}}),
  drive:crewman('csDigger',{sit:true,skin:'#d9b08c',hat:'#f4f4ee'}),
  el:crewman('csTester',{color:'#f0761c',skin:'#a8744f',cut:'tail',hair:'#1d1916',hat:'#f4f4ee',pose:'cup',sit:false,extra:k=>{const r=['rubber',{color:'#c9241b',rough:.55}];for(const s of [-1,1]){k.tube(r,[[s*8.6,46.8,7],[s*6.7,47.3,13.6]],2.3,{seg:14});k.ball(r,2.5,s*6.3,47.6,15.6,{seg:16}).scale.set(1,1,1.3)}k.box(['plastic',{color:'#e6b01e'}],3.8,7,1.7,-6.4,51,17.6,{r:.5});k.box(['paper',{color:'#cdd8c4'}],2.8,1.8,.1,-6.4,52.8,18.5,{r:.02});k.wire(BLK,[[-6.4,47.6,18],[-2,43,21],[4,46,19],[6.4,50,19]],.2,{seg:6});k.cyl(RED,.5,5,6.4,51,18,{rot:[.6,0,0],seg:10})}})};
 for(const m of new Set(Object.values(M)))g.add(m);
 M.op.scale.setScalar(.92);M.drive.scale.setScalar(.92);

 /* what electricity looks like here: a glow where it touches, and rings in the ground */
 const hot=ft(new T.Group(),'csHot');{const m=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending});for(const [r,c,o] of [[.42,'#fff6c8',.95],[.95,'#ffd35a',.4],[1.7,'#ff9a2e',.2]])hot.add(new T.Mesh(new T.SphereGeometry(r,24,16),m(c,o)))}
 const zone=ft(new T.Group(),'csZone');const rings=[[8,'#d8231b',.6],[16,'#e85a1c',.44],[25,'#f29a1f',.32],[35,'#f4cf45',.24]].map(([r,c,o],i,A)=>{const q=new T.Mesh(new T.RingGeometry(i?A[i-1][0]+.12:0,r,72).rotateX(-PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));zone.add(q);return q});zone.position.set(CR[0]/12,.05,CR[1]/12);

 const now=S.now={crane:1,swing:-90,elev:26,rope:40,hot:0,ring:0,flags:0,near:0,crew:null,ground:0,sign:0,lad:0,flat:0,scaf:null,fixed:0,lamp:null,pop:0,months:null,barrow:null,redtag:0,cords:0,mend:0,dig:null,hand:0,off:0,gen:1,off2:0,test:0};
 /** Where the tip of the boom is, in inches of the site. */
 const reach=(s,L=BOOM,e=now.elev)=>{const r=L*Math.cos(e*D)-20,h=86+L*Math.sin(e*D),a=s*D;/* the boom sits 12 to the right of the middle */return[CR[0]+Math.sin(a)*r+Math.cos(a)*12,h,CR[1]-Math.cos(a)*r+Math.sin(a)*12]};
 const gapAt=s=>{let best=1e9;const see=p=>{const y=wireY(p[0])+2.6;best=Math.min(best,Math.hypot(p[2]-NEAR,p[1]-y))};for(let i=6;i<=40;i++){const p=reach(s,BOOM*i/40);p[1]+=6;see(p)}const t=reach(s),a=s*D,y0=t[1]-now.rope-66,r=[t[0],0,t[2]];for(let y=y0+50;y<=t[1];y+=6)see([r[0],y,r[2]]);for(const x of [-48,48])for(const z of [-24,24])for(const y of [y0,y0+18])see([r[0]+x*Math.cos(a)-z*Math.sin(a),y,r[2]+x*Math.sin(a)+z*Math.cos(a)]);return best/12};
 S.gap=()=>gapAt(now.swing);S.swingFor=f=>{let a=0,b=100;for(let i=0;i<30;i++){const m=(a+b)/2;gapAt(-m)<f?a=m:b=m}return-(a+b)/2};

 S.set=(v={})=>{Object.assign(now,v);const vis=(n,b)=>{(R[n]||n).visible=!!b};
  vis('clamps',now.ground);vis('sign',now.sign);
  /* crane */
  const on=!!now.crane;vis('crane',on);vis('rope',on);vis('load',on);M.op.visible=on;R.turn.rotation.y=-now.swing*D;R.boom.rotation.x=now.elev*D;
  {const c=Math.cos(now.elev*D),s=Math.sin(now.elev*D),e=[0,-9*c+130*s,-130*c-9*s],dy=86+e[1]-58,dz=20+e[2]+10,len=Math.hypot(dy,dz),a=Math.atan2(dz,dy);for(const n of ['ram','ramB'])R[n].rotation.x=a;R.ram.scale.y=len}
  {const t=reach(now.swing);R.rope.position.set(t[0],t[1]-6,t[2]);R.rope.scale.y=Math.max(1,now.rope-6);R.load.position.set(t[0],t[1]-now.rope-66,t[2]);R.load.rotation.y=R.rope.rotation.y=-now.swing*D}
  {const a=now.swing*D,x=-24,z=6;M.op.position.set((CR[0]+x*Math.cos(a)-z*Math.sin(a))/12,(48+16.5-16*.92)/12,(CR[1]+x*Math.sin(a)+z*Math.cos(a))/12);M.op.rotation.y=PI-a}
  vis('flags',now.flags);R.flags.position.z=-120*clamp(now.near,0,1);M.spot.visible=false;if(now.flags)stand(M.spot,-610,30,PI*.62);
  M.a.visible=M.b.visible=false;if(on&&now.crew!==null){const t=now.crew;stand(M.a,mix(-290,-380,t),mix(100,520,t),t>.02&&t<.98?-.2:t>.5?PI*.84:PI*.62);stand(M.b,mix(-262,-310,t),mix(178,560,t),t>.02&&t<.98?-.1:t>.5?PI*.89:PI*.72)}
  hot.visible=!!now.hot;if(now.hot)hot.position.set((CR[0]+12)/12,(wireY(CR[0])+2)/12,NEAR/12);zone.visible=now.ring>.01;rings.forEach((r,i)=>{r.visible=now.ring*4>i+.01;r.scale.setScalar(clamp(now.ring*4-i,.01,1)*.25+.75)});
  /* ladders */
  for(const n of ['csLadAl','csLadFg','csLadWood'])vis(n,now.lad);{const f=clamp(now.flat,0,1),q=R.fg;q.rotation.set(mix(-Math.asin(30/120),0,f),0,f*PI/2);q.position.set(mix(560,626,f),mix(0,34.5,f),mix(BOX[2]+34,BOX[2]+72,f));M.c1.visible=M.c2.visible=false;if(now.lad&&f>.4){stand(M.c1,528,BOX[2]+81,-PI/2);stand(M.c2,604,BOX[2]+81,-PI/2)}}
  /* scaffold */
  sc.visible=now.scaf!==null;if(now.scaf){sc.position.set(now.scaf[0]/12,MIDY/12,now.scaf[1]/12);sc.rotation.y=now.scaf[2]??PI/2}
  /* the post */
  vis('mended',now.fixed);vis('lamp',now.lamp!==null);R.bulb.emissiveIntensity=now.lamp?2.6:0;R.reset.position.z=2.9+(now.pop?.55:0);
  R.bk.forEach((b,i)=>{b.position.x=i===0&&now.off?-1.6:1.6});vis('tagA',now.off);vis('tagB',now.off2);R.gsw.rotation.z=now.gen?.5:-.5;M.el.visible=false;if(now.test)stand(M.el,101,142,PI/2);
  /* the log */
  vis('log',now.months!==null);vis('coil',now.months!==null);if(now.months!==null)log.set(Math.round(now.months));R.band.color.set(now.redtag?'#cf2318':'#23a05a');vis('barrow',now.barrow!==null);M.push.visible=false;vis('redtag',now.redtag);if(now.barrow!==null){const x=mix(740,540,now.barrow);R.barrow.position.set(x,0,BOX[2]+58);R.barrow.rotation.y=PI/2;stand(M.push,x+34,BOX[2]+58,-PI/2)}
  /* cords */
  for(const n of ['c1','c2','c3','c4'])vis(n,now.cords&&!now.mend);vis('c5',now.cords);vis('good',now.cords&&now.mend);vis('door',1);
  /* digging */
  const dg=now.dig!==null;for(const n of ['trench','heap','digger'])vis(n,dg);M.drive.visible=dg;if(dg){const tip=POST[0]-now.dig*12,x=tip-142;R.digger.position.set(x,0,MARKZ-17);R.trench.position.set(-330,0,MARKZ);R.trench.scale.x=Math.max(1,(now.end??tip)+330);M.drive.position.set((x-6)/12,(51+3-16*.92)/12,(MARKZ-24)/12);M.drive.rotation.y=PI/2}
  vis('hole',now.hand);M.dig.visible=false;if(now.hand)stand(M.dig,-34,MARKZ-14,PI/2-.25);
  return S};
 S.set();return g};

/* ---------- the site around it ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/** Dry hills on a clear morning, half the way around and mirrored for the rest. */
const hills=()=>{const W=2048,Hh=512,[c,g]=canvas(W,Hh),r=rng(77),Y=d=>Hh-(d+6)/40.1*Hh,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.9)]);g.fillStyle=color;g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,Hh);g.fill()};
 ridge(1.2,7.4,1.6,'#a9b6c2',31);ridge(.8,4.8,2.4,'#98a096',8);ridge(.5,2.8,3.2,'#8d8a6e',22);for(let i=0;i<220;i++){const x=r()*W,s=5+r()*12;g.fillStyle=['#5c7050','#6a7c54','#52664a'][r()*3|0];g.beginPath();g.arc(x,Y(.25+r()*.5),s,0,7);g.fill()}
 {const h=g.createLinearGradient(0,Y(2.2),0,Y(-.3));h.addColorStop(0,'rgba(180,178,166,0)');h.addColorStop(1,'rgba(172,164,148,1)');g.fillStyle=h;g.fillRect(0,Y(2.2),W,Hh);g.fillStyle='#aca494';g.fillRect(0,Y(-.3),W,Hh)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.shockSite=(rig,o)=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#4f8cc4',haze:'#bfd0da',under:'#968a76',skyline:hills()}};root.scale.setScalar(1/12);const F=n=>n/12;
 L.uHub.value.set(0,F(420),F(60));L.uPool.value.set(30,110,.72);L.uDeep.value.set(90,460);L.uHaze.value.set('#aca797');
 const piece=(name,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box:null,k:0,want:0});return q},mat=()=>pileMat(L),S=pile(19),r=S.r,con={is:'concrete',bev:.3},dirt={is:'soil',bev:0};
 /* dirt inside the fence, gravel where machines drive, then walk, curb and street */
 S.box(-5000,5000,-14,0,-300,5000,'#9a8264',dirt);for(const [a,b,c,d] of [[-420,110,20,200],[-90,700,196,300],[-420,90,290,410]])S.box(a,b,-2,.03,c,d,'#8d8371',{is:'concrete',mottle:.6,bev:0});
 for(let i=0;i<150;i++){const x=mix(-900,1100,r()),z=mix(-280,900,r()),q=1.2+r()*2.6;if(x>100&&x<420&&z>-110&&z<200)continue;S.add(new T.IcosahedronGeometry(q,1).scale(1.3,.6,1),['#a4927a','#877a68','#b3a28a'][i%3],{is:'soil',bump:.2,vary:.1},x,.2,z,[r(),r()*6,0])}
 for(let x=-1500;x<1500;x+=60)S.box(x+.4,x+59.6,-6,1,-372,-312,'#a9aaa5',{...con,vary:.05});S.box(-3000,3000,-7,1.4,-384,-372,'#9a9b97',con);S.box(-5000,5000,-14,-5,-760,-384,'#5b5e60',{is:'concrete',mottle:.5,bev:0});for(let x=-2400;x<2400;x+=160)S.box(x,x+70,-5,-4.7,-575,-569,'#d8b13c',{is:'paint',bev:0});S.box(-3000,3000,-7,1,-840,-760,'#a4a5a0',con);S.box(-5000,5000,-15,0,-5000,-840,'#93866a',dirt);
 piece('ground',S.mesh(mat));
 /* a site fence between the dirt and the walk: posts, rails and orange mesh */
 {const Q=pile(29);for(let x=-900;x<=1100;x+=96)Q.box(x-1.6,x+1.6,0,62,-302,-298.8,'#8d9599',{is:'metal',bev:.2});for(const y of [8,34,60])Q.box(-900,1100,y,y+1.2,-301,-300,'#8d9599',{is:'metal',bev:0});for(let y=11;y<59;y+=6)Q.box(-900,1100,y,y+2.4,-300.6,-300.2,'#dd6d2b',{is:'plastic',bev:0});for(let x=-900;x<1100;x+=9)Q.box(x,x+2.2,9,59,-300.7,-300.1,'#dd6d2b',{is:'plastic',bev:0});piece('fence',Q.mesh(mat))}
 /* across the street */
 {const B=pile(17),home=(x0,x1,z0,z1,h,c,roof)=>{B.box(x0,x1,0,h,z0,z1,c,{is:'paint',bev:.5});const m=(z0+z1)/2;B.quad([x0-14,h,z1+16],[x1+14,h,z1+16],[x1+14,h+62,m],[x0-14,h+62,m],roof,{is:'concrete'});B.quad([x1+14,h,z0-16],[x0-14,h,z0-16],[x0-14,h+62,m],[x1+14,h+62,m],roof,{is:'concrete'});for(const x of [x0,x1])B.quad([x,h,x===x1?z1:z0],[x,h,x===x1?z0:z1],[x,h+60,m],[x,h+60,m],c,{is:'paint'});for(let x=x0+34;x<x1-50;x+=92)B.box(x,x+44,40,88,z1-.6,z1+1.4,'#2b3a44',{is:'plastic',rough:.2,bev:.1});B.box(x1-52,x1-18,0,80,z1-.6,z1+1.6,'#6a4a3c',{is:'paint',bev:.2})};
  home(-1180,-800,-1240,-980,118,'#b7a489','#6d6259');home(-560,-160,-1260,-990,122,'#9aa8a6','#5f6468');home(60,430,-1240,-980,116,'#b99f84','#7a5f52');home(640,1060,-1260,-990,124,'#a5a993','#64605a');
  /* beside the site: lumber, a dirt pile */
  for(let i=0;i<5;i++)for(let j=0;j<7;j++)B.box(480,670,4+i*4,7.6+i*4,260+j*6,265.4+j*6,'#c79d68',{is:'woodX',bev:.1,vary:.08});for(const x of [500,575,650])B.box(x-2,x+2,0,4,256,306,'#a47a4a',{is:'woodZ',bev:.1});
  const d=pile(8);for(let i=0;i<26;i++)d.add(new T.IcosahedronGeometry(30+d.r()*34,2).scale(1.3,.7,1.1),'#83694c',{is:'soil',vary:.06},-990+d.r()*170,d.r()*18,-60+d.r()*180,[0,d.r()*6,0]);piece('near',B.mesh(mat),d.mesh(mat))}
 {const Q=pile(23);for(const [x,z,h] of [[-720,-880,190],[-30,-900,170],[530,-890,200],[1180,-900,180],[1240,-160,170]]){Q.rod(x,h*.3,z,3.6,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.4});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*30,s=26+r()*20;Q.add(new T.IcosahedronGeometry(s,2),['#5f7a45','#6a8450','#536f40'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*46,z+Math.sin(a)*q)}}piece('trees',Q.mesh(mat))}
 return Pl};
})();
