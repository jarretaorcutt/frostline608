/* Rig gear: a small workshop and its electricity. For course/play/live-parts.js. Inches in, feet out.
   const g=Rig.Gear.liveShop(), S=g.userData;
   The back wall faces +z at z 0 and the floor is y 0. From left to right: a doorway to the storeroom, a fridge, a sink, a bench, the breaker panel, a disconnect switch, an air compressor.
   S.set({...})   leave out what does not change
     ma        milliamps shown on the training board over the bench. big: 1 writes the breaker's number on it
     bench     'clear' the charger  'cord' a drill with a cut cord  'plugs' three tools with their plugs to the front  'new' the drill with a sound cord
     tag,toss  the red tag on the drill cord, and 0..1 the drill goes into the red bin        path  1 shows the way a fault takes in two of the three tools
     cord      1 an extension cord feeds the fridge through the doorway, 0 the fridge has its own outlet
     vac       1 the wet vacuum and its cord are out      plugged  its cord is in the wall       gfci  [x,y,z] where the plug-in GFCI is, or null     power  the vacuum's lamp    leak  milliamps that do not come back
     depth     feet from the panel to the pallet, null: no pallet     barrel  0 in the way, 1 out of it, null: none     zone  1 the floor the panel needs
     door      0..1 the panel door      slot  1 a breaker space is open     bk  {bench:1,..} each breaker, 1 on
     people    null, 'three' in a row, 'job' the electrician and a coworker at the compressor
     handle    0 on, 1 off      lock  0 on its board, 1 on the switch      trio  [rosa,dev,you] three locks, 1 is on. null: none
     run       1 the compressor turns   psi  air in its tank   drain  0..1 its drain valve
   Rig.places.liveRoom   the room around it, and the storeroom behind the doorway */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const PX=125,PY=57,DX=172,DY=56,CX=228,CZ=36,TOP=36,FACE=5.6,ROW=3.1;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
/** Lines of words on one color: [words, y, size, color, weight]. */
const sheet=(w,h,bg,lines,more,o)=>Rig.print(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);more?.(g,w,h);g.textAlign='center';g.textBaseline='middle';for(const [t,y,s,c='#14181b',k=800] of lines){g.fillStyle=c;font(g,s,k);g.fillText(t,w/2,y)}g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.6,...o});
const danger=(g,w,y,h)=>{g.fillStyle='#14181b';g.fillRect(0,y,w,h);g.fillStyle='#cf2318';g.beginPath();g.ellipse(w/2,y+h/2,w*.44,h*.4,0,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=7;g.stroke()};
const STAGES=[[.5,1,'1','A faint tingle'],[2,5,'5','A slight shock'],[6,49,'6 to 30','Your hand may lock shut'],[50,999,'50 to 150','Breathing can stop'],[1000,1e9,'1,000 and up','The heart can stop']];
/** The training board. It is painted again whenever the current changes. */
const board=now=>Rig.print(1500,760,(g,w,h)=>{
 const ma=now.ma,at=STAGES.findIndex(([a,b])=>ma>=a&&ma<=b),hot=at<0?'#3b4a54':['#2f9e63','#d9a21b','#e0701c','#d3321f','#a3130c'][at];
 g.fillStyle='#f4f1e6';g.fillRect(0,0,w,h);g.fillStyle='#17303f';g.fillRect(0,0,w,104);g.fillStyle='#fff';font(g,56,900);g.textBaseline='middle';g.fillText('WHAT CURRENT DOES TO A BODY',44,56);
 /* a figure, and the way the current takes from hand to foot */
 g.lineCap=g.lineJoin='round';g.strokeStyle='#8fa0a8';g.fillStyle='#8fa0a8';g.beginPath();g.arc(236,206,48,0,7);g.fill();g.lineWidth=88;g.beginPath();g.moveTo(236,310);g.lineTo(236,440);g.stroke();g.lineWidth=36;g.beginPath();g.moveTo(262,292);g.lineTo(372,292);g.lineTo(424,250);g.stroke();g.beginPath();g.moveTo(208,292);g.lineTo(150,370);g.lineTo(148,452);g.stroke();g.lineWidth=44;g.beginPath();g.moveTo(214,462);g.lineTo(206,690);g.moveTo(258,462);g.lineTo(268,690);g.stroke();
 g.fillStyle='#4b5860';g.fillRect(414,150,70,200);
 if(at>=0){g.strokeStyle=hot;g.lineWidth=12+at*5;g.beginPath();g.moveTo(424,250);g.lineTo(372,292);g.lineTo(262,296);g.quadraticCurveTo(226,330,232,452);g.lineTo(207,688);g.stroke()}
 g.fillStyle=hot;font(g,now.big?104:150,900);const n=ma>=1000?ma.toLocaleString('en-US'):String(Math.round(ma));g.fillText(n,540,206);const q=g.measureText(n).width;g.fillStyle='#4b5860';font(g,48,700);g.fillText('milliamps',560+q,232);
 STAGES.forEach(([,,a,b],i)=>{const y=350+i*80;if(i===at){g.fillStyle=hot;g.fillRect(526,y-38,w-566,76)}g.fillStyle=i===at?'#fff':'#5d6b73';font(g,44,900);g.fillText(a,546,y+2);font(g,42,i===at?800:600);g.fillText(b,880,y+2)});g.textBaseline='alphabetic'},{roughness:.55});
P.lpTag=()=>sheet(420,640,'#f7f5ee',[['DANGER',112,66,'#fff',900],['DO NOT',290,86,,900],['USE',386,86,,900],['Cord is cut',520,44,,700]],(g,w)=>danger(g,w,40,146));
P.lpLockTag=()=>sheet(420,640,'#f7f5ee',[['DANGER',112,66,'#fff',900],['DO NOT',262,70,,900],['OPERATE',340,70,,900],['Do not remove',424,40,,700],['this tag',468,40,,700],['ROSA',566,72,'#cf2318',900]],(g,w)=>danger(g,w,40,146));
P.lpBin=()=>sheet(900,340,'#b7241b',[['OUT OF',116,120,'#fff',900],['SERVICE',238,120,'#fff',900]]);
P.lpDouble=()=>Rig.print(620,250,(g,w,h)=>{g.fillStyle='#f7f5ee';g.fillRect(0,0,w,h);g.strokeStyle='#14181b';g.lineWidth=14;g.strokeRect(36,50,150,150);g.strokeRect(76,90,70,70);g.fillStyle='#14181b';g.textBaseline='middle';font(g,62,900);g.fillText('DOUBLE',216,92);g.fillText('INSULATED',216,166);g.textBaseline='alphabetic'},{roughness:.6});
P.lpDoor=()=>sheet(700,620,'#f7f5ee',[['PANEL A',106,92,'#fff',900],['KEEP CLEAR',310,96,,900],['3 feet, always',430,64,,700],['120 / 240 volts',540,52,,600]],(g,w)=>{g.fillStyle='#17303f';g.fillRect(0,0,w,206)});
const card=t=>()=>sheet(520,230,'#f9f7ef',[[t,118,t.length>9?62:t.length>7?76:88,,900]],(g,w,h)=>{g.strokeStyle='#c9c4b2';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12)});
P.lpDisco=()=>sheet(640,420,'#f7f5ee',[['AIR',104,104,,900],['COMPRESSOR',216,70,,900],['240 volts',330,58,,600]]);
P.lpOnOff=()=>sheet(200,600,'#30383d',[['ON',70,86,'#fff',900],['OFF',530,86,'#fff',900]]);
P.lpStart=()=>Rig.print(400,560,(g,w,h)=>{g.fillStyle='#e9e6da';g.fillRect(0,0,w,h);g.fillStyle='#14181b';g.textAlign='center';font(g,66,900);g.fillText('START',w/2,76);g.fillText('STOP',w/2,344);g.textAlign='left'},{roughness:.6});
P.lpGauge=()=>Rig.print(400,400,(g,w,h)=>{g.fillStyle='#fbfaf4';g.fillRect(0,0,w,h);g.strokeStyle='#14181b';g.fillStyle='#14181b';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<=15;i++){const a=(-225+i*18)*PI/180,c=Math.cos(a),s=Math.sin(a);g.lineWidth=i%5?6:12;g.beginPath();g.moveTo(200+c*170,200+s*170);g.lineTo(200+c*(i%5?150:140),200+s*(i%5?150:140));g.stroke();if(i%5===0){font(g,42,800);g.fillText(i*10,200+c*108,200+s*108)}}font(g,34,700);g.fillText('psi',200,300);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.4});
P.lpGfci=()=>Rig.print(360,560,(g,w,h)=>{g.fillStyle='#f0bd22';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#14181b';font(g,92,900);g.fillText('GFCI',w/2,76);for(const [y,c,t] of [[230,'#1c2226','TEST'],[380,'#c3271c','RESET']]){g.fillStyle=c;g.fillRect(60,y-56,240,112);g.fillStyle='#fff';font(g,62,900);g.fillText(t,w/2,y+3)}g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
const lockName=(t,c)=>()=>sheet(360,300,c,[[t,156,t.length>3?116:136,'#fff',900]]);
P.lpWet=()=>sheet(420,640,'#f0c223',[['WET',210,130,,900],['FLOOR',350,110,,900]],(g,w)=>{g.lineWidth=14;g.strokeStyle='#14181b';g.strokeRect(24,24,w-48,592)});
P.lpPhone=()=>sheet(420,300,'#f7f5ee',[['EMERGENCY',84,56,'#c3271c',900],['911',200,130,'#c3271c',900]]);
P.lpAid=()=>Rig.print(400,400,(g,w,h)=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,w,h);g.fillStyle='#1f8a4c';g.fillRect(150,50,100,300);g.fillRect(50,150,300,100)},{roughness:.5});

Object.assign(Rig.PARTS,{
 lpBoard:['Training board','Current from hand to foot, for one second.'],lpBench:['Workbench','Dry wood on steel legs.'],
 lpDrill:['Drill','Three-prong plug and a metal case.'],lpDrillBody:['Drill body','The case is sound.'],lpDrillCord:['Cord','The outer jacket is what keeps you away from the wires.'],lpCut:['Cut in the cord','The jacket is open and copper shows.'],lpDrillPlug:['Plug','Three pins, all straight.'],lpChuck:['Chuck','Holds the bit.'],lpTag:['Danger tag','Tells the next person not to plug it in.'],lpBin:['Out of service bin','Broken tools wait here until somebody qualified fixes them.'],
 lpPlugGood:['Plug on the blue sander','Two flat pins and one round one.'],lpPlugCut:['Plug on the orange drill','Two flat pins, and a stub.'],lpPlugTwo:['Plug on the green saw','Two flat pins. Its tag says double insulated.'],lpPath:['The way a fault takes',''],
 lpDoorCord:['Extension cord','Meant for a while, not for good.'],lpShopDoor:['Storeroom door','It shuts on whatever lies under it.'],lpFridge:['Fridge','It never moves.'],lpNewOutlet:['New outlet','Fixed wiring in a steel pipe, put in by an electrician.'],
 lpSink:['Sink','Its drain leaked.'],lpPuddle:['Wet floor','Water and current do not mix.'],lpWetSign:['Wet floor sign','Warns people before they step in.'],lpVac:['Wet vacuum','Made to pick up water. The label says so.'],lpVacCord:['Cord of the vacuum','Runs over dry floor.'],lpOutlet:['Wall outlet','Where the power comes from.'],lpGfci:['Plug-in GFCI','Shuts off when some of the current goes missing.'],
 lpPanel:['Breaker panel','Every circuit in the shop starts here.'],lpPanelDoor:['Panel door','Opens for the breakers. The steel cover behind it stays on.'],lpCover:['Steel cover','Four screws hold it. Behind it are live parts.'],lpMain:['Main breaker','Shuts off everything after it. The wires that feed it stay live.'],lpOpenSlot:['Open space','A breaker was taken out here and nothing was put back.'],lpBlank:['Blank filler','Closes an unused space.'],
 lpBkLights:['Breaker 1','Lights.'],lpBkSink:['Breaker 2','Sink wall.'],lpBkBench:['Breaker 3','Bench.'],lpBkFridge:['Breaker 4','Fridge.'],lpBkMisc:['Breaker 5','Marked “MISC”.'],lpBkComp:['Breaker 6','Air compressor, 240 volts. Two handles tied together.'],
 lpZone:['The floor it needs','3 feet deep and at least 30 inches wide.'],lpPallet:['Pallet of boxes','Somebody set it down “just for now”.'],lpBarrel:['Trash barrel','It rolls.'],lpCharger:['Battery charger','Plugged in on the bench.'],
 lpManager:['Shop manager','Runs the shop. No electrical training.'],lpOldHand:['Coworker','25 years here. Uses the compressor every day.'],lpElectrician:['Rosa, the electrician','Trained on this equipment, and has shown the skill.'],lpMeter:['Tester','Shows if a wire is live. For qualified people.'],
 lpDisco:['Disconnect switch','Cuts the compressor off from its power.'],lpHandle:['Switch handle','Up is on, down is off.'],lpLock:['Lock and tag','One lock, one key, one name.'],lpLockBoard:['Lock board','Where the locks wait.'],lpHasp:['Lockout hasp','Lets several locks hold one switch.'],lpLockRosa:['Red lock','Rosa’s.'],lpLockDev:['Blue lock','Dev’s.'],lpLockYou:['Green lock','Yours.'],
 lpCompressor:['Air compressor','Pumps air into the tank under it.'],lpStart:['Start and stop buttons','They only tell the motor what to do. They do not cut the power.'],lpDrain:['Drain valve','Lets the air out of the tank.'],lpGauge:['Tank gauge','Shows the air still in the tank.'],lpMotorBox:['Motor wiring box','Live inside when the switch is on.'],lpAir:['Air','It leaves fast and loud.'],
 lpPhone:['Phone','911.'],lpAid:['First aid kit',''],lpConduit:['Conduit','Steel pipe with the wires inside.'],lpBroom:['Broom','A dry wooden handle.']});

G.liveShop=()=>{const R={},now={ma:0,big:0,bench:'clear',tag:0,toss:0,path:0,cord:1,vac:0,plugged:0,gfci:null,power:0,leak:0,depth:null,barrel:null,zone:0,door:0,slot:0,bk:{lights:1,sink:1,bench:1,fridge:1,misc:1,comp:1},people:null,handle:0,lock:0,trio:null,run:0,psi:120,drain:0,lamp:1};
 const keep=q=>{q.group.userData.keep=true;return q.group};
 const g=Rig.gear((k,part)=>{
 const dark=['plastic',{color:'#23292e'}],gray=['paint',{color:'#8f999e'}],grayD=['paint',{color:'#6f7b81'}],steel='steel',galv='galv',white=['plastic',{color:'#e6e4da'}],blk=['plastic',{color:'#14181b'}],red=['paint',{color:'#c3271c',rough:.4}],wood=['wood',{color:'#b48a58'}],orange=['rubber',{color:'#e8641a'}],brass='brass',jacket=['rubber',{color:'#33393e'}];
 /** An outlet with its plate, bigger than life so it reads from across the room. */
 const outlet=(q,x,y,z=0)=>{q.box(white,5,7.6,.5,x,y,z+.3,{r:.2});for(const s of [-1,1]){q.box(['plastic',{color:'#f6f4ec'}],3.2,2.6,.4,x,y+s*1.75,z+.6,{r:.5});for(const e of [-1,1])q.box(blk,.24,.9,.1,x+e*.6,y+s*1.75+.3,z+.8,{r:.02});q.cyl(blk,.28,.1,x,y+s*1.75-.75,z+.8,{axis:'z'})}};
 /** A plug that points at you. pins: 3, 2, or 'cut'. */
 const plug=(q,pins,c=jacket)=>{q.box(c,2.7,2.4,2.8,0,0,-1.4,{r:.55});q.box(c,2.2,1.9,1.6,0,0,-3.2,{r:.5});q.cyl(c,.62,1.6,0,0,-4.6,{axis:'z'});for(const s of [-1,1])q.box(brass,.2,.8,1.6,s*.66,-.35,.7,{r:.06});if(pins===3)q.cyl(brass,.3,1.9,0,.62,.9,{axis:'z',bevel:.14});if(pins==='cut'){q.cyl(blk,.42,.06,0,.62,.02,{axis:'z'});q.cyl(brass,.29,.22,0,.62,.1,{axis:'z',rot:[PI/2+.2,0,0],bevel:.02})}};
 /** A hand tool lying on its side. The handle and its cord come toward you. */
 const tool=(q,c,kind)=>{const m=['plastic',{color:c,rough:.4}];if(kind==='sander'){q.box(m,7.4,3.4,4.4,0,2.6,0,{r:1.2});q.box(dark,8.4,1.1,5,0,.7,0,{r:.2});q.box(['paper',{color:'#a8794a'}],8.4,.2,5,0,.1,0,{r:.02});q.box(dark,2,1.6,3,0,2.6,3,{r:.6});return}
  if(kind==='saw'){q.box(m,7.2,3.6,3.4,0,2.2,0,{r:1.1});q.box(dark,9,.5,4.6,0,.35,0,{r:.1});q.box(steel,.7,.14,3.6,-3.6,1.6,-3,{r:.02});q.box(dark,2,1.8,3,1,2.4,2.6,{r:.6});return}
  q.cyl(m,1.9,7,0,1.95,0,{axis:'x',bevel:.4});q.cyl(dark,1.95,.7,2.6,1.95,0,{axis:'x'});for(let i=0;i<4;i++)q.box(blk,.25,.3,1.6,1.1-i*.6,3.75,0,{r:.05});q.box(m,2.5,2.1,5.6,1,1.5,3.6,{r:.7,rot:[0,.12,0]});q.box(blk,.7,1.2,1.8,-.5,1.5,2.7,{r:.25})};

 /* ---------- the bench, and the board over it ---------- */
 {const b=part('lpBench');b.box(wood,74,2,28,56,TOP-1,15,{r:.2});b.box(['paint',{color:'#465158'}],72,3,1.4,56,TOP-3.5,27.6,{r:.2});for(const x of [22,90])for(const z of [4,26])b.box(['paint',{color:'#465158'}],2.6,TOP-2,2.6,x,(TOP-2)/2,z,{r:.3});b.box(wood,68,1.2,22,56,9,15,{r:.2});b.box(['paint',{color:'#7d3b2c'}],16,9,12,38,14.1,14,{r:.6});b.box(['paper',{color:'#b08c5e'}],18,11,14,70,15.1,14,{r:.2});b.box(['paint',{color:'#465158'}],74,4,1,56,TOP+2,1.4,{r:.2})}
 {const b=part('lpBoard',56,72,0);b.box(['paint',{color:'#2c3a43'}],60,31.4,1.4,0,0,.9,{r:.3});R.board=board(now);b.print(R.board,58,29.4,0,0,1.65)}
 {const o=part('lpOutlet');outlet(o,74,47.5);outlet(o,4,46);o.cyl(galv,.5,96,4,98,1,{seg:10});o.cyl(galv,.5,2.2,74,52.4,1,{seg:10})}
 /* the charger */
 {const c=part('lpCharger',68,TOP,13);R.charger=keep(c);c.box(['plastic',{color:'#d3a019'}],9,5,7,0,2.6,0,{r:.8});c.box(blk,6,3.4,.3,0,2.8,3.5,{r:.2});c.box(blk,5,3.6,4,0,6.6,-.4,{r:.6});c.wire(jacket,[[4,2,-2],[7,1,-5],[7.6,4,-10],[6,10.4,-11.6]],.3,{steps:30});c.box(jacket,2.2,2,1.6,6,9.8,-11.4,{r:.4});const l=c.part('lpCharger',2,2.8,3.72);l.group.userData.keep=true;R.chLamp=new T.MeshStandardMaterial({color:'#331208',emissive:'#ff3b12',emissiveIntensity:2});l.cyl(R.chLamp,.55,.2,0,0,0,{axis:'z'})}
 /* the drill with the cut in its cord */
 {const d=part('lpDrill',0,TOP,0);R.drill=keep(d);const b=d.part('lpDrillBody',46,0,10);b.group.scale.setScalar(1.5);tool(b,'#1f6f8b');const c=d.part('lpChuck',46-5.2,2.9,10);c.cyl(steel,1.7,3,-1.6,0,0,{axis:'x',bevel:.3});c.cyl(['steel',{color:'#8b949a'}],.35,6,-5.6,0,0,{axis:'x'});
  const w=d.part('lpDrillCord');w.wire(jacket,[[48,2.2,18.6],[48.6,1,21],[44,.55,23.4],[36,.55,21],[33,.55,24.5],[40,.55,26],[48,.55,25.4],[50.4,.55,25.1]],.52,{steps:70,seg:12});w.wire(jacket,[[55.8,.55,24.6],[58,.55,24.3],[66,.55,22],[68,.55,16],[62,.55,12.4],[62,.8,15],[62.2,1.2,17]],.52,{steps:60,seg:12});
  const u=d.part('lpDrillPlug',62.6,1.25,22.2);u.group.rotation.y=.1;plug(u,3);
  const x=d.part('lpCut');R.cut=keep(x);for(const [a,s] of [[50.5,1],[55.7,-1]]){x.cyl(['rubber',{color:'#4b5359'}],.66,.5,a,.62,s>0?25.1:24.6,{axis:'x',bevel:.12});for(const f of [0,2.1,4.2])x.box(jacket,1.1,.1,.5,a+s*.6,.62+Math.cos(f)*.5,(s>0?25.1:24.6)+Math.sin(f)*.5,{r:.02,rot:[f,0,s*.3]})}
  for(const [c2,y,z] of [['#1a1c1e',.95,.1],['#eeece2',.55,.55],['#2b8a4b',.5,-.35]])x.wire(['plastic',{color:c2}],[[50.6,.6,25.05],[52,y,25+z],[54.2,y+.12,24.9+z],[55.7,.6,24.6]],.21,{steps:20,seg:8});x.wire('copper',[[52.5,1.07,25.1],[53.2,1.15,25.06],[53.9,1.07,25]],.23,{steps:8,seg:8});
  const ok=d.at(0,0,0);R.sound=keep(ok);ok.wire(jacket,[[50.2,.55,25.1],[53,.55,24.9],[56,.55,24.6]],.52,{steps:10,seg:12});
  const t=d.part('lpTag',57.6,.9,26.2);R.tag=keep(t);t.group.rotation.set(-.85,0,0);t.box(['paper',{color:'#f7f5ee'}],5.4,8.2,.08,0,-3,0,{r:.02,s:1});t.print(P.lpTag(),5.4,8.2,0,-3,.07);t.wire(white,[[0,.8,.05],[-.5,2,-.6],[-1.4,2.2,-1.6]],.1)}
 {const b=part('lpBin',84,TOP,15);R.bin=keep(b);const m=['plastic',{color:'#b7241b',rough:.5}];b.box(m,17,.6,15,0,.3,0,{r:.2});for(const s of [-1,1]){b.box(m,.6,10,15,s*8.4,5,0,{r:.2});b.box(m,17,10,.6,0,5,s*7.3,{r:.2})}b.print(P.lpBin(),15,5.7,0,5,7.66)}
 /* three tools with their plugs to the front */
 {const q=k.at(0,TOP,0);R.plugs=keep(q);const one=(n,x,pins,c,kind,cable)=>{const a=q.part(n,x,1.32,25.4);a.group.scale.setScalar(1.22);plug(a,pins,cable);const t=q.part(n,x-.4,0,8.6);t.group.scale.setScalar(1.35);tool(t,c,kind);const w=q.part(n);w.wire(cable,[[x+.4,2.4,14],[x+1.6,1,16.4],[x+.2,1.2,18.6],[x,1.32,20.4]],.6,{steps:30,seg:12});return a};
  one('lpPlugGood',40,3,'#2566ab','sander',jacket);one('lpPlugCut',55,'cut','#dd6d1b','drill',jacket);const c=one('lpPlugTwo',70,2,'#2e8b57','saw',jacket);const f=q.part('lpPlugTwo',74.8,1.9,20.6);f.group.rotation.set(-.6,0,0);f.box(white,7,2.9,.08,0,0,0,{r:.02,s:1});f.print(P.lpDouble(),7,2.8,0,0,.06);
  const glow=(c2)=>new T.MeshBasicMaterial({color:c2}),p=q.part('lpPath');R.path=keep(p);R.path.renderOrder=4;p.wire(glow('#21c063'),[[40,8.2,9],[41,6,13],[41.6,2.4,16],[40.2,2.6,18.6],[40,2.7,21],[40,2.95,25],[40,2.2,28.4]],.34,{steps:50,seg:10});p.wire(glow('#ff2a17'),[[55,7.6,9],[56,6,13],[56.6,2.4,16],[55.2,2.6,18.6],[55,2.7,21],[55,2.8,24.9]],.34,{steps:50,seg:10});p.ball(glow('#ff2a17'),.8,55,2.7,25.4)}

 /* ---------- the doorway, the fridge and its cord ---------- */
 {const d=part('lpShopDoor',-189,0,-6);d.group.rotation.y=1.05;d.box(['paint',{color:'#4f6d78'}],34,80,1.8,17,41,0,{r:.2});for(const y of [22,58])d.box(['paint',{color:'#46616b'}],24,28,.5,17,y,.9,{r:.3});d.ball(brass,1.4,31,38,2.2);d.box(blk,.6,79,2,34,41,0,{r:.1})}
 {const f=part('lpFridge',-116,0,17);f.box(['paint',{color:'#c2c9c9',rough:.35}],30,20,25,0,49,0,{r:1});f.box(['paint',{color:'#c2c9c9',rough:.35}],30,36,25,0,20.4,0,{r:1});f.box(['paint',{color:'#cfd5d4',rough:.3}],29.4,19.4,2.4,0,49,13.4,{r:.9});f.box(['paint',{color:'#cfd5d4',rough:.3}],29.4,35.4,2.4,0,20.4,13.4,{r:.9});for(const [y,h] of [[46,11],[30,14]]){f.box(steel,1.2,h,1.2,-11.6,y,16,{r:.4})}f.box(blk,28,2,22,0,1,0,{r:.2})}
 {const c=part('lpDoorCord');R.doorCord=keep(c);c.wire(orange,[[-160,18,-119],[-160,6,-116],[-162,.7,-104],[-170,.7,-70],[-166,.7,-30],[-171,.7,-4],[-168,.7,16],[-156,.7,30],[-144,.7,24],[-137,.7,10],[-134.4,3,3],[-133.8,14,2.4],[-128,20,2.6]],.72,{steps:150,seg:12});for(const [x,z] of [[-168.5,16.5],[-144,24]])c.box(['cloth',{color:'#b9b6a8'}],5,.16,2.6,x,1.35,z,{r:.05,rot:[0,x<-150?.2:.9,0]});c.box(white,5,7,.5,-160,18,-119.6,{r:.2});c.box(orange,2.2,2.2,2.4,-160,18.6,-118.4,{r:.5})}
 {const n=part('lpNewOutlet');R.newOutlet=keep(n);n.box(galv,5.6,8.4,2.2,-92,46,1.1,{r:.3});outlet(n,-92,46,2.1);n.cyl(galv,.62,98,-92,99,1.2,{seg:12});for(const y of [62,86])n.box(galv,3,.9,.5,-92,y,1.8,{r:.1});n.box(jacket,2.2,2.2,2,-92,44.2,3.8,{r:.5});n.wire(jacket,[[-92,43.4,4.6],[-92,36,5.6],[-94,28,4],[-100,26,2.6],[-106,28,2]],.42,{steps:40,seg:10})}

 /* ---------- the sink, the water and the vacuum ---------- */
 {const s=part('lpSink',-50,0,13);const c=['plastic',{color:'#c9cfce',rough:.4}];s.box(c,26,1.4,24,0,22.4,0,{r:.3});for(const e of [-1,1]){s.box(c,1.6,13,24,e*12.4,28.6,0,{r:.5});s.box(c,26,13,1.6,0,28.6,e*11.4,{r:.5})}for(const x of [-10.6,10.6])for(const z of [-9.6,9.6])s.box(c,2,22,2,x,11,z,{r:.4});s.tube('chrome',[[0,35,-10.6],[0,45,-10.6],[0,45,-3],[0,41,-3]],.6,{bend:2.4});for(const e of [-1,1]){s.cyl('chrome',.9,2,e*4,36,-10.6);s.box('chrome',3,.5,.7,e*4.8,37.2,-10.6,{r:.2})}s.tube(['plastic',{color:'#e8e6dc'}],[[0,22,0],[0,12,0],[0,9,0],[0,9,-5],[0,14,-5],[0,14,-12]],1,{bend:2});s.box(galv,20,16,.4,0,54,-12.6,{r:.2})}
 {const w=part('lpPuddle',-62,.05,42);R.puddle=keep(w);const m=new T.MeshStandardMaterial({color:'#3f5a66',roughness:.05,metalness:.1,transparent:true,opacity:.62,depthWrite:false});const sh=new T.Shape();for(let i=0;i<=72;i++){const f=i/72*PI*2,r=1+.12*Math.sin(f*3+1)+.07*Math.sin(f*5);const x=Math.cos(f)*27*r,y=Math.sin(f)*17*r;i?sh.lineTo(x,y):sh.moveTo(x,y)}const o=w.add(new T.ShapeGeometry(sh,6).rotateX(-PI/2),m,0,.04,0);o.castShadow=false}
 {const s=part('lpWetSign',-94,0,60);R.wetSign=keep(s);const y=['plastic',{color:'#f0c223',rough:.45}];for(const e of [1,-1])s.box(y,12,25,.7,0,12.3,e*3.4,{r:.3,rot:[-e*.26,0,0]});s.print(P.lpWet(),10.6,16.2,0,12.9,3.72,[-.26,0,0])}
 {const v=part('lpVac',-24,0,48);R.vac=keep(v);v.lathe(['plastic',{color:'#c7411f',rough:.45}],[[0,17],[8.4,17,.8],[9.2,4,1],[0,4]],0,0,0,{seg:36});v.lathe(dark,[[0,25],[5.6,24.6,2],[8.8,19,1],[8.8,17],[0,17]],0,0,0,{seg:36});v.tube(dark,[[-4.6,24,0],[-4.6,28,0],[4.6,28,0],[4.6,24,0]],.6,{bend:1.4});for(const a of [.6,2.2,3.8,5.4]){v.ball(blk,1.7,Math.cos(a)*8.4,1.7,Math.sin(a)*8.4,{seg:14});v.box(dark,2,2.4,2,Math.cos(a)*7.6,3.6,Math.sin(a)*7.6,{r:.4})}
  v.tube(['plastic',{color:'#2a3035'}],[[-7,13,5],[-14,16,9],[-24,10,12],[-32,8,4],[-36,14,-2],[-38,24,-6]],1.15,{soft:true,steps:60,seg:12});v.tube(steel,[[-38,24,-6],[-45,1.6,-4]],.8,{seg:12});v.box(dark,11,1.4,3,-45.4,.9,-3.6,{r:.4});v.box(blk,4.4,2.6,.5,0,21.4,7.6,{r:.3,rot:[-.45,0,0]});R.vacLamp=new T.MeshStandardMaterial({color:'#0c2a16',emissive:'#2bff77',emissiveIntensity:0});const l=v.part('lpVac',0,21.5,7.95);l.group.userData.keep=true;l.cyl(R.vacLamp,.75,.3,0,0,0,{axis:'z'})}
 {const c=part('lpVacCord');R.vacCord=keep(c);const y=['rubber',{color:'#d9a81c'}];c.wire(jacket,[[-15.6,18,50],[-11,8,54],[-6,.6,60],[2,.6,60],[5,.6,58]],.48,{steps:50,seg:10});c.box(jacket,3.4,1.9,2,6.4,1,57.6,{r:.5,rot:[0,.2,0]});c.box(y,4,2.1,2.3,10.2,1.05,56.8,{r:.5,rot:[0,.2,0]});c.wire(y,[[12,.8,56.4],[18,.55,56],[21,.55,48],[17,.55,38]],.48,{steps:40,seg:10});
  const a=c.at(0,0,0);R.loose=keep(a);a.wire(y,[[17,.55,38],[14,6,33],[16,28,31],[20,TOP+1.6,28.8],[24,TOP+.6,24],[30,TOP+.9,20.4]],.48,{steps:60,seg:10});const p=a.at(33.6,TOP+1.3,19.6,[0,1.9,0]);plug(p,3,y);
  const b=c.at(0,0,0);R.inWall=keep(b);b.wire(y,[[17,.55,38],[12,3,28],[6,16,12],[4,32,9],[4,38.4,9.4]],.48,{steps:60,seg:10});b.box(y,2.6,2.6,3,4,40,8.4,{r:.6})}
 {const f=k.part('lpGfci');R.gfci=keep(f);f.box(['plastic',{color:'#f0bd22',rough:.4}],4.6,7.2,3,0,0,0,{r:.6});f.print(P.lpGfci(),4.2,6.5,0,0,1.53);f.box(blk,2.8,2.4,.3,0,-2.2,1.62,{r:.4});for(const s of [-1,1])f.box(brass,.22,.8,1.2,s*.66,1.6,-2,{r:.05});f.cyl(brass,.28,1.2,0,.6,-2,{axis:'z'})}

 /* ---------- the breaker panel ---------- */
 {const p=part('lpPanel',PX,PY,0);const m=gray;p.box(m,24,36,.4,0,0,.3,{r:.1});for(const s of [-1,1]){p.box(m,.4,36,7.1,s*11.8,0,3.7,{r:.1});p.box(m,24,.4,7.1,0,s*17.8,3.7,{r:.1})}
  /* what an open space lets you see */
  p.box(blk,8,33,.3,-3,0,.8,{r:.02});p.box('copper',1.1,30,.5,-3.3,0,1.6,{r:.05});for(let i=-4;i<4;i++)p.box('copper',2.6,.7,.4,-2.6,i*ROW,2.1,{r:.05});p.wire(['plastic',{color:'#b3281d'}],[[-8,8,1.6],[-6.4,-4,2.4],[-6,-12,1.8],[-8,-15,1.4]],.3,{steps:20});}
 {const c=part('lpCover',PX,PY,0);const x0=-6.05,ys=[4.5,1.4,-1.7,-4.8].map(y=>y-1.4);R.rows=ys;
  /* the steel cover, with a window for the breakers */
  c.box(grayD,22.8,8.6,.3,0,13.2,FACE-.5,{r:.08});c.box(grayD,22.8,8.6,.3,0,-13.2,FACE-.5,{r:.08});c.box(grayD,5.4,18,.3,-8.7,0,FACE-.5,{r:.08});c.box(grayD,5.4,18,.3,8.7,0,FACE-.5,{r:.08});c.box(grayD,1,18,.3,0,0,FACE-.5,{r:.08});c.box(grayD,12,1.4,.3,0,ys[3]-ROW/2-.75,FACE-.5,{r:.05});c.box(grayD,12,9-ys[0]-ROW/2,.3,0,(9+ys[0]+ROW/2)/2,FACE-.5,{r:.05});for(const x of [-10.2,10.2])for(const y of [-15.6,15.6])c.bolts(steel,[[x,y,FACE-.3,'z']],.55,{screw:true});
  const cards=[['LIGHTS',-1,0],['BENCH',-1,1],['MISC',-1,2],['SINK WALL',1,0],['FRIDGE',1,1],['COMPRESSOR',1,2.5]];for(const [t,s,r] of cards)c.print(card(t)(),4.9,2.17,s*8.65,ys[0]-r*ROW,FACE-.3)}
 {const y0=k.at(PX,PY,0),br=(n,key,s,r,h=1)=>{const b=y0.part(n,s*3.1,R.rows[0]-r*ROW,FACE);b.box(blk,5,ROW*h-.28,1.5,0,0,-.55,{r:.18});b.print(sheet(120,100,'#14181b',[[String({lights:1,sink:2,bench:3,fridge:4,misc:5,comp:6}[key]),54,80,'#fff',900]]),1.2,1,s*1.6,0,.22);const l=b.at(-s*.5,0,.2);l.group.userData.keep=true;for(let i=0;i<h;i++)l.box(['plastic',{color:'#e9e6da'}],1.9,.95,1.1,0,(h===2?(i?1:-1)*ROW/2:0),.35,{r:.18});if(h===2)l.box(['plastic',{color:'#e9e6da'}],.7,ROW,.5,0,0,.9,{r:.1});(R.bk||(R.bk={}))[key]=[l.group,s]};
  br('lpBkLights','lights',-1,0);br('lpBkBench','bench',-1,1);br('lpBkMisc','misc',-1,2);br('lpBkSink','sink',1,0);br('lpBkFridge','fridge',1,1);br('lpBkComp','comp',1,2.5,2);
  const o=y0.part('lpOpenSlot',-3.1,R.rows[3],FACE);R.slot=keep(o);for(const s of [-1,1]){o.box(blk,.14,ROW-.2,2.4,s*2.5,0,-1.6,{r:.02});o.box(blk,5,.14,2.4,0,s*(ROW/2-.12),-1.6,{r:.02})}o.box('copper',2.8,1.1,.4,.4,0,-2.2,{r:.06});o.box(['copper',{color:'#e59a63'}],1,ROW-.4,.4,-.6,0,-2.7,{r:.04});
  const f=y0.part('lpBlank',-3.1,R.rows[3],FACE);R.blank=keep(f);f.box(['plastic',{color:'#3a4146'}],5,ROW-.2,.5,0,0,-.2,{r:.16});f.box(['plastic',{color:'#31373b'}],3.6,ROW-1.2,.2,0,0,.1,{r:.1});
  const mn=y0.part('lpMain',0,10,FACE);mn.box(blk,8.4,4.6,1.6,0,0,-.4,{r:.25});mn.box(['plastic',{color:'#e9e6da'}],1.5,2.6,1.2,1.6,0,.8,{r:.2,rot:[-.3,0,0]});mn.print(sheet(300,180,'#f9f7ef',[['MAIN',62,70,,900],['100 A',132,58,,800]]),3.4,2,-2,0,.44)}
 {const d=part('lpPanelDoor',PX-12,PY,FACE+1.7);R.door=keep(d);d.box(gray,24,36,.5,12,0,.25,{r:.15});d.box(grayD,21,33,.2,12,0,.02,{r:.08});d.box(blk,1.6,4,.8,22,0,.7,{r:.2});d.print(P.lpDoor(),13,11.5,12,8,.54);d.print(sheet(400,560,'#f7f5ee',[['PANEL A',50,44,,900],['1  Lights',130,36,,700],['2  Sink wall',190,36,,700],['3  Bench',250,36,,700],['4  Fridge',310,36,,700],['5  Misc ?',370,36,'#b3281d',800],['6  Compressor',430,36,,700]]),10,14,12,3,-.12,[0,PI,0])}
 {const c=part('lpConduit');c.cyl(galv,1,74,PX,PY+18+37,3,{seg:16});c.cyl(galv,1.7,.8,PX,PY+18.4,3,{seg:16});c.tube(galv,[[PX+12,PY+10,3],[PX+20,PY+10,3],[PX+20,PY+20,3],[DX,PY+20,3],[DX,DY+9,3]],.75,{bend:2.6,seg:12});c.tube(['rubber',{color:'#4c565c'}],[[DX,DY-9,3],[DX,DY-24,3],[DX+8,20,8],[CX-34,14,22],[CX-24,24,CZ+2],[CX-17,32,CZ+4]],1.1,{soft:true,steps:70,seg:14});for(const y of [96,118])c.box(galv,4.4,1,.6,PX,y,2.1,{r:.1})}
 {const z=part('lpZone',PX,.06,FACE);R.zone=keep(z);R.zoneMat=new T.MeshBasicMaterial({color:'#2fb56b',transparent:true,opacity:.55,depthWrite:false});const o=z.add(new T.PlaneGeometry(30,36).rotateX(-PI/2),R.zoneMat,0,.05,18);o.castShadow=false;for(const [w,d,x,zz] of [[30,.9,0,36],[.9,36,-15,18],[.9,36,15,18]]){const e=z.add(new T.PlaneGeometry(w,d).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#f2c230'}),x,.1,zz);e.castShadow=false}}
 {const p=part('lpPallet',PX,0,0);R.pallet=keep(p);const w=['wood',{color:'#a9834f'}];for(const x of [-16.5,0,16.5])p.box(w,3,3.6,34,x,2.4,17,{r:.1});for(let i=0;i<6;i++)p.box(w,37,.7,4.6,0,4.6,2.4+i*5.84,{r:.08});const b=['paper',{color:'#b98f5c'}],tape=['plastic',{color:'#d9c08e'}];for(const [x,z] of [[-9,9],[9,9],[-9,25.5],[9,25.5]]){p.box(b,17.4,13,15.8,x,11.5,z,{r:.2});p.box(tape,2.4,13.1,15.9,x,11.5,z,{r:.05})}p.box(b,16,11,15,-8,23.6,24,{r:.2});p.box(tape,2.4,11.1,15.1,-8,23.6,24,{r:.05})}
 {const b=part('lpBarrel',0,0,15);R.barrel=keep(b);b.lathe(['plastic',{color:'#4b5a4c',rough:.6}],[[0,28],[8.6,28,.6],[9.2,27,.3],[7.6,1.6,.8],[0,1.6]],0,0,0,{seg:36});b.lathe(dark,[[0,31],[5,30.4,2],[9.4,28.2,.4],[9.4,27],[0,27]],0,0,0,{seg:36});for(const a of [0,2.1,4.2])b.ball(blk,.95,Math.cos(a)*5.6,.95,Math.sin(a)*5.6,{seg:10})}

 /* ---------- the disconnect and the locks ---------- */
 {const d=part('lpDisco',DX,DY,0);d.box(gray,12,18,6,0,0,3.4,{r:.4});d.box(grayD,11,16.6,.4,0,0,6.5,{r:.2});d.print(P.lpDisco(),8.6,5.6,-.6,2.4,6.75);d.box(blk,1.6,2,.6,-4.6,-6.4,6.8,{r:.2});d.box(steel,1,19,.4,6.3,0,.6,{r:.05});d.print(P.lpOnOff(),2.4,7.2,8.4,0,.3);d.cyl(steel,1.5,1.2,6.4,0,3.4,{axis:'x'})}
 {const h=part('lpHandle',DX+7.6,DY,3.4);R.handle=keep(h);h.box(red,1.1,1.5,10,0,0,4.4,{r:.3});h.box(red,1.6,2.2,4.2,0,0,10,{r:.7});h.cyl(red,1.5,1.2,0,0,0,{axis:'x'})}
 /** A lock that hangs from zero. */
 const lock=(q,c,name,s=1)=>{const a=q.at(0,0,0);a.group.scale.setScalar(s);a.tube('chrome',[[-1,-2.2,0],[-1,.9,0],[1,.9,0],[1,-2.2,0]],.3,{bend:.95,seg:12});a.box(['gloss',{color:c}],3.5,3,1.5,0,-3.6,0,{r:.35});a.print(lockName(name,c)(),3.1,2.5,0,-3.6,.78);return a};
 {const b=part('lpLockBoard',194,66,0);b.box(['paint',{color:'#f0c223'}],13,15,.6,0,0,.4,{r:.3});b.print(sheet(520,120,'#f0c223',[['LOCKOUT',62,84,,900]]),11,2.5,0,5.6,.75);for(const x of [-3.6,3.6])b.cyl(steel,.3,1.6,x,2.4,1.3,{axis:'z'})}
 {const l=part('lpLock');R.lock=keep(l);lock(l,'#c3271c','ROSA');const t=l.at(3.4,-5.6,.5,[0,0,.1]);t.box(['paper',{color:'#f7f5ee'}],4.4,6.7,.08,0,0,0,{r:.02,s:1});t.print(P.lpLockTag(),4.4,6.7,0,0,.07);l.wire(white,[[1,-.8,.2],[2.2,-1.4,.6],[3.4,-2.6,.6]],.1)}
 {const h=part('lpHasp');R.hasp=keep(h);h.tube(['gloss',{color:'#a8221a'}],[[-1.2,-5,0],[-1.2,1,0],[1.2,1,0],[1.2,-5,0]],.34,{bend:1.1,seg:12});h.box(['steel',{color:'#b9c0c5'}],13.4,2.6,.4,0,-6.2,0,{r:.15});for(const x of [-4.8,0,4.8])h.cyl(blk,.62,.44,x,-6.4,0,{axis:'z'});R.trio=[['lpLockRosa','#c3271c','ROSA',-4.8],['lpLockDev','#1f5fae','DEV',0],['lpLockYou','#1f8a4c','YOU',4.8]].map(([n,c,t,x])=>{const q=h.part(n,x,-6.6,.1);q.group.userData.keep=true;lock(q,c,t,1.18);return q.group})}

 /* ---------- the compressor ---------- */
 {const c=part('lpCompressor',CX,0,CZ),b=['paint',{color:'#2a6f9e',rough:.4}];c.lathe(b,[[0,24],[6,22.6,3],[10,18.6,3],[10,-18.6,3],[6,-22.6,3],[0,-24]],0,17,0,{seg:44,rot:[0,0,PI/2]});for(const x of [-15,15])for(const z of [-7,7]){c.box(b,2.6,9,2.2,x,5,z,{r:.3});c.box(['rubber'],4,1,4,x,.5,z,{r:.2})}c.box(['paint',{color:'#22587d'}],40,1,15,0,27.4,0,{r:.2});for(const x of [-14,14])c.box(b,2,3,12,x,26,0,{r:.2});
  c.cyl(['paint',{color:'#424c53'}],5.6,14,-9,34,1,{axis:'x',bevel:1});for(let i=0;i<9;i++)c.ring(['paint',{color:'#424c53'}],5.6,.26,-14.4+i*1.35,34,1,{axis:'x',thin:6,seg:30});c.box(['paint',{color:'#424c53'}],10,1,9,-9,28.4,1,{r:.2});
  c.box('castIron',8,8,8,11,32,1,{r:.8});for(let i=0;i<6;i++)c.box('aluminum',9.4,.5,9.4,11,36.6+i*1.1,1,{r:.1});c.box('castIron',8.4,1.6,8.4,11,43.4,1,{r:.3});c.cyl(blk,3,3,17.6,40,1,{axis:'x'});c.tube('copper',[[11,44.4,1],[11,47,1],[3,47,1],[3,27,1]],.45,{bend:1.6});
  c.box(['paint',{color:'#d9b02a'}],30,15,2.4,1,36,-7.4,{r:2.2});c.box(blk,24,10,.2,1,36,-6.1,{r:1})}
 {const g1=part('lpGauge',CX+3,31,CZ+9);g1.cyl(brass,.6,5,0,-3.4,-.4);g1.cyl('chrome',3.4,1.4,0,1.2,0,{axis:'z',bevel:.3});const pr=P.lpGauge();const o=g1.add(new T.CircleGeometry(3.05,40),pr,0,1.2,.74);o.castShadow=false;const n=g1.at(0,1.2,.84);n.group.userData.keep=true;R.needle=n.group;n.box(red,.28,2.7,.1,0,.95,0,{r:.02});n.cyl(blk,.4,.2,0,0,0,{axis:'z'})}
 {const s=part('lpStart',CX-23,34,CZ+11);s.box(galv,1.6,22,1.6,0,-8,-3,{r:.2});s.box(['plastic',{color:'#d8d4c4'}],7,10,3.4,0,0,0,{r:.5});s.print(P.lpStart(),6,8.6,0,0,1.73);R.go=s.at(0,1.7,2);R.go.group.userData.keep=true;R.go.cyl(['gloss',{color:'#1f9a53'}],1.35,1,0,0,.2,{axis:'z'});s.cyl(['gloss',{color:'#c3271c'}],1.35,1.2,0,-2.7,2.2,{axis:'z'});s.lathe(['gloss',{color:'#7a1712'}],[[0,.3],[1.4,.2],[1.4,0],[0,0]],0,-2.7,1.8,{axis:'z'});R.runLamp=new T.MeshStandardMaterial({color:'#0c2a16',emissive:'#2bff77',emissiveIntensity:0});const l=s.at(0,5.8,0);l.group.userData.keep=true;l.cyl(R.runLamp,.9,1.4,0,0,0)}
 {const m=part('lpMotorBox',CX-9,34,CZ+7.6);m.box(gray,6.4,5.2,3,0,0,0,{r:.4});for(const x of [-2.4,2.4])for(const y of [-1.8,1.8])m.bolts(steel,[[x,y,1.55,'z']],.3,{screw:true})}
 {const d=part('lpDrain',CX+6,0,CZ);d.tube(brass,[[0,7.4,0],[0,5,0],[0,5,13]],.8,{bend:1.6,seg:14});d.box(brass,2.4,2.4,3,0,5,13.6,{r:.3});d.cyl(brass,.9,3,0,5,16.4,{axis:'z'});const h=d.at(0,6.4,13.6);h.group.userData.keep=true;R.drain=h.group;h.box(['paint',{color:'#f0c223'}],1.6,.7,7,0,.2,2.6,{r:.25});h.cyl(['paint',{color:'#f0c223'}],1,.8,0,.1,0)}
 {const a=part('lpAir',CX+6,5,CZ+18);R.air=keep(a);const m=new T.MeshBasicMaterial({color:'#eef6fa',transparent:true,opacity:.34,depthWrite:false});for(const [r,h,z] of [[3.4,16,8],[2.2,11,5.5]]){const o=a.add(new T.ConeGeometry(r,h,24,1,true).rotateX(-PI/2),m,0,0,z);o.castShadow=false}}
 {const p=part('lpPhone',214,66,0);p.box(['plastic',{color:'#c3271c',rough:.4}],7,11,2.4,0,0,1.4,{r:.6});p.box(['plastic',{color:'#a51f16',rough:.4}],2.6,10,2.6,-2,0,3.2,{r:1});p.box(blk,2.6,4.6,.2,1.8,-1.6,2.65,{r:.1});p.wire(blk,[[-2,-5,3],[-2.6,-9,2.4],[0,-11,2],[1.6,-5.6,1.6]],.24,{steps:24});p.print(P.lpPhone(),8.4,6,0,10,.35)}
 {const a=part('lpAid',234,68,0);a.box(['paint',{color:'#eceae0'}],13,13,4.4,0,0,2.4,{r:.5});a.print(P.lpAid(),9,9,0,0,4.64)}
 {const b=part('lpBroom',101,0,3.4);b.cyl(['wood',{color:'#c39a62'}],.6,54,0,33,-1.6,{rot:[-.05,0,0],seg:12});b.box(['wood',{color:'#a77a45'}],11,1.8,2.4,0,6.2,0,{r:.4});b.box(['cloth',{color:'#c8a24a'}],10.6,5.4,1.8,0,2.8,0,{r:.3})}
 {const m=part('lpMeter');R.meter=keep(m);m.box(['plastic',{color:'#e6b01e',rough:.45}],3.8,7,1.7,0,0,0,{r:.5});m.print(sheet(300,190,'#cdd8c4',[['0.0 V',100,100,'#1c2420',800]]),2.9,1.8,0,1.9,.9);m.cyl(blk,1.1,.5,0,-1,.9,{axis:'z'});m.wire(red,[[-.8,-3.4,.2],[-1.6,-6,.6],[-3.4,-6.4,1],[-4,-3,1.4]],.17,{steps:20});m.wire(blk,[[.8,-3.4,.2],[1,-7,.8],[-2,-8.6,1.2],[-4.8,-4,1.4]],.17,{steps:20});m.cyl(red,.3,3,-4,-1.6,1.4);m.cyl(blk,.3,3,-4.8,-2.6,1.4)}
 },{});
 const S=g.userData;S.refs=R;S.now=now;S.root=g.children[0];g.attach(R.gfci);   // it is carried by hand, so it is measured in feet
 for(const [n,t] of [['tag',R.tag]])t.visible=false;

 /* ---------- people ---------- */
 const man=(name,o,wear)=>{const m=new T.Group(),p=G.person({sit:false,pose:'stand',fine:.6,...o});m.name=name;m.userData.part=name;m.userData.keep=true;m.add(p);if(wear)m.add(Rig.gear(wear));g.add(m);return m};
 const glasses=k=>{for(const s of [-1,1]){k.box(['glass',{color:'#bfe0ea'}],2.1,1.35,.14,s*1.32,63.05,5.1,{r:.05});k.box(['plastic',{color:'#1b2024'}],2.3,.28,.24,s*1.32,63.75,5.1,{r:.08});k.box(['plastic',{color:'#1b2024'}],.2,.3,5,s*3.05,63.6,2.6,{r:.05})}};
 const men={manager:man('lpManager',{color:'#8fa9bd',pants:'#2f3740',cut:'part',hair:'#4a3524',pose:'hips'},k=>{k.box(['cloth',{color:'#7a1f2b'}],1.7,11,.4,0,50.4,4.7,{r:.1,rot:[-.05,0,0]});k.box(['paper',{color:'#f7f5ee'}],3,2,.2,3.4,52.6,4.3,{r:.03,rot:[-.1,.2,0]})}),
  old:man('lpOldHand',{color:'#6b7f59',pants:'#4a4a45',skin:'#b98a63',cut:'short',hair:'#b9b9b4'},glasses),
  el:man('lpElectrician',{color:'#d2571c',pants:'#26313c',skin:'#a8744f',cut:'tail',hair:'#1d1916'},k=>{glasses(k);const h=['gloss',{color:'#f4f4ee'}];k.lathe(h,[[0,69.6],[2.6,69.2,1],[4.9,66.2,1.4],[5.2,64.2],[0,64.2]],0,0,-.3,{seg:36});k.cyl(h,5.8,.4,0,64.2,.5,{seg:36,bevel:.15});k.box(['cloth',{color:'#5a4028'}],3.6,5,2,-6.4,34.6,1.6,{r:.6});k.tube(['cloth',{color:'#3a2c1e'}],Array.from({length:21},(_,i)=>{const f=i/20*PI*2;return[Math.sin(f)*6.5,38,Math.cos(f)*5]}),.7,{soft:true,steps:40,seg:8})})};
 S.men=men;
 const stand=(m,x,z,ry=0)=>{m.position.set(x/12,0,z/12);m.rotation.y=ry;m.visible=true};
 let painted='';
 /** Where the plug-in GFCI goes: in the wall, where the two cords meet, or at the vacuum. In feet. */
 S.spots={wall:[4/12,42.4/12,3.2/12],join:[8/12,4.6/12,58/12],vac:[-17/12,20/12,55/12]};S.gfciHome=[27/12,(TOP+3.7)/12,17/12];
 S.set=(v={})=>{Object.assign(now,v,v.bk?{bk:{...now.bk,...v.bk}}:{});
  const key=[Math.round(now.ma),now.big].join();if(key!==painted){painted=key;R.board.userData.redraw()}
  const b=now.bench;R.charger.visible=b==='clear';R.chLamp.emissiveIntensity=now.bk.bench?2.2:0;R.drill.visible=b==='cord'||b==='new';R.bin.visible=b==='cord';R.cut.visible=b==='cord';R.sound.visible=b==='new';R.tag.visible=b==='cord'&&!!now.tag;R.plugs.visible=b==='plugs';R.path.visible=!!now.path;
  {const t=now.toss,e=b==='cord'?t:0,s=1-.5*e;R.drill.scale.setScalar(s);const u=Math.sin(e*PI)*16;R.drill.position.set(mix(50,84,e)-50*s,TOP+u+e*3,mix(18,15,e)-18*s)}
  R.doorCord.visible=!!now.cord;R.newOutlet.visible=!now.cord;
  R.vac.visible=R.vacCord.visible=!!now.vac;R.loose.visible=!now.plugged;R.inWall.visible=!!now.plugged;R.vacLamp.emissiveIntensity=now.power?2.4:0;R.puddle.visible=R.wetSign.visible=!!now.vac;
  R.gfci.visible=!!now.gfci;if(now.gfci)R.gfci.position.set(...now.gfci);
  R.pallet.visible=now.depth!==null;if(now.depth!==null)R.pallet.position.z=FACE+now.depth*12;
  R.barrel.visible=now.barrel!==null;if(now.barrel!==null)R.barrel.position.set(mix(108,94,now.barrel),0,mix(16,46,now.barrel));
  R.zone.visible=!!now.zone;R.zoneMat.color.set((now.depth===null||now.depth>=2.99)&&(now.barrel===null||now.barrel>.98)?'#2fb56b':'#d8372a');
  R.door.rotation.y=-now.door*2.05;R.slot.visible=!!now.slot;R.blank.visible=!now.slot;for(const q in R.bk){const [l,s]=R.bk[q];l.position.x=-s*.5+(now.bk[q]?-s*.55:s*.55)}
  R.handle.rotation.x=mix(-.95,.95,now.handle);
  const at=[DX+7.6,DY-4.4,3.4+3.1];R.lock.visible=now.lock!==null;if(now.lock!==null){const t=now.lock,u=Math.sin(t*PI)*5;R.lock.position.set(mix(190.4,at[0],t),mix(68.4,at[1],t)+u*.3,mix(1.6,at[2],t)+u)}
  R.hasp.visible=!!now.trio;if(now.trio){R.hasp.position.set(at[0],at[1],at[2]);R.trio.forEach((l,i)=>{const t=now.trio[i];l.visible=t>.02;l.position.set([-4.8,0,4.8][i]+(1-t)*9,-6.6-(1-t)*3,.1+Math.sin((1-t)*PI/2)*7)})}
  R.needle.rotation.z=(135-clamp(now.psi,0,150)*1.8)*PI/180;R.drain.rotation.y=now.drain*PI/2;R.air.visible=now.drain>.05&&now.psi>1;R.air.scale.setScalar(.5+.5*clamp(now.psi/120,0,1));R.runLamp.emissiveIntensity=now.run?2.4:0;
  for(const m of Object.values(men))m.visible=false;R.meter.visible=now.people==='job';
  if(now.people==='three'){stand(men.manager,96,52,.1);stand(men.el,134,58,0);stand(men.old,172,52,-.1)}
  if(now.people==='job'){stand(men.el,150,36,.3);stand(men.old,266,46,-.35);R.meter.position.set(161.6,37,42.6)}
  return S};
 S.set();return g};

/* ---------- the room ---------- */
Rig.places.liveRoom=(rig,o)=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.shop,sky:'#8fa0a8',haze:'#a9b1b2',env:.72,exposure:1.02,key:['#fff4e4',2.5,-.42,1.35,.85],rim:['#d6e6f0',.7,.8,.6,-.6],hemi:['#e6edf0','#6b6860',.7],shade:.7,floor:null,mirror:0,under:'#6d7173'}};root.scale.setScalar(1/12);const F=n=>n/12;
 L.uHub.value.set(F(40),F(230),F(30));L.uPool.value.set(20,70,.7);L.uDeep.value.set(40,160);L.uHaze.value.set('#9aa3a5');
 const lamp=(i,x,y,z,c,k,f)=>{L.uLp.value[i].set(F(x),F(y),F(z),f);const q=new T.Color(c).multiplyScalar(k);L.uLc.value[i].set(q.r,q.g,q.b)};lamp(0,-110,126,60,'#fff0dc',.55,.03);lamp(1,60,126,60,'#fff0dc',.55,.03);lamp(2,215,126,60,'#fff0dc',.55,.03);lamp(3,-172,92,-60,'#ffe2b8',.9,.08);
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0});return q},mat=()=>pileMat(L);
 const X0=-250,X1=310,H=150,D0=-190,D1=-154,DH=82,low='#647b84',high='#b4b1a2',pt={is:'paint',bev:0,rough:.7},con={is:'concrete',bev:.25};
 /* floor: slabs with saw cuts, inside and in the storeroom */
 {const S=pile(5);for(let x=X0;x<X1;x+=112)for(let z=0;z<900;z+=112)S.box(x+.25,x+111.75,-6,0,z+.25,z+111.75,'#808586',{...con,vary:.05,mottle:.22});S.box(X0,X1,-7,-.4,-140,900,'#4d5254',{...con,bev:0});for(let x=-250;x<-120;x+=112)S.box(x+.25,x+111.75,-6,0,-140,-.2,'#7b7f7f',{...con,mottle:.22});S.box(-3000,3000,-9,-6.5,-1500,3000,'#6b7072',{...con,bev:0});
  /* the walkway, painted */
  for(const z of [128,186])S.box(X0,X1,-.1,.03,z,z+3.4,'#c9a430',{is:'paint',bev:0});piece('floor',null,S.mesh(mat))}
 /* the back wall, with the doorway cut out of it */
 {const S=pile(7),w=(a,b,y0,y1,c)=>S.box(a,b,y0,y1,-6,-.02,c,pt);const run=(a,b,y0,y1)=>{for(let x=a;x<b;x+=80){const e=Math.min(b,x+80);if(y0<52)w(x,e,y0,52,low);w(x,e,Math.max(52,y0),y1,high)}};run(X0,D0,0,H);run(D1,X1,0,H);w(D0,D1,DH,H,high);
  for(const [a,b] of [[X0,D0-3],[D1+3,X1]]){S.box(a,b,51.2,53,-.1,.22,'#39505a',{is:'paint',bev:.05});S.box(a,b,0,4.4,-.1,.42,'#3b454a',{is:'plastic',bev:.1})}
  for(const x of [D0,D1])S.box(x-(x===D0?3:0),x+(x===D1?3:0),0,DH+3,-6.6,.7,'#3f5660',{is:'coat',bev:.2});S.box(D0-3,D1+3,DH,DH+3,-6.6,.7,'#3f5660',{is:'coat',bev:.2});
  for(let y=8;y<H;y+=8)for(const [a,b] of [[X0,D0-3],[D1+3,X1]])S.box(a,b,y-.09,y+.09,-.05,.02,y<52?'#586f78':'#a5a293',{is:'paint',bev:0});
  piece('back',[X0,X1,0,H,-16,-9],S.mesh(mat))}
 for(const [n,x,s] of [['left',X0,-1],['right',X1,1]]){const S=pile(9);for(let z=-6;z<600;z+=80){S.box(x,x+s*6,0,52,z,z+80,low,pt);S.box(x,x+s*6,52,H,z,z+80,high,pt)}S.box(x-s*.2,x+s*.1,51.2,53,0,594,'#39505a',{is:'paint',bev:0});S.box(x-s*.4,x+s*.1,0,4.4,0,594,'#3b454a',{is:'plastic',bev:0});
  if(n==='right'){for(const z of [110,250]){S.box(x-1.2,x,62,122,z,z+92,'#3f5660',{is:'coat',bev:.2});S.box(x-1.5,x-1,65,119,z+3,z+89,'#c4dbe6',{is:'glow',glow:.75});for(const q of [32,60])S.box(x-1.9,x-1,64,120,z+q,z+q+1.4,'#3f5660',{is:'coat',bev:.1})}}
  else{S.box(x,x+18,10,11.4,70,150,'#59666c',{is:'metal',bev:.1});for(const y of [30,50,70])S.box(x,x+18,y,y+1.4,70,150,'#59666c',{is:'metal',bev:.1});for(const z of [70,148])S.box(x+15,x+17,0,84,z,z+2,'#59666c',{is:'metal',bev:.1});const r=S.r;for(const y of [11.4,31.4,51.4,71.4])for(let z=74;z<140;z+=15)S.box(x+3,x+15,y,y+7+r()*7,z,z+12.6,['#7d5a3c','#3f6076','#8a8f84','#a5622f'][r()*4|0],{is:'plastic',bev:.4})}
  piece(n,n==='left'?[x-6,x,0,H,-6,600]:[x,x+6,0,H,-6,600],S.mesh(mat))}
 /* beams, tube lights and a run of pipe overhead */
 {const S=pile(11);for(let x=X0+40;x<X1;x+=120)S.box(x,x+6,H-2,H+10,0,420,'#6d7579',{is:'coat',bev:.2});S.box(X0,X1,H+10,H+12,-6,420,'#8b9090',{is:'coat',bev:0});for(const x of [-110,60,215]){S.box(x-32,x+32,H-14,H-11,54,64,'#dfe2de',{is:'coat',bev:.3});S.box(x-30,x+30,H-14.6,H-13.8,56,62,'#fff6e6',{is:'glow',glow:2.2});for(const q of [-24,24])S.rod(x+q,H-6,59,.2,12,'y','#7d868a',{is:'metal',seg:6})}S.rod(20,H-18,8,1.8,X1-X0-20,'x','#7f8c90',{is:'metal',seg:14});piece('roof',[X0,X1,H-20,H+12,0,420],S.mesh(mat))}
 /* the storeroom */
 {const S=pile(13);S.box(-250,-120,0,110,-126,-120,'#a39c8a',pt);S.box(-256,-250,0,110,-126,-6,'#968f7e',pt);S.box(-120,-114,0,110,-126,-6,'#968f7e',pt);S.box(-250,-120,108,110,-126,-6,'#8b9090',pt);for(const y of [12,34,56,78]){S.box(-246,-176,y,y+1.4,-119,-103,'#59666c',{is:'metal',bev:.1});const r=S.r;if(y<78)for(let x=-243;x<-184;x+=14)S.box(x,x+11.6,y+1.4,y+8+r()*8,-117,-105,['#a9834f','#7d8d92','#8a5a3a','#4d6a78'][r()*4|0],{is:'paper',bev:.3})}for(const x of [-246,-178])S.box(x,x+2,0,80,-105,-103,'#59666c',{is:'metal',bev:.1});piece('store',null,S.mesh(mat))}
 return Pl};
})();
