/* Design the System: the Nevada gold mine and mill. Words, service calls and the 3D drawing.
   The model is in mine.model.js. The road is toward -z. The ground has a rectangular hole over the pit (see `hole` below), and the pit is an open cutaway:
   its far wall (z=36) is the cut face of the rock. The shaft, the levels, the trucks and the vent raise stand against that face. Depth is squeezed 25 to 1: the
   drawing is depth/25 ft deep, with one level for every 500 ft of real depth, and the labels give the real depth. The headframe stands on a deck over the shaft; the mill is behind the pit. */
(function(){
'use strict';
const M=SystemModel,X=SystemContent,K=M.MINE,{n0,n2,F}=X,L=SystemBuildings.lib;
const {T,PI,C,mat,geo,kit,bake,empty,many,shell,E,clamp,SUP,glow,SIG,GRILLE,PALE,HEATED,trees,FOLK,label}=L;
const learn=(slug,name)=>({href:`course/${slug}.html`,name});
const SOOT='#8a7a6a',DUSTC='#d6c3a3',COLDAIR='#7fd0ff',EXH='#a99a88';

/* ---------- words ---------- */
const mine={
 name:'Gold mine and mill',short:'Gold mine',size:'Nevada, 2,000 to 4,000 ft deep, 2,000 hp of diesel, a mill on top',first:'fleet',
 big:o=>n0(o.cfm)+' cfm',
 win:'This mine moves enough air to clear the exhaust, chills the air before it goes down, filters its diesel and its mill dust and runs its fans only when people work. Nevada\u2019s miners can breathe and work.',
 brief:'This one is local. Nevada made about 70% of the gold mined in the United States in 2024, and about 64% in 2025 (USGS). The Nevada Gold Mines joint venture alone dug 2.6 million troy ounces in 2024 (Nevada Bureau of Mines). Much of it comes from deep underground mines on the Carlin trend, where the rock is hot. Rock at Barrick Goldstrike averages about 140°F, and some drill holes are over 200°F; the Carlin trend is hotter than most of Nevada because hot water rises through it. Diesel trucks add heat and soot. The mill on top makes silica dust. Air is the only thing that carries all of it out. Nevada keeps its own mine inspectors, the Mine Safety and Training Section, founded in 1909. How deep do they go? Real Nevada underground mines reach thousands of feet. Pull the depth slider to 4,000 ft and watch the levels add up and the rock get hotter. The picture squeezes the depth 25 to 1, so it is not to scale.',
 controls:d=>[
  {id:'depth',label:'Depth of the deepest level',min:1000,max:4000,step:500,show:v=>n0(v)+' ft'},
  {id:'hp',label:'Diesel fleet at work',min:1000,max:4000,step:500,show:v=>n0(v)+' hp'},
  {id:'fan',label:'Main fan',min:100000,max:600000,step:50000,show:v=>n0(v)+' cfm'},
  {id:'cfmhp',label:'Air sent to the faces',min:50,max:200,step:25,show:v=>v+' cfm per hp'},
  {id:'diesel',label:'Trucks and loaders',pick:K.TIER},
  {id:'cool',label:'Air cooling at the surface',min:0,max:8000,step:250,show:v=>n0(v)+' tons'},
  {id:'spot',label:'Spot coolers underground, for the tons the surface plant cannot use',flag:1},
  {id:'vod',label:'Ventilation on demand',flag:1},
  {id:'dust',label:'Dust control at the mill',pick:K.DUST}],
 layers:{
  all:()=>'The roof is off the hoist house and the mill. Pick a layer to see one system at a time, or press a dot to learn what a part does. The depth is squeezed 25 to 1 to fit, and there is one level for every 500 ft.',
  heat:(o,d)=>`The rock at ${n0(d.depth)} ft is ${F(o.rockT)}. It gives the air ${n0(o.rock/1e6)} million Btu/h. The diesel fleet adds ${n0(o.diesel/1e6)} million. The air also warms ${n0(o.comp)}°F in wet-bulb just by falling down the shaft. At the face it is ${F(o.wb)} wet-bulb.`,
  equip:()=>'A headframe and hoist on the shaft, a main fan on the vent raise, trucks, loaders and a drill on the levels, a bulk air cooler and chillers, and a mill with a crusher and a dust collector.',
  air:(o,d)=>`The main fan pulls ${n0(d.fan)} cfm. About 30% leaks away, so ${n0(o.face)} cfm reaches the faces, ${n0(o.per)} cfm for every hp. Blue is cooled fresh air going down the shaft. Brown and grey is used air and exhaust, going up the raise. ${d.diesel==='bev'?'Battery trucks make no exhaust.':'Soot at the faces: '+n0(o.dpm)+' µg/m³.'} Tan dots are mill dust.`,
  water:()=>'A pump at the bottom sump lifts the water that seeps into the rock all the way to the surface. A tank feeds the dust sprays and the cooling tower. Chilled water goes down the shaft to a spot cooler at the deepest level.',
  refrig:(o)=>`Ammonia chillers make cold for the bulk air cooler. At the surface they chill the air that is about to go down, to as low as 40°F wet-bulb. This design uses ${n0(o.tons)} tons now. Nevada Gold Mines runs surface plants of 10 MW at Carlin.`,
  controls:(o,d)=>`${d.vod?'Tags on the trucks tell a controller which levels have people. It slows the main fan when a level is empty.':'The fan runs at one speed all day, empty levels or not.'} Sensors at the faces watch gas, soot and heat.`,
  power:()=>'A substation feeds the main fan, the hoist, the chillers, the mill and the dust collector. Cables run down the shaft and along every level. Nevada Gold Mines buys solar power from Eureka County.'},
 now:(o,d)=>[['Air at the faces',n0(o.face)+' cfm'],['Per hp of diesel',n0(o.per)+' cfm'],['Diesel soot',d.diesel==='bev'?'None':n0(o.dpm)+' µg/m³ TC'],['Rock at the bottom',F(o.rockT)],['Face wet-bulb',(o.over?'Over ':'')+F(o.wb)+(o.wb>90.5?' (far past the stop limit)':'')],['Cooling used',n0(o.tons)+' tons'],['Main fan',n0(o.kwFan)+' kW'],['Diesel a year',d.diesel==='bev'?'None':n0(K.gallons(d))+' gal'],['Silica at crusher',n0(o.silica)+' µg/m³']],
 parts:{
  fan:{name:(o,d)=>d.vod?'Main fan with a variable drive':'Main fan',what:(o,d)=>`A fan on top of the vent raise pulls used air up from every level. It moves ${n0(d.fan)} cfm against ${n2(o.press)} in. of water, because the shaft and the drifts push back. That takes ${n0(o.kwFan)} kW. Doubling the airflow takes eight times the power. That is why this fan is small next to the big Nevada mines: the Meikle mine at Carlin has two fans of 1,300 kW each, and Nevada main fans run 1,100 to 3,500 kW. They serve far more headings than the six here. About 2.2 times this mine\u2019s air would take about 11 times the power, which lands in that range.${d.vod?' A drive slows the fan when levels are empty. Three mines saved 21 to 30% that way.':''}`,read:(o,d)=>['Main fan',n0(o.kwFan)+' kW'],link:learn('motors','Motors and drives')},
  fleet:{name:(o,d)=>d.diesel==='bev'?'Battery trucks and loaders':'Diesel trucks and loaders',what:(o,d)=>d.diesel==='bev'?`${n0(d.hp)} hp of electric machines. They make no exhaust and less than half of the heat. They still need air for the people, for blasting smoke and to carry rock heat away.`:`${n0(d.hp)} hp of diesel engines at work. The NIOSH guide's rule of thumb is 100 cfm of fresh air for every hp. This mine puts ${n0(o.per)} cfm on each. MSHA\u2019s guideline is 75 to 200. The fleet also puts ${n0(o.diesel/1e6)} million Btu/h into the air, as much heat as ${n0(o.diesel/12000)} tons of cooling can remove.`,read:(o,d)=>['Air for each hp',n0(o.per)+' cfm'],link:learn('airflow','Airflow and static pressure')},
  engine:{name:(o,d)=>K.TIER.find(t=>t[0]===d.diesel)[1],what:(o,d)=>d.diesel==='t2'?`An older engine with no filter. Before the 2008 rule, diesel mines measured 500 to 1,000 µg/m³ of soot. The limit is ${K.DPM_LIMIT}. Here the faces are at ${n0(o.dpm)}. Ventilation alone would need about 460 cfm for every hp.`:d.diesel==='t4'?`A modern engine with a ceramic filter in the exhaust. It puts out about a tenth of the soot of a Tier 2 engine. The faces are at ${n0(o.dpm)} µg/m³. The limit is ${K.DPM_LIMIT} (30 CFR 57.5060).`:'A battery pack and a motor. No exhaust pipe, no soot. The pack charges at a station on the first level. The mine\u2019s power bill goes up and its air bill goes down.',read:(o,d)=>['Soot at the faces',d.diesel==='bev'?'None':n0(o.dpm)+' µg/m³ (limit 160)'],link:learn('filters','Filters')},
  cooler:{name:()=>'Bulk air cooler and chillers',what:(o,d)=>`A spray chamber at the top of the shaft chills all the air going down. Ammonia chillers make the cold. On a hot day this design takes ${n0(o.cutF)}°F of wet-bulb out of the air with ${n0(o.tons)} of ${n0(d.cool)} tons. Down the shaft the air warms ${n0(o.comp)}°F of wet-bulb by compression alone. The face needs ${n0(o.need)} tons today. Goldstrike cools its intake to about 40°F.`,read:(o,d)=>['Face wet-bulb',F(o.wb)+' (limit 82°F)'],link:learn('chillers','Chillers')},
  face:{name:()=>'Working face',what:(o,d)=>`Rock at this depth is ${F(o.rockT)}. Air passes the face at ${n0(o.fpm)} ft/min. We hold at least 20 as a design floor (MSHA sets 20 only for gassy mines, which this is not). A wet-bulb above 86°F (30°C) slows work. Above 90.5°F (32.5°C) it stops. At Goldstrike, rock of 140°F made some places 90°F wet-bulb.`,read:(o,d)=>['Wet-bulb here',F(o.wb)],link:learn('moist-air','Moist air')},
  mill:{name:(o,d)=>({none:'Crusher with no dust control',spray:'Crusher with water sprays',bag:'Crusher with a baghouse'})[d.dust],what:(o,d)=>d.dust==='none'?`Rock breaking makes fine dust that holds crystalline silica. Nothing catches it. The operator breathes about ${n0(o.silica)} µg/m³. MSHA’s 2024 limit is 50, with sampling above 25. A court has that rule on hold, but the dust does the same harm.`:d.dust==='spray'?`Sprays wet the rock and catch most of the dust: the operator breathes about ${n0(o.silica)} µg/m³. MSHA’s 2024 limit is 50, with action at 25. A court has that rule on hold. Sprays use water and cannot do the whole job.`:`Fans pull the dust-laden air through cloth bags. The air that leaves is clean. The operator breathes about ${n0(o.silica)} µg/m³, under the action level of 25 in MSHA’s 2024 rule, which a court has on hold. It costs about ${n0(o.kwDust)} kW.`,read:(o,d)=>['Silica',n0(o.silica)+' µg/m³ (limit 50)'],link:learn('filters','Filters')},
  vod:{name:(o,d)=>d.vod?'Ventilation on demand':'Fan control: constant',what:(o,d)=>d.vod?'Tags on every truck and person tell a controller where work is. Air to empty levels is cut and the fan slows. Fan power falls fast, because power goes with the cube of the speed. Brazilian mines saved 21, 26 and 30%.':'The fan runs all day at one speed. At shift change the whole mine is blown through for nobody. A drive and a few tags would save a quarter of the fan power.',read:(o,d)=>['Saves',d.vod?n0(K.VOD_SAVE*100)+'% of fan power':'0%'],link:learn('electricity','Electricity')},
  hoist:{name:()=>'Headframe and hoist',what:(o,d)=>`A steel tower over the shaft carries the rope wheels. The hoist house pulls a cage with people and a skip with rock. The shaft is also the way fresh air goes down: it is the downcast. Falling ${n0(d.depth)} ft warms dry air about ${n0(d.depth*K.AUTO_DB)}°F with no heat added, from compression alone.`,read:(o,d)=>['Air at shaft bottom',F(o.dryBottom)+' dry before cooling'],link:learn('heat','Heat')},
  sump:{name:()=>'Sump and dewatering pump',what:()=>'Water seeps out of the rock all the time. A pump at the bottom lifts it to the surface through a pipe in the shaft. A tank at the top feeds the dust sprays and the cooling tower.',read:(o,d)=>['Lift',n0(d.depth)+' ft'],link:learn('electricity','Electricity')},
  sub:{name:()=>'Substation',what:(o)=>`Power comes in at high voltage and goes out to the fan, the hoist, the chillers and the mill. This mine\u2019s air, cooling and pumps use about ${n0(o.kwMine)} kW. The mill\u2019s grinding is much more and is not counted here. Nevada Gold Mines buys the output of a 200 MW solar farm in Eureka County.`,read:(o)=>['Mine power',n0(o.kwMine)+' kW'],link:learn('electricity','Electricity')}}
};

/* ---------- service calls ---------- */
const CALLS={design:M.GOOD_mine,list:[
 {id:'fan',T:90,say:'“The air is thick with smoke on the third level, and the loader operator has a headache.”',part:'fan',layer:'air',
  rows:[['Main fan','Running, 400,000 cfm','Stopped'],['Fan motor current','190 A','0 A'],['Air past the face','280 ft/min','0 ft/min'],['Soot monitor at the face','53 µg/m³','650 µg/m³']],
  pick:['The fleet is too big','The main fan tripped and stopped','The diesel filters are plugged','The raise is blocked by rock'],right:1,
  why:'The fan current is zero and the air past the face is zero. The soot is ten times higher because nothing is diluting the exhaust. Pull everyone out to fresh air first, then look for the trip: a vibration alarm, a breaker or a drive fault. Do not restart until the cause is found.',fx:o=>({...o,cfm:0,face:0,per:0,fpm:0,dpm:650,kwFan:0,fanOff:1,on:2})},
 {id:'cooler',T:92,say:'“It is boiling on the lower levels today. The crews are sweating through their shirts.”',part:'cooler',layer:'refrig',
  rows:[['Chiller 1 and 2','Running','Tripped: low water flow'],['Air going down the shaft','48°F wet-bulb','63°F wet-bulb'],['Condenser water flow','1,900 gpm','0 gpm'],['Wet-bulb at the face','79°F','88°F']],
  pick:['The rock got hotter overnight','The chillers tripped on low condenser water flow','The main fan is too small','The trucks are overloaded'],right:1,
  why:'The air going down is 63°F wet-bulb instead of 48°F, and the condenser flow is zero. The chillers shut themselves off to protect the compressors. The rock did not change. Check the condenser pump and the tower, then restart. Until then, pull crews off the deep levels: work slows above 86°F wet-bulb.',fx:o=>({...o,tons:0,cutF:0,kwCool:0,wb:88,wbBottom:o.wbs+o.comp,coolOff:1,on:3})},
 {id:'mill',T:50,say:'“The crusher operator\u2019s silica sample came back at 140.”',part:'mill',layer:'air',
  rows:[['Baghouse pressure drop','4 in. of water','0.4 in. of water'],['Dust at the stack','Clear','A visible plume'],['Collector fan current','48 A','56 A'],['Silica at the operator','24 µg/m³','140 µg/m³']],
  pick:['The bags are torn and dust goes straight through','The collector fan is too big','The rock is wetter','The sprays are on'],right:0,
  why:'A pressure drop of 0.4 in. means the air is not pulled through the cloth. It goes straight through holes. A visible plume at the stack says the same. Torn bags also lower the resistance the fan pushes against, so it moves more air and its current goes up, not down. A low pressure drop with falling amps would point to a closed damper or a slipping belt, not to torn bags. This mine works to 50 µg/m³, the limit in MSHA’s 2024 rule, even while a court has that rule on hold. So shut the crusher, lock out the dust fan, put a respirator on, change the bags and sample again.',fx:o=>({...o,silica:140,bagsTorn:1,on:4})}]};

/* ---------- the drawing ---------- */
const HOLE=[-122,132,-88,36],FZ=36;            // the pit in the ground (local x0, x1, z0, z1), and the cut face of the rock
const SQ=25,LAYS=500;                          // the underground is drawn 25 times shallower than real (the pit is only so wide, and at a tilt of .9 the front lip hides anything deeper than about 1.35 times the width of the pit), with one level for every 500 ft
const GEO=depth=>{const N=clamp(Math.round(depth/LAYS),2,8),Zd=depth/SQ,FR=Array.from({length:N},(_,i)=>(i+1)/N);return{N,Zd,FR,LV:FR.map(f=>4-f*Zd)}};   // levels run evenly from the first to the deepest; LV is the base of each drift
let cur=GEO(2000);
const DX0=-90,DX1=118,LZ0=20,LH=12;            // the drift ledges run from x -90 to 118, 16 ft toward the viewer from the face, 12 ft high
const SH=-84,RX=112,LIFT=34;                  // x of the shaft and of the vent raise
const BOXG=()=>geo('BoxGeometry',1,1,1);
const RAMP=[[40,'#2f5bff'],[55,'#2f95e0'],[62,'#35c4c0'],[70,'#e6d84a'],[78,'#ff8a3c'],[88,'#e8452c'],[105,'#8e1a18']].map(([t,c])=>[t,new T.Color(c)]);
const ROCK=[[50,'#d9b98a'],[90,'#e08a45'],[120,'#d0502c'],[150,'#9a1f18']].map(([t,c])=>[t,new T.Color(c)]);   // rock: sand at the surface, red where it is hot
const hot=t=>{let i=1;while(i<ROCK.length-1&&t>ROCK[i][0])i++;const a=ROCK[i-1],b=ROCK[i];return'#'+a[1].clone().lerp(b[1],clamp((t-a[0])/(b[0]-a[0]),0,1)).getHexString()};
const warm=t=>{let i=1;while(i<RAMP.length-1&&t>RAMP[i][0])i++;const a=RAMP[i-1],b=RAMP[i];return'#'+a[1].clone().lerp(b[1],clamp((t-a[0])/(b[0]-a[0]),0,1)).getHexString()};
const SHIRT=['#f4f7f9','#59c3e8','#ff9d6b','#f2c84b','#7fd08b'].map(c=>new T.Color(c));
const crowd=(g,list)=>{const o=many(g,FOLK,mat('people','#ffffff',{move:'folk',emissive:'#ff9a5c',emissiveIntensity:.06,roughness:.75}),list);list.forEach((p,i)=>o.setColorAt(i,SHIRT[i%SHIRT.length]));return o};
/** The fleet, in the order machines are added as horsepower grows: kind, share of the way down (1 is the deepest level), x. */
const FLEET=[['truck',1,-40],['loader',1,78],['truck',0,-30],['loader',.5,104],['jumbo',1,20],['truck',.5,24],['loader',0,96],['truck',.34,58]];
const LVL=(f,N)=>Math.round(f*(N-1));   // a machine's place as a share of the way down becomes a level number

/** The cutaway, drawn again for every design: rock tinted warmer with depth, the levels, the shaft and the vent raise, the ore, and the depth labels. */
const rockMix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),clamp(t,0,1));
function under(b,v,d,{N,Zd,LV}){
 const q=kit(v,'shell'),sc=kit(v,'equip'),W0=-160,W1=160,earth=(x0,x1,y0,y1,z0,z1,m)=>q.box((x0+x1)/2,y0,(z0+z1)/2,x1-x0,y1-y0,z1-z0,m);
 // The rock behind the cut face, in slices about 10 ft thick. Each slice goes from sand to brown with depth, and then warms toward red with the rock's real temperature.
 const sl=Math.ceil(Zd/10);
 for(let k=0;k<sl;k++){const y1=-k*Zd/sl,y0=-(k+1)*Zd/sl,ym=(y1+y0)/2,f=-ym/Zd,tr=K.rockT(-ym*SQ),
   c='#'+rockMix(rockMix('#d2b682','#85705f',f),'#b23a24',clamp((tr-70)/150,0,1)*.62).getHexString(),m=mat('shell',c,{roughness:.95,emissive:c,emissiveIntensity:.5});
  earth(W0,W1,y0,y1,FZ,92,m);earth(HOLE[0]-6,HOLE[0],y0,y1,HOLE[2],FZ,m)}
 earth(HOLE[0]-6,HOLE[1]+6,-Zd-3,-Zd,HOLE[2],FZ,mat('shell','#3b2f27',{roughness:.95,emissive:'#3b2f27',emissiveIntensity:.5}));
 // A skewed bed line across the face, so the rock does not look like cake.
 for(const [x,f,w] of [[-60,.27,70],[20,.32,80],[90,.37,70],[-20,.56,90],[70,.61,80],[-40,.85,80]])q.box(x,-f*Zd,FZ-.05,w,.6,.1,'#5f5348');
 // The ore: a slab of gold-bearing rock at the far end of the deepest level, with flecks of gold on it.
 q.box(94,-Zd,FZ-.1,44,28,.2,'#7a634a');
 for(const [x,y] of [[78,22],[84,16],[91,20],[96,12],[102,18],[107,8],[80,5],[89,3],[99,5],[105,2],[82,11],[93,7]])q.box(x,y-Zd,FZ-.3,1.8,1.2,.2,glow('shell','#ffcf4a','#ffb81f',1.1));
 // Level floors, the dark mouths of the drifts, posts, a yellow rail and lamps. A drift is open to the viewer, like a cutaway model.
 for(const y of LV){
  q.box((DX0+DX1)/2,y-1,(LZ0+FZ)/2,DX1-DX0,1,FZ-LZ0,'#4d555b',.2);
  q.box((DX0+DX1)/2,y,FZ-.15,DX1-DX0,LH,.3,'#4a3b31');
  for(let x=DX0+6;x<=DX1;x+=26){q.box(x,y,LZ0+.4,.8,LH,.8,'#7b8890',.2);q.box(x,y+LH-.4,(LZ0+FZ)/2,.8,.8,FZ-LZ0,'#7b8890')}
  for(let x=DX0+19;x<=DX1;x+=26)q.box(x,y+LH-1.6,FZ-3,2.4,.7,1.2,glow('shell','#fff1c2','#ffd77a',1.3));
  q.box((DX0+DX1)/2,y,LZ0+.4,DX1-DX0,.5,.5,'#e0b92f');
 }
 // The shaft, in front of the face, from the deck to the sump: corner posts, sets every 8 ft and the cage rails. The vent raise is the same, with a taller frame.
 for(const [x,z] of [[SH-6,26],[SH+6,26],[SH-6,35.4],[SH+6,35.4]])sc.box(x,-Zd,z,.9,Zd,.9,'#6b7c88',.2);
 for(let y=-8;y>-Zd;y-=8){sc.box(SH,y,26,12,.5,.5,'#6b7c88');sc.box(SH,y,35.4,12,.5,.5,'#6b7c88');sc.box(SH-6,y,30.7,.5,.5,9.4,'#6b7c88');sc.box(SH+6,y,30.7,.5,.5,9.4,'#6b7c88')}
 q.box(SH,-Zd,FZ-.1,12,Zd,.3,'#1d1a18');
 for(const x of [SH-1.5,SH+1.5])sc.box(x,-Zd,31,.25,Zd,.25,'#c9d3d9');
 for(const x of [-4.5,4.5])sc.pipe([[SH+x,52,30],[SH+x,44,30],[SH+x,0,30],[SH+x,4-Zd,30]],.18,'#2b3135',.3);
 for(const [x,z] of [[RX-5,26],[RX+5,26],[RX-5,35.4],[RX+5,35.4]])sc.box(x,-Zd,z,.8,Zd,.8,'#6b7c88',.2);
 for(let y=-9;y>-Zd;y-=9){sc.box(RX,y,26,10,.45,.45,'#6b7c88');sc.box(RX,y,35.4,10,.45,.45,'#6b7c88')}
 q.box(RX,-Zd,FZ-.1,10,Zd,.3,'#1d1a18');
 // Depth marks down the shaft, every 1,000 ft of real depth, each with the rock temperature the model gives there. They are for the cut side and stay away behind the rock.
 const tag=(text,x,y,z,s,c)=>label(v,'shell',text,x,y,z,s,c,[0,1]);
 for(let ft=1000;ft<=d.depth;ft+=1000){const y=-ft/SQ;sc.box(SH-7.5,y,30.7,3,.5,.5,'#ffd08a');tag(`${n0(ft)} ft  ·  ${n0(K.rockT(ft))}°F`,-105,y+2,FZ-1.2,.9,'#ffd08a')}
 tag(`Deepest level ${n0(d.depth)} ft  ·  rock ${n0(K.rockT(d.depth))}°F`,SH+44,LV[N-1]+LH+6.5,FZ-1.2,.8,'#ffd08a');
 tag(`Surface to scale. Underground squeezed ${SQ} to 1, not to scale`,88,4,43,.95,'#ffd08a');
}

function mineBuild(b){
 const s=b.fixed,q=kit(s,'shell'),sand=mat('town','#6a5b47',{roughness:.95}),sand2=mat('town','#5a4d3c',{roughness:.95}),pave=mat('town','#1d2f3b',{roughness:.95});
 const W0=-160,W1=160,earth=(x0,x1,y0,y1,z0,z1,m)=>q.box((x0+x1)/2,y0,(z0+z1)/2,x1-x0,y1-y0,z1-z0,m);
 // The yard around the pit, flush with the ground.
 earth(W0,W1,-1.4,0,-94,HOLE[2],sand2);earth(W0,HOLE[0],-1.4,0,HOLE[2],FZ,sand2);earth(HOLE[1],W1,-1.4,0,HOLE[2],FZ,sand2);
 earth(-158,-146,-1.4,0,-94,-14,pave);   // the drive in from the road, down the left side of the pit
 // The deck over the shaft, and the deck and stack for the fan.
 q.box(SH,-1.4,31,26,1.8,18,'#4f5d66',.3);q.box(RX,-1.4,31,24,1.8,16,'#4f5d66',.3);
 // Headframe: four legs, cross braces, a wheel deck and two big rope wheels.
 const hf=kit(s,'equip');
 for(const [x,z] of [[SH-12,24],[SH+12,24],[SH-12,38],[SH+12,38]])hf.box(x,0,z,1.5,48,1.5,'#d9b13a',.25);
 for(const z of [24,38])for(const [a,c] of [[-12,12],[12,-12]])hf.pipe([[SH+a,2,z],[SH+c,34,z]],.35,'#c6a132',.2);
 for(const y of [12,24,36]){hf.box(SH,y,24,24,.7,.7,'#d9b13a');hf.box(SH,y,38,24,.7,.7,'#d9b13a');hf.box(SH-12,y,31,.7,.7,14,'#d9b13a');hf.box(SH+12,y,31,.7,.7,14,'#d9b13a')}
 hf.box(SH,48,31,28,1.2,18,'#8a6f1f',.3);
 hf.box(SH,48,38.6,6,3,2,'#6b7c88',.3);
 // Ropes from the wheels to the cage, and to the hoist drum.
 for(const x of [-4.5,4.5]){hf.pipe([[SH+x,57,31],[SH+x-1,52,34],[-44,15,50]],.18,'#2b3135',.5)}
 // The cage in the shaft rides up and down on the shared clock.
 const cage=new T.Group();kit(cage,'equip').box(0,-3,0,9,6,5,'#d9d9d9',.3);kit(cage,'equip').box(0,2.8,0,9.4,.4,5.4,'#6b7c88');cage.userData.keep=true;cage.position.set(SH,0,30.7);s.add(cage);
 b.tick.push(t=>{const top=30,bot=4-cur.Zd,amp=(top-bot)/2;cage.position.y=(top+bot)/2+Math.sin(t*.45*36/Math.max(36,amp))*amp});   // the cage rides the whole shaft, from the headframe to the deepest level
 // The hoist house: a shell with the hoist drum, the brake and the control room inside. Its roof lifts.
 const hh=new T.Group();hh.position.set(-36,0,56);s.add(hh);
 shell(b,hh,{w:26,d:20,h:16,win:[{side:0,at:[-6,6],w:6,sill:5,head:12},{side:1,at:[0],w:6,sill:5,head:12}]});
 const hk=kit(hh,'equip');hk.box(0,0,0,24,1,18,'#34464f');hk.rod(-5,6,0,4.5,10,'#9fb4c0','z');hk.rod(-5,6,0,2,13,'#6b7c88','z');hk.box(6,1,0,6,7,5,'#c9892f',.3);hk.box(10,1,5,3,5,3,'#6f8794',.3);
 // The fan: a stack and a motor on the deck over the raise. Dynamic parts and the fan blades are in make().
 // The mill: crusher, belts, grinder and tanks.
 const cr=new T.Group();cr.position.set(36,0,60);s.add(cr);
 shell(b,cr,{w:34,d:26,h:24,win:[{side:0,at:[-8,8],w:6,sill:8,head:18},{side:1,at:[0],w:6,sill:8,head:18}]});
 const ck=kit(cr,'equip');ck.box(0,0,0,32,1,24,'#34464f');ck.box(-4,1,0,9,8,6,'#c9453a',.3);ck.box(-4,9,0,12,2,8,'#8e99a1',.3);ck.cyl(8,1,0,3.2,11,'#8f9ca4',1.4);ck.box(8,12,0,6,1.5,6,'#6b7c88',.3);
 const ml=new T.Group();ml.position.set(92,0,68);s.add(ml);
 shell(b,ml,{w:42,d:34,h:22,win:[{side:0,at:[-10,10],w:8,sill:6,head:16},{side:1,at:[0],w:8,sill:6,head:16}]});
 const mk=kit(ml,'equip');mk.box(0,0,0,40,1,32,'#34464f');mk.rod(-8,7,0,6,18,'#8a99a3','x');mk.rod(-8,7,0,6.4,.6,'#c9d3d9','x');mk.rod(12,6,6,4.6,14,'#8a99a3','x');mk.box(-8,0,-8,4,3,3,'#6f8794');
 for(const [x,z] of [[122,60],[122,80],[138,70]]){q.cyl(x,0,z,8,22,'#7d98a0',8);q.cyl(x,22,z,8.3,.8,'#9db4bb',8.3);q.cyl(x,23,z,.5,6,'#5f6d75')}
 // Conveyors: ore from the headframe bin to the crusher, and from the crusher to the mill.
 const bg=kit(s,'equip');bg.box(SH+18,0,40,10,9,6,'#6f8794',.3);
 for(const x of [-56,-36,-16,4]){bg.box(x,0,41,1.2,10+(x+56)/10,1.2,'#8a99a3')}
 bg.pipe([[SH+16,9,41],[24,16,41]],.7,'#2d3a42',.5);
 bg.pipe([[54,6,60],[70,6,60],[70,16,66]],.8,'#2d3a42',.5);bg.pipe([[70,16,66],[84,16,66]],.8,'#2d3a42',.5);
 // The dust collector: a baghouse by the crusher. Its hoppers and bags are the same whatever the design; the sprays and the plume change.
 const bh=kit(s,'equip');bh.box(66,0,50,12,3,9,'#6f8794',.3);bh.box(66,3,50,12,9,9,'#8ea5b1',.4);for(let i=0;i<4;i++)bh.box(62.2+i*2.6,12,50,1.4,1.4,8,'#5f6d75');
 bh.cyl(66,12,50,1,22,'#8a99a3');
 // Front yard: the mine dry, parked trucks, a fuel tank, the substation and the road in.
 q.box(-137,0,-48,14,10,44,'#7f95a3',.25);q.box(-137,10,-48,16,.8,46,'#3b5362',.4);q.box(-129.8,3,-48,.3,5,12,glow('shell','#cfeaf7','#7fd6ff',1.1));
 q.cyl(146,0,-70,6,12,'#c9d3d9',6);q.box(146,0,-70,13,.8,13,'#34464f');
 const sb=kit(s,'power');sb.box(146,0,-30,26,.5,22,'#3d4a52');for(const x of [137,146,155]){sb.box(x,.5,-30,6,10,6,'#7f95a3',.3);for(const dx of [-2,0,2])sb.cyl(x+dx,10.5,-30,.5,3,'#d9d3c0')}
 sb.box(146,.5,-14,5,4,4,'#9aa9b2',.4);
 SystemFX.parked(s,[0,1,2,3,4].map(i=>[-152,-22+i*6,1]));
 trees(s,[[-132,-1,18,1,.8,.9,.8],[150,-1,-86,3,.8,.9,.8]]);
 crowd(s,[[-120,1.9,-70,2,1.1,1.1,1.1],[-152,1.9,-60,1,1.1,1.1,1.1],[-60,1.9,42,3,1.1,1.1,1.1]]);
 // Labels that never change.
 label(s,'shell','Hoist house',-36,28,56,.55,'#9fd0e8');label(s,'shell','Crusher',36,34,60,.55,'#9fd0e8');label(s,'shell','Mill',92,32,68,.55,'#9fd0e8');label(s,'shell','Mine dry',-137,16,-48,.55,'#9fd0e8');
 bake(s);
 // The roofs of the hoist house, the crusher and the mill come off together.
 const R=kit(b.roof,'deck'),rm=mat('deck','#3b5362',{opacity:.6,depthWrite:false}),lip=mat('deck','#8197a6',{opacity:.5});
 for(const [x,z,w,d,h] of [[-36,56,26,20,16],[36,60,34,26,24],[92,68,42,34,22]]){R.box(x,h,z,w+1.6,.7,d+1.6,rm,.7);R.box(x,h+.7,z-d/2-.6,w+1.6,1.6,.5,lip);R.box(x,h+.7,z+d/2+.6,w+1.6,1.6,.5,lip)}
 bake(b.roof);
 b.top=new T.Group();b.root.add(b.top);
 b.level=()=>{b.roof.position.y=b.open*LIFT};
 b.view=()=>{const d=b.d,[x0,x1,y0,y1,z0,z1]=b.box;return[x0,x1,d?4-GEO(d.depth).Zd-6:y0,y1,z0,z1]};   // the camera frames the whole shaft at the depth of this design

 b.make=(d,o)=>{
  const v=b.vars,e=kit(v,'equip'),a=kit(v,'air'),w=kit(v,'water'),rf=kit(v,'refrig'),ct=kit(v,'controls'),p=kit(v,'power'),h=kit(v,'heat'),fl2=()=>b.o||o;
  const bev=d.diesel==='bev',n=clamp(Math.round(d.hp/600),2,FLEET.length),dsl=!bev;
  const G=cur=GEO(d.depth),{N,Zd,FR,LV}=G,yL=i=>LV[i],mid=i=>LV[i]+LH/2,BOT=N-1,real=y=>-y*SQ;   // real depth in ft at a drawn height
  under(b,v,d,G);
  // ---- heat: the air in each drift, colored by its wet-bulb, and the rock beside the pit, colored by its temperature ----
  for(let i=0;i<N;i++){const t=o.wbBottom-o.comp+K.AUTO_WB*d.depth*FR[i]+o.rise*Math.pow(FR[i],1.2),c=warm(t);
   h.box((DX0+DX1)/2,yL(i),(LZ0+FZ)/2,DX1-DX0,LH,FZ-LZ0,mat('heat',c,{opacity:.13,emissive:c,emissiveIntensity:.25,depthWrite:false}));
   const tr=K.rockT(d.depth*FR[i]),cr2=hot(tr);h.box(HOLE[0]+.1,yL(i)-1.5,(HOLE[2]+FZ)/2,.3,LH+3,FZ-HOLE[2],mat('heat',cr2,{opacity:.7,emissive:cr2,emissiveIntensity:.5,depthWrite:false}))}
  // ---- the fleet: trucks, loaders and a drill on the levels, and the soot they make ----
  const body=dsl?'#e5a42c':'#4aa37d',KS=1.5;
  // Each machine is drawn small in its own group and scaled up, so it fills a drift. Not to scale.
  const unit=(x,y,z,f)=>{const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(KS);v.add(g);f(kit(g,'equip'))};
  const wheel=(k,x,z,r)=>{k.rod(x,r,z,r,.9,'#1d2830','z');k.rod(x,r,z,r*.45,.95,'#7c8c96','z')};
  const truck=k=>{k.box(0,1.4,0,14,.8,5,'#3a3f44');k.box(4.6,2.2,0,5,4.4,5.4,body,.3);k.box(6.3,3.6,0,.2,2,4.2,glow('equip','#8fd9f2','#7fd6ff',.5));k.box(-2.4,2.2,0,9,3,5.2,body==='#e5a42c'?'#c98a22':'#3a8a68',.3);for(const dx of [-4,4.4])for(const dz of [-2.9,2.9])wheel(k,dx,dz,1.35);if(bev)k.box(-2.4,1.3,0,8,1.4,4,glow('equip','#2f8f6a','#3bd69a',.5));else k.rod(1.8,8,1.8,.35,3.6,'#2b3135','y')};
  const loader=k=>{k.box(0,1.3,0,9,3.4,5,body,.3);k.box(1,4.7,0,4,2.6,4,body,.3);k.box(7.2,.2,0,4,2,5.6,'#9aa9b2',.4);k.box(4.5,2.2,0,5,.7,1,'#6b7c88');for(const dx of [-2.8,2.8])for(const dz of [-2.9,2.9])wheel(k,dx,dz,1.25);if(bev)k.box(-2,4.7,0,4,1.5,4,glow('equip','#2f8f6a','#3bd69a',.5));else k.rod(-3,7,1.8,.3,3,'#2b3135','y')};
  const jumbo=k=>{k.box(0,1.4,0,10,2.4,5,'#2d7fb0',.3);k.box(-3,3.8,0,3,3,4,'#2d7fb0',.3);k.pipe([[2,4,0],[8,8,0],[14,8.4,0]],.4,'#c9d3d9',.4);k.box(13,7.6,-.6,3,1.6,1.2,'#e0b92f');for(const dx of [-3,3])for(const dz of [-2.9,2.9])wheel(k,dx,dz,1.2)};
  const soot=Math.min(1,o.dpm/700),hz=mat('air',SOOT,{opacity:.05+soot*.32,emissive:SOOT,emissiveIntensity:.3,depthWrite:false});
  FLEET.slice(0,n).forEach(([kind,f,x])=>{const y=yL(LVL(f,N)),z=28;unit(x,y,z,kind==='truck'?truck:kind==='loader'?loader:jumbo);
   if(dsl&&kind!=='jumbo'){a.box(x,y,(LZ0+FZ)/2,34,LH,FZ-LZ0,hz);b.flow('air',[[x+(kind==='truck'?2.7:-4.5),y+12,z+2.7],[x+(kind==='truck'?4.5:-3),y+LH+2,z+3.6]],{c:SOOT,n:7,size:1.4,spread:[1,.5,1],v:()=>2.8})}});
  if(bev){e.box(SH+16,LV[0],25,6,5,4,'#9aa9b2',.4);e.box(SH+16,LV[0]+5,25,4,1,2,glow('equip','#3bd69a','#3bd69a',1.2))}
  // ---- the air: cooled air down the shaft and along each drift, used air up the raise ----
  const fa=()=>fl2().fanOff?.08:clamp(fl2().face/250000,.2,1.6),vf=k=>()=>fa()*k;
  const cold=fl2().coolOff?'#d8c9a0':COLDAIR;
  a.duct([[-158,8,51],[-126,8,51]],7,7,SUP(),.3);
  a.duct([[-124,8,52],[SH,8,52],[SH,8,40]],5,5,SUP(),.3);
  b.flow('air',[[-158,8,51],[-126,8,51],[-124,8,52],[SH,8,52],[SH,5,40],[SH,2,33],[SH,mid(BOT),31]],{c:cold,n:26+N*5,size:.8,pipe:2,bend:4,v:vf(5)});
  for(let i=0;i<N;i++){const y=mid(i);
   b.flow('air',[[SH,y+3,31],[SH+8,y,30],[40,y,30],[110,y,30]],{c:cold,n:16,size:2,spread:[0,3,3.4],v:vf(4)});
   b.flow('air',[[110,y,30],[RX-6,y,30],[RX,y,30]],{c:EXH,n:6,size:2,spread:[1,3,3.4],v:vf(4)})}
  b.flow('air',[[RX,mid(BOT),30.5],[RX,2,30.5],[RX,12,32]],{c:EXH,n:26+N*5,size:2.2,spread:[1.6,0,1.6],v:vf(6)});
  b.flow('air',()=>[[RX,16,32],[RX,30,32],[RX+2,48,32]],{c:'#b9b0a4',n:14,size:2.4,spread:[2.6,1,2.6],v:vf(5)});
  // ---- the rope wheels on the headframe ----
  for(const x of [-4.5,4.5]){const w=new T.Group();w.position.set(SH+x,52.5,31);w.rotation.z=0;kit(w,'equip').rod(0,0,0,4.4,.8,'#9fb4c0','z');kit(w,'equip').rod(0,0,0,.6,1.4,'#6b7c88','z');for(let i=0;i<8;i++){const sp=new T.Mesh(geo('BoxGeometry',8.4,.3,.3),mat('equip','#6d8593'));sp.rotation.z=i*PI/8;w.add(sp)}w.userData.keep=true;v.add(w);b.spin.push({o:w,rate:.6,axis:'z'})}
  // ---- the main fan: a stack on the deck over the raise ----
  e.box(RX,0,34,18,2,12,'#6b7c88',.3);e.cyl(RX,2,32,6.8,12,'#9fb4c0',6.2);e.box(RX-12,0,36,8,6,6,'#c9892f',.3);e.box(RX-12,6,36,6,1.4,4,'#6f8794',.3);
  E.fan(b,v,RX,14,32,5.8,6,1);Object.defineProperty(b.spin.at(-1),'rate',{get:()=>fl2().fanOff?0:clamp(fl2().cfm/300000,.3,2)*4});
  // ---- the cooler and the chillers ----
  const cooler=(()=>{const g=-138;e.box(g,0,51,28,14,14,'#8ea5b1',.5);for(let i=0;i<7;i++)e.box(g-14.1,2+i*1.7,51,.2,.7,12,'#2b3d48');e.box(g,14,51,29,1,15,'#3b5362',.4);e.box(g+8,14.8,51,8,.4,10,GRILLE,.3);return g})();
  const on=fl2().tons>1&&!fl2().coolOff;
  E.chiller(b,v,-142,72,.8,on);E.chiller(b,v,-142,82,.8,on);E.tower(b,v,-118,80,.8,on);
  for(const z of [72,82]){rf.pipe([[-143,6,z-1.5],[-146,10,z-8],[-146,10,56]],.35,C.suck,.6);rf.pipe([[-141,6,z+1.5],[-136,9,z-6],[-136,9,56]],.25,C.liq,.5);
   b.flow('refrig',[[-146,10,56],[-146,10,z-8],[-143,6,z-1.5]],{c:C.suck,n:6,pipe:.35,bend:.6,v:()=>on?6:.3});b.flow('refrig',[[-141,6,z+1.5],[-136,9,z-6],[-136,9,56]],{c:C.liq,n:6,pipe:.25,bend:.6,v:()=>on?6:.3})}
  // ---- water: the sump pump, the pipe up the shaft, a tank, sprays, and the cooling tower ----
  const wp=[[SH+9,LV[BOT],26],[SH+9,2,26],[SH+9,2,44],[SH+13,2,46]];
  e.box(SH+9,LV[BOT],23,7,3,4,'#3f7fb0',.3);e.box(SH+17,LV[BOT],23,8,.6,5,mat('water','#3f8cff',{opacity:.55,depthWrite:false}));w.pipe(wp,.5,C.chs,1);b.flow('water',wp,{c:'#7cc4ff',n:18,pipe:.5,bend:1.4,v:()=>3.5});
  e.cyl(SH+13,0,50,4.4,10,'#9db4bb',4.4);w.pipe([[SH+13,6,50],[SH+13,6,44],[12,6,44],[12,6,50]],.4,C.chs,.8);b.flow('water',[[SH+13,6,50],[SH+13,6,44],[12,6,44],[40,6,44]],{c:'#7cc4ff',n:12,pipe:.4,bend:1.2,v:()=>2.4});
  w.pipe([[-118,6,72],[-125,6,66],[-132,6,66],[-142,6,72]],.35,C.cws,.8);b.flow('water',[[-118,6,72],[-125,6,66],[-132,6,66],[-142,6,72]],{c:C.cwr,n:8,pipe:.35,bend:1,v:()=>on?4:.3});
  w.pipe([[-130,6,56],[-130,6,40],[SH-9,0,34]],.4,C.chs,.8);w.pipe([[SH-9,0,34],[SH-9,LV[BOT],34]],.4,C.chs,.8);b.flow('water',[[-130,6,56],[-130,6,40],[SH-9,0,34],[SH-9,LV[BOT]/2,34],[SH-9,LV[BOT]+2,34]],{c:C.chr,n:14,pipe:.4,bend:1.2,v:()=>on?4:.3});
  if(d.spot)for(const i of [BOT,Math.max(0,BOT-1)])e.box(SH-14,LV[i],23,4,4,3,glow('equip','#cfe6f0','#7fd6ff',.6));   // spot coolers on the deepest levels, when the design has them
  if(d.dust==='spray')for(const x of [26,32,38]){w.pipe([[x,17,52],[x,14,56]],.2,'#7cc4ff',.4);b.flow('water',[[x,14,56],[x,8,58],[x,2,60]],{c:'#7cc4ff',n:6,size:.5,spread:[.8,.3,.8],v:()=>4})}
  // ---- the dust the crusher makes, and the baghouse that pulls it away ----
  const dn=Math.round(clamp(o.silica/32,3,26)),bagsOff=fl2().bagsTorn;
  b.flow('air',[[34,3,60],[34,10,60],[36,20,60]],{c:DUSTC,n:dn,size:.8,spread:[3,.5,3],v:()=>3});
  b.flow('air',[[36,9,60],[36,20,60],[36,34,58],[44,34,62]],{c:DUSTC,n:Math.round(dn/2),size:.9,spread:[2,1,3],v:()=>2});
  if(d.dust==='bag'){
   a.duct([[44,26,60],[44,26,50],[56,26,50]],2.4,2.4,SUP(),.3);b.flow('air',[[34,18,56],[34,26,56],[56,26,50],[64,20,50],[66,10,50]],{c:bagsOff?DUSTC:'#cfe6ee',n:16,size:.7,pipe:1.2,bend:2,v:()=>5});
   b.flow('air',[[66,34,50],[66,48,50],[68,60,50]],{c:bagsOff?DUSTC:'#e3edf1',n:bagsOff?14:3,size:bagsOff?1.4:.6,spread:[bagsOff?3:.4,2,bagsOff?3:.4],v:()=>3});
   E.fan(b,v,62,13.5,50,1.8,6,1);Object.defineProperty(b.spin.at(-1),'rate',{get:()=>3})}
  // ---- the hoist, the VOD controller and the signal lines ----
  ct.box(-30,0,50,4,6,2.4,'#9aa9b2',.4);ct.box(-30,4,48.7,2.6,1.6,.2,SIG(),.3);
  for(let i=0;i<N;i++){ct.box(30+(i%4)*20,LV[i]+LH-1.4,FZ-.6,1.2,1.6,.6,SIG(),.3);b.flow('controls',[[SH+8,LV[i]+LH-1,FZ-.7],[RX-6,LV[i]+LH-1,FZ-.7]],{c:C.sig,n:8,pipe:.1,bend:.4,v:()=>14})}
  ct.pipe([[-30,6,50],[-30,6,39],[RX-18,2,39],[RX-12,3,40]],.12,C.sig,.5);b.flow('controls',[[-30,6,50],[-30,6,39],[RX-18,2,39],[RX-12,3,40]],{c:C.sig,n:14,pipe:.12,bend:.5,v:()=>14});
  if(d.vod){e.box(RX-12,0,42,4,4,3,'#9aa9b2',.4);ct.box(RX-12,4,41,2,1,.2,SIG(),.3);for(const [x,i] of [[0,0],[40,Math.floor(N/2)],[80,BOT]])ct.rod(x,LV[i]+5,30,.5,2,'#eaffb0','y')}
  // ---- power ----
  const pw=[[146,6,-30],[146,6,34],[RX+9,6,34]],ph=[[146,6,-30],[146,6,-91],[-154,6,-91],[-154,6,62],[-50,6,62]],pd=[[SH+3,1,40],[SH+3,LV[BOT],34]];
  p.pipe(pw,.4,C.pow,1);p.pipe(ph,.4,C.pow,1);p.pipe(pd,.3,C.pow,.6);
  b.flow('power',pw,{c:PALE,n:24,pipe:.4,bend:1,v:()=>16});b.flow('power',ph,{c:PALE,n:18,pipe:.4,bend:1,v:()=>16});b.flow('power',pd,{c:PALE,n:10,pipe:.3,bend:.6,v:()=>14});
  for(let i=0;i<N;i++){p.box((DX0+DX1)/2,LV[i]+LH-.4,FZ-1.2,DX1-DX0,.5,.5,C.pow);b.flow('power',[[SH+8,LV[i]+LH-.2,FZ-1],[RX-4,LV[i]+LH-.2,FZ-1]],{c:PALE,n:10,pipe:.3,bend:.5,v:()=>14})}
  // ---- heat arrows: rock heat into every drift, diesel heat up from the fleet, and the heat the plant sends out ----
  const tot=o.rock+o.diesel+1,ar=q2=>clamp(Math.sqrt(q2/tot)*8,1.6,7);
  for(let i=0;i<N;i++)for(const x of [-60,-10,40,90])b.arrow([x,LV[i]+LH*.55,FZ-.2],[0,0,-1],ar(o.rock/16),true,'#ff6b3d');
  if(dsl)for(const [kind,f,x] of FLEET.slice(0,n))b.arrow([x,LV[LVL(f,N)]+LH+1.2,30],[0,1,0],ar(o.diesel/n),true,'#ffb04a');
  b.arrow([-118,20,80],[0,1,0],ar(o.tons*12000+1),true,'#ffb04a');
  bake(v);
 };
 b.o=null;
 b.pins=[['fan',()=>[RX,24,32],'equip air power'],['fleet',()=>[-40,cur.LV[cur.N-1]+12,28],'equip air'],['engine',()=>[-30,cur.LV[0]+12,28],'equip air'],['cooler',()=>[-138,18,51],'equip air refrig'],
  ['face',()=>[100,cur.LV[cur.N-1]+12,28],'equip heat air'],['mill',()=>[36,30+b.open*LIFT,60],'equip air'],['vod',()=>[-30,9+b.open*LIFT,50],'controls'],['hoist',()=>[SH,54,31],'equip power'],['sump',()=>[SH+9,cur.LV[cur.N-1]+7,23],'equip water'],['sub',()=>[146,13,-30],'power']];
}
X.B.mine=mine;X.CALLS.mine=CALLS;X.ROWS.mine=['Hot rock, diesel trucks and dust, 2,000 ft down and deeper','Fresh air down the shaft, used air up the raise','A dead fan or chiller and the face is too hot or too thick to breathe'];
SystemBuildings.list.push({key:'mine',build:mineBuild,at:[1260,360],box:[-160,160,-170,70,-92,100],hole:HOLE,yaw:PI-.35,tilt:.9});
})();
