/* Inside the data center, part 1: where everything stands and what it says. No drawing here, so tests/walk.js can walk it in Node.
   Feet, from the middle of the building, the same numbers as data() in system/buildings.js: 196 x 96 ft, the hall in the middle on a floor raised 1.6 ft,
   the chiller plant to the west (-x), power to the east, and the front door on the south (+z).
   InsideWorlds.data.make(d,o,act) gives a place for Rig.walk. d is the design, o its results at the outdoor temperature on show, act(id) runs when a thing is used. */
(function(){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('../model.js'):SystemModel;
const n0=v=>Math.round(v).toLocaleString('en-US'),n1=v=>v.toFixed(1),n2=v=>v.toFixed(2),F=v=>Math.round(v)+'°F',clamp=(v,a,b)=>v<a?a:v>b?b:v;
const HF=1.6,ROWS=[-20,-12,-4,4,12,20],FRONT=[1,-1,1,-1,1,-1],COLD=[-16,0,16],HOT=[-24.4,-8,8,24.4],PITCH=2.7;
const YARD=[-110,0],DIR=[-.25,.968];
const airy=d=>d.reject==='dry'||d.reject==='adia';

/** Every machine's place. The drawing and the walls people bump into both read this. */
function layout(d,o){
 const racks=[];ROWS.forEach((z,r)=>{const n=r===0||r===5?16:17;for(let i=0;i<n;i++)racks.push({x:(i-(n-1)/2)*PITCH,z,face:FRONT[r],row:r,i,id:'ABCDEF'[r]+String(i+1).padStart(2,'0')})});
 const crah=[];for(const s of [-1,1])for(let i=0;i<6;i++)crah.push({x:s*42,z:-24+i*9.6,s,i,id:(s<0?'West ':'East ')+(i+1)});
 const n=d.n,two=n>5,per=two?Math.ceil(n/2):n,dry=airy(d),chillers=[],yard=[];
 if(!dry)for(let i=0;i<n;i++)chillers.push({x:!two?-70:i<per?-59.5:-82,z:-42+(i%per+.5)*84/Math.max(per,3),on:i<o.on,id:i+1});
 if(dry)for(let i=0;i<n;i++){const p=Math.max(per,4);yard.push({kind:d.reject,x:i<per?-108:-119,z:-42+(i%per+.5)*84/p,s:Math.min(1,84/p/12),on:i<Math.max(o.on,o.free>0&&o.tons>0?1:0),id:i+1})}
 if(d.reject==='tower'){const m=Math.max(n,3),need=Math.ceil(o.tons/M.DC.unit-1e-6);for(let i=0;i<n;i++)yard.push({kind:'tower',x:-113,z:-42+(i+.5)*84/m,s:Math.min(1,84/m/11),on:i<need,id:i+1})}
 const ft=M.siteFt(d),home=[YARD[0]+DIR[0]*ft,YARD[1]+DIR[1]*ft],lot=[YARD[0]+DIR[0]*ft/2,YARD[1]+DIR[1]*ft/2];
 return{racks,crah,chillers,yard,pumps:[-24,-14,-4,6].map((z,i)=>({x:-50.6,z,id:i+1,on:i<(o.tons>0?Math.min(3,Math.max(1,Math.ceil(d.n/2))):0)})),
  trans:Array.from({length:5},(_,i)=>({x:54+i*8.5,z:-38})),gear:Array.from({length:5},(_,i)=>({x:54+i*8.5,z:-20})),batt:[8,18,28,38].flatMap(z=>[0,1,2,3].map(i=>({x:56+i*10,z}))).filter(b=>!(b.x<57&&b.z>16)),
  gens:[0,1,2].map(i=>({x:116,z:-32+i*22})),cdu:d.liquid?[-15,-5,5,15].map(z=>({x:33,z})):[],ft,home,lot,dry,two}}

/* ---------- the numbers a visitor reads ---------- */
const DB=(l,ft)=>l-20*Math.log10(Math.max(ft,8)/32.8);
/** Sound outdoors at a point: the plant's level from the model, 6 dB less for each doubling of distance, and the wall when it stands in between. */
function loud(d,o,x,z,sets=0){
 const r=Math.hypot(x-YARD[0],z-YARD[1]),src=o.dbaHome+20*Math.log10(M.siteFt(d)/32.8),behind=d.wall&&!(x>-126&&x<-98&&Math.abs(z)<49),plant=DB(src+(d.wall?10:0),Math.max(r,33))-(behind?10:0);
 if(!sets)return plant;const g=DB(75+20*Math.log10(7*3.281/32.8),Math.max(12,Math.hypot(x-116,z+10)))+10*Math.log10(+sets);return 10*Math.log10(10**(plant/10)+10**(g/10))}   // one set is 75 dBA at 7 m, and three together are 5 dB more
/** Engines turning now: all three once they take over in a power failure, one on test. */
const running=(d,st)=>d.backup==='batt'?0:st.drill>=10||st.test==='all'?3:st.test?1:0;
/** How much of a white cloud stands over the towers, 0 to 1. The air that leaves is full of water. Where it mixes with colder air, the part that no longer fits turns to drops.
    The leaving air is taken as 13°F over the wet bulb: 7 of approach and most of the 10 the water gives up. */
function cloud(d,o){if(d.reject!=='tower'||!(o.tons>0))return 0;const T=o.T??70,wb=M.climOf(M.fill(d)).wet(T),a=M.hum(T,wb),te=Math.max(62,wb+13),we=M.hum(te,te);let most=0;for(let f=.1;f<1;f+=.1)most=Math.max(most,a+(we-a)*f-M.hum(T+(te-T)*f,T+(te-T)*f));return clamp(most/.0004,0,1)}   // fog looks solid at about .4 g of drops in a cubic meter of air, near .0003 lb in a pound
/** Something everyone has heard that is about as loud. */
const like=v=>v<35?'like a whisper':v<45?'like a refrigerator':v<58?'more than a refrigerator, less than talk':v<72?'like normal talk':v<85?'you have to talk louder':'you have to shout';
/** Air temperature where you stand. Null where the model has no number. */
function airAt(d,o,x,y,z,room){
 if(!room)return o.T;if(room.out)return o.T;if(room.id==='hall'){
  const inside=Math.abs(x)<23,c=COLD.some(q=>Math.abs(z-q)<2.4),h=HOT.some(q=>Math.abs(z-q)<2.8)&&inside;if(c&&inside)return y<HF+1?d.supply:o.inlet;if(h)return o.hot;return d.wrap?o.hot-1:o.inlet*.45+o.hot*.55}
 return{lobby:72,trap:72,ramp:72,control:72,battery:75}[room.id]??null}
/** One square of floor grate in front of each rack. */
const grates=d=>COLD.flatMap(z=>[-1,1].flatMap(s=>Array.from({length:23},(_,i)=>({x:(i-11)*2,z:z+s})))),perGrate=o=>o.cfm/138;

/* ---------- words ---------- */
/* say: what a stop tells you when you get there. Things: verb is the prompt, card is what you learn, read is one number from the design. */
const WHY='The hall is sealed and kept a little above the pressure out here, so air leaks out and dust stays out.';
function words(d,o,st){
 const g=perGrate(o),lbHome=n0(o.dbaHome),lot=n0(o.dbaLot),free=o.free,w=d.wrap,dry=airy(d);
 return{stops:{
  front:'This is the building from the street side. The machines you hear are on the left. The generators are on the right.',
  lobby:'Visitors sign in here. There is no food or drink past this point, and somebody walks with you.',
  trap:'Two doors that never open together. Walk to the second one and it waits for the first to close. '+WHY,
  ramp:'The ramp goes up 19 inches over 19 feet, 1 in 12, so a loaded rack can roll. You are climbing onto the raised floor of the hall.',
  hall:`One hundred racks in six rows. Together they turn ${n0(d.it)} kW into heat, day and night. Cold aisles and hot aisles take turns.`,
  cold:`A cold aisle. The fronts of the servers face you on both sides and breathe this air. It reaches them at ${F(o.inlet)}. The guide range is 64 to 81°F.`,
  hot:`A hot aisle. The backs of the servers blow ${F(o.hot)} air at you. Technicians do their cable work here, so on a hot day this is the hard place to be.`,
  crah:`Twelve air handlers stand along the end walls. They take hot air in at the top, cool it with chilled water and push it under the floor.`,
  control:'Somebody sits here day and night. Every pump, fan and breaker reports to these screens.',
  battery:'Batteries carry the servers until the generators take over. They like it cooler than you would think.',
  power:'Utility power comes in at high voltage. Transformers step it down, switchgear splits it up, and two separate paths carry it to every rack.',
  substation:`Street power comes in on the poles, and these three transformers step it down for the building. The grid ends here and the building begins. Right now it draws ${n0(o.kw)} kW.`,
  generator:d.backup==='batt'?'Battery containers stand where the engines would. No exhaust and no engine test.':`Three backup generators. They have to carry the cooling as well as the servers: ${n0(o.kw)} kW today.`,
  yard:{tower:'Cooling towers. Fans pull air up through falling water. Some of it evaporates and carries the heat of the whole hall away.',dry:'Air-cooled chillers. Fans pull outdoor air through coils. No water is used, and it takes more electricity.',adia:'Air-cooled chillers with water sprays. On hot days a mist cools the air before it reaches the coils.',ground:'Nothing turns out here. The heat goes into pipes in the ground, about 300 feet of hole for each ton.',river:'River water takes the heat through a heat exchanger. Nothing evaporates here.'}[d.reject],
  plant:dry?'The chillers are outside in this design, so this room holds the pumps and the pipes.':`The chiller plant. ${o.on} of ${d.n} chillers ${o.on===1?'is':'are'} running${free>=1?', because it is cold enough outside to skip the compressors':''}.`,
  lot:`The lot line, ${n0(M.siteFt(d)/2)} feet from the machines. The plant is ${lot} dBA here. Loudoun County, Virginia allows 55 at a home's lot line.`,
  home:`The nearest home, ${n0(M.siteFt(d))} feet from the machines. The plant is ${lbHome} dBA here${o.genSets?' with the generators off':''}. The town of Eden, Wisconsin allows 45, day and night, with every generator at full load.`},
 things:{
  plugs:{verb:'Take some ear plugs',title:'Ear plugs',text:'One study measured a server room at 75 dBA on average. Some halls are louder. OSHA starts a hearing program at 85 dBA averaged over 8 hours, so people who work in here all day wear protection.'},
  gauge:{verb:'Read the pressure gauge',title:'Room pressure',text:WHY+' Opening both doors at once would let that pressure go.'},
  tile:{verb:st.tile?'Put the floor tile back':'Lift the floor tile',title:'Under the floor',text:`The space under the floor is one wide supply duct at ${F(d.supply)}. Every hole that is not in front of a server wastes cold air, so cable cutouts get brush seals and a lifted tile goes back at once. The orange rope is a leak sensor: water on it sets off an alarm.`,read:['Air under the floor',F(d.supply)]},
  grate:{verb:'Feel the air at the grate',title:'Floor grate',text:`Cold air comes up here. A plain tile with a quarter of its area open lets about 550 cfm through at a normal floor pressure. A grate that is 56% open lets about 1,400 through at the same pressure. This hall needs ${n0(g)} from each one${g>1400?', so the fans have to push harder under the floor':''}.`,read:['Each grate',n0(g)+' cfm']},
  gap:{verb:st.gap?'Take the blank panel out':'Fit the blank panel',title:'Blank panel',text:st.gap?'The gap is closed. Hot air from behind the rack has no way back to the front, and cold air has no way past the servers. The panel costs less than $25.':'There is an empty space in this rack. Hot air from the back curls through it to the front and the servers breathe it again.',read:['At the server inlet',F(o.inlet)]},
  server:{verb:st.server?'Slide the server back':'Slide a server out',title:'Inside a server',text:d.liquid?'Copper plates sit on the chips and liquid runs through them. The hoses have fittings that close by themselves when you pull them apart. In this design the liquid takes 70% of the heat and the fans take the rest.':'Small fans pull air in at the front, over the metal fins on the chips, and out the back. Two power supplies plug into two separate paths, so one can fail and the server keeps running.',read:['Heat in each rack',n0(o.perRack)+' kW']},
  probe:{verb:'Read the inlet sensor',title:'Inlet sensor',text:`This sensor reads the air as it enters the servers. ASHRAE recommends 64.4 to 80.6°F. ${o.inlet>80.6?'It is too warm now.':o.inlet<64.4?'It is colder than it needs to be, and that costs power.':'It is in range now.'}`,read:['Reads',F(o.inlet)]},
  wrap:{verb:w?'Open the aisle up':'Close the aisle in',title:w?'Closed aisle':'Open aisle',text:w?'Doors and a clear roof keep the cold air in the aisle and the hot air out of it. The fans move less air, and the servers at the top of the rack breathe the same air as the ones at the bottom. DOE puts the savings at 20 to 25% of fan energy when the fans can slow down.':'The aisle is open at the top and the ends. Hot air curls over the racks and mixes in, so the top servers run warm and the fans have to move extra air.',read:['Air moved',n0(o.cfm)+' cfm']},
  handler:{verb:st.crah?'Close the air handler':'Open the air handler',title:'Room air handler',text:'Hot air comes in at the top, through MERV 8 filters, then over a coil full of chilled water. Fans in the bottom push it under the floor. On a real job you lock the fans out before you open this door. A valve on the water line opens as the load grows.',read:['This one moves',n0(o.cfm/(st.crahoff?11:12))+' cfm']},
  crahoff:{verb:st.crahoff?'Start this air handler again':'Stop this air handler',title:'One spare',text:st.crahoff?`This one is off. The other eleven speed up to ${n0(12/11*100)}% of what they did and carry the load. Fan power goes with the cube of the speed, so each of them now takes about ${n0(((12/11)**3-1)*100)}% more.`:'All twelve share the work. That is cheaper than running eleven hard, because a fan at a lower speed uses much less power.',read:['Fans in the hall',n0(o.kwFan*(st.crahoff?(12/11)**2:1))+' kW']},
  cdu:{verb:'Read the coolant unit',title:'Coolant unit',text:'A heat exchanger and pumps in a cabinet. It keeps the liquid that touches the chips apart from the building\u2019s water, filters it, and holds it warmer than the dew point so nothing sweats.',read:['Carried by liquid',n0(o.liqTons)+' tons']},
  screens:{verb:'Read the wall of screens',title:'The whole plant at a glance',text:`Servers use ${n0(d.it)} kW. The building uses ${n0(o.kw)} kW in all. Divide the two and you get PUE. A perfect building would be 1.00.`,read:['PUE now',o.short>0?n2(o.pue)+', and cooling is short':n2(o.pue)]},
  drill:{verb:st.drill!=null?'Stop the drill':'Run the power failure drill',title:'Power failure drill',text:d.backup==='batt'?'Street power goes out and the battery yard takes the whole building in the same moment. The fans never stop, so nothing has to ride through.':'Street power goes out. Batteries take the servers at once, and the generators must have the building within 10 seconds. The room fans stop in between, and without them the air can warm 9°F a minute or more. The compressors come back last: about a minute on a chiller built for a fast restart, 10 to 15 minutes on many older ones.',read:['Fans stopped for',d.backup==='batt'?'No time at all':'10 seconds']},
  cabinet:{verb:st.cabinet?'Close the battery cabinet':'Open a battery cabinet',title:'Backup batteries',text:'These lead-acid batteries are rated at 77°F. For each 15°F above that they last about half as long, so this room has its own cooling. They are there for minutes, not hours. The posts stay live even with the power off, so only trained staff open this door.'},
  vent:{verb:'Read the hydrogen exhaust',title:'Hydrogen exhaust',text:'Lead-acid batteries can give off hydrogen while they charge. The fire code answer is to move 1 cfm of air for each square foot of floor all the time, or to keep hydrogen under 1% of the room\u2019s air with a sensor and a fan. This room is 2,500 square feet.',read:['Exhaust','2,500 cfm']},
  arc:{verb:'Read the warning label',title:'Arc flash',text:'A short circuit here can throw molten metal and a blast of heat across the room. The label says how far to stay back and what to wear. The clear space on the floor in front of live 480 volt gear is 3 to 4 feet deep, and nothing is ever stored in it.'},
  xfmr:{verb:'Feel the heat off the transformer',title:'Transformer',text:'Every step the power takes loses a little as heat. The transformers, the battery system and the wires here lose about 8% of what the servers use. This room needs cooling too.',read:['Lost as heat',n0(o.kwLoss)+' kW']},
  gen:{verb:st.test?'Stop the engine test':'Start an engine test',title:'Generator test',text:st.test?'One engine is running. An enclosed set like this is about 75 dBA at 23 feet. Walk to the fence and listen. EPA allows an emergency engine 100 hours a year for tests, so owners pick the hour with care.':'Backup engines are run on a schedule so they start when it counts. A test is the loudest thing the neighbors will hear from this place.',read:['Sound at the nearest home',n0(loud(d,o,...layout(d,o).home,running(d,st)))+' dBA']},
  bess:{verb:'Look at a battery container',title:'Battery container',text:'Lithium batteries, their own cooling and their own fire protection, in a steel box with space around it. They start at once, so there is no gap for anything to ride through.',read:['Would need to carry',n0(o.kw)+' kW']},
  chiller:{verb:'Read the chiller\u2019s screen',title:'Water-cooled chiller',text:`Water comes back from the hall at ${F(o.chw+14)} and leaves at ${F(o.chw)}. ${free>=1?'The compressors are off. The outdoors is doing the work through the plate heat exchanger.':free>0?`The outdoors is doing ${n0(free*100)}% of the work, and the compressors do the rest.`:'It is too warm outside to help today, so the compressors do it all.'}`,read:['Electricity for each ton',o.on?n2(o.kwt)+' kW':'Off']},
  pump:{verb:st.pump?'Turn the pump back up to full speed':'Slow the pump to 80% speed',title:'Pump and drive',text:st.pump?'At 80% speed the pump moves 80% of the water and takes about half the power. Power goes with the cube of the speed: .8 × .8 × .8 is .51.':'The box on the wall is a drive. It changes how fast the motor turns. Before drives, a pump ran flat out and a half-closed valve held it back.',read:['Pump power',(st.pump?'51':'100')+'%']},
  monitor:{verb:st.alarm?'Reset the alarm':'Test the refrigerant monitor',title:'Refrigerant monitor',text:'A sensor sits low in this room, where leaked refrigerant collects. When it trips, a horn sounds, lights flash inside and outside the door, and an exhaust fan clears the air. If you hear it, get out and stay out. You cannot always smell refrigerant.'},
  plate:{verb:'Look at the plate heat exchanger',title:'Free cooling',text:'Thin steel plates with cold tower water on one side and the hall\u2019s water on the other. When it is cold outside, this does the chillers\u2019 job with no compressor at all.',read:['Outdoors does',n0(free*100)+'%']},
  treat:{verb:'Read the water controller',title:'Water treatment',text:'When water evaporates, the minerals stay behind. A probe reads how salty the water gets, and a valve drains some and lets fresh water in. The pumps add a chemical that stops scale and rust and another that kills germs. Warm, dirty tower water can grow Legionella, so somebody has to own this job.',read:['Water used now',n0(o.water)+' gal/h']},
  machine:{verb:{tower:'Look inside the tower',dry:'Look into the coils',adia:'Look at the sprays'}[d.reject]||'Look around',title:{tower:'Cooling tower',dry:'Air-cooled chiller',adia:'Coil with sprays'}[d.reject]||'Yard',text:d.reject==='tower'?'Warm water rains down through sheets of plastic fill while a fan pulls air up. The blades at the top catch droplets so the mist does not drift to the neighbors. '+(cloud(d,o)>.12?'The white cloud is water, not smoke. The wet air meets colder air and turns to tiny drops, like your breath in winter.':'On a cold, damp day a white cloud stands over it. That is water, not smoke.'):d.reject==='adia'?`Refrigerant runs through these coils and the fans pull air across them. Above 75°F the sprays come on and cool the air first. ${o.T>=75?'They are on now.':'It is cool enough now to leave them off.'}`:'Refrigerant runs through these coils and the fans pull outdoor air across them. No water leaves the site. On a hot day the machine has to work harder.',read:d.reject==='dry'?['Electricity for each ton',o.on?n2(o.kwt)+' kW':'Off']:['Water used now',n0(o.water)+' gal/h']},
  water:{verb:'Read the water meter',title:'Water meter',text:d.reject==='tower'?'Every gallon the towers boil off or drain away comes back in through this pipe. One gallon in four goes down the drain here, because the minerals have to go somewhere.':'The sprays run on hot days only, above 75°F. The rest of the year this meter stands still.',read:['Right now',o.water>.5?n0(o.water)+' gallons an hour':'Nothing is flowing']},
  sub:{verb:'Read the transformer',title:'Utility transformer',text:'The coils inside sit in oil. The oil keeps the high voltage where it belongs and carries heat out to the fins. The hum is the steel core changing size a tiny bit, 120 times a second. Everything here is locked and fenced because it can kill you without a touch.',read:['Power coming in',n0(o.kw)+' kW']},
  quiet:{verb:d.quiet?'Put the standard fans back':'Fit quiet fans',title:d.quiet?'Quiet fans':'Standard fans',text:d.quiet?'Bigger blades that turn slowly move the same air with less noise, and they slow down more at night.':'Fan noise is what carries to the houses. Big slow fans are about 8 dBA quieter than these.',read:['Sound at the nearest home',lbHome+' dBA']},
  wall:{verb:d.wall?'Take the sound wall down':'Put up a sound wall',title:d.wall?'Sound wall':'No sound wall',text:d.wall?'The wall blocks sound that travels in a straight line and takes about 10 dBA off. A low hum has long waves that bend over the top, so a wall helps less with that.':'Nothing stands between the fans and the houses. A wall as tall as the machines would take about 10 dBA off.',read:['Sound at the nearest home',lbHome+' dBA']},
  meter:{verb:'Read the sound meter',title:'Sound at the lot line',text:`Sound drops 6 dB each time you double the distance. ${o.dbaLot<=55?'This passes the 55 dBA limit that Loudoun County, Virginia uses at a home\u2019s lot line.':'This is over the 55 dBA limit that Loudoun County, Virginia uses at a home\u2019s lot line.'} Your county will have its own number.`,read:['Plant sound here',lot+' dBA']},
  porch:{verb:st.night?'Sit until morning':'Sit down until dark',title:st.night?'On the porch at night':'On the porch',text:`${o.dbaHome<=45?'You can hold a quiet talk out here and the plant stays in the background.':'You would notice this at night with the windows open.'} The town of Eden, Wisconsin set 45 dBA at the nearest home, day and night, with every generator at full load. ${o.genSets?'Start an engine test in the yard and listen here again. ':''}${o.hum?'dBA also hides part of a low hum, so ask for a low-frequency reading too.':''}`.trim(),read:['Plant sound here',lbHome+' dBA']}}}}

/* ---------- the place ---------- */
function make(d,o,act=()=>'',st={}){
 d=M.fill(d);const L=layout(d,o),W=words(d,o,st),dry=L.dry,hx=!dry,H=20,I={h:H},solids=[],doors=[],things=[],box=(x0,x1,z0,z1,y0=0,y1=8)=>solids.push({box:[x0,x1,z0,z1],y:[y0,y1]}),mid=(x,z,w,l,y0,y1)=>box(x-w/2,x+w/2,z-l/2,z+l/2,y0,y1);
 const thing=(id,at,o2={})=>{const w=W.things[id];if(w)things.push({id,name:w.title,verb:w.verb,at,use:()=>act(id),...o2})};
 // Machines you bump into.
 for(let r=0;r<6;r++){const q=L.racks.filter(k=>k.row===r);box(q[0].x-1.3,q.at(-1).x+1.3,ROWS[r]-1.8,ROWS[r]+1.8,HF,HF+7)}
 for(const c of L.crah)mid(c.x,c.z,3.5,9.2,HF,HF+7.8);for(const c of L.cdu)mid(c.x,c.z,4,3.4,HF,HF+7);
 for(const c of L.chillers)mid(c.x,c.z,11.4,4.6,0,6.6);for(const p of L.pumps)mid(p.x,p.z,2.6,5.4,0,4);
 for(const t of L.trans)mid(t.x,t.z,6.4,4);box(50.6,91.4,-22,-18,0,7.6);for(const b of L.batt)mid(b.x,b.z,8,3,0,6.8);
 for(const g of L.gens)mid(g.x,g.z,22,9,0,10);for(let i=0;i<3;i++)mid(138,-32+i*22,8,7,0,7);if(d.reject==='tower'||d.reject==='adia')mid(-107.4,42.4,2.6,1.2,0,4);
 for(const y of L.yard)y.kind==='tower'?mid(y.x,y.z,10*y.s,10*y.s,0,12*y.s):mid(y.x,y.z,8,Math.min(20,84/Math.max(4,L.yard.length>5?Math.ceil(L.yard.length/2):L.yard.length)-3),0,8);
 if(hx)mid(-92,18,3,7,0,6.5);if(d.reject==='tower')box(-93,-83,45,47.6,0,4.5);
 box(-41,-33,33,35.4,0,3.4);box(-24,-19,31,33,0,6);                                   // the desk and the lockers in the lobby
 box(26,43,36,38.6,HF,HF+2.6);box(24,45.6,46.6,47.7,HF,HF+9);                          // the control desk faces the screens on the south wall
 box(50.95,51.35,16.8,42,0,HF+3.4);box(46.2,51.35,41.8,42.2,0,HF+3.4);                 // rails on the ramp down to the batteries
 box(-8,11.2,36.05,36.35,0,HF+3);box(-8,11.2,43.65,43.95,0,HF+3);                     // rails on the ramp up
 if(d.store>0)for(let i=0;i<4;i++)mid(106+i*11,34,9,20,0,9.5);
 if(d.liquid)for(let i=0;i<4;i++)mid(-28+i*22,66,18,8,0,8);
 mid(L.home[0],L.home[1]+20.4,40,28,0,14);                                                // the house, its porch flat on the ground
 // Doors. The mantrap's pair never opens together. The aisle doors exist only when the aisle is closed in.
 const door=(id,name,x,z,along,o2={})=>doors.push({id,name,at:[x,z],along,...o2});
 door('front','Front door',-32,48,'x',{w:6,h:8,kind:'slide',near:7,skin:'glass'});door('trap1','First door',-18,40,'z',{w:3.4,near:3,hold:.35,with:['trap2'],skin:'glass'});door('trap2','Second door',-10,40,'z',{w:3.4,near:3,hold:.35,with:['trap1'],skin:'glass'});
 door('hall','Door to the data hall',16.5,30,'x',{w:4,h:8,y:HF,skin:'steel'});door('control','Door to the control room',22,40,'z',{w:3.4,y:HF,skin:'wood'});door('battery','Door to the batteries',46,39,'z',{w:3.6,y:HF,skin:'steel'});
 door('power','Door to the electrical room',49,0,'x',{w:3.6,skin:'steel'});door('gen','Door to the generators',98,-10,'z',{w:4,skin:'steel'});door('plant','Door to the chiller plant',-46,42,'z',{w:3.8,skin:'steel'});door('yard','Door to the cooling yard',-98,41,'z',{w:4,skin:'steel'});
 door('gate','Yard gate',-104,49,'x',{w:5,h:7,kind:'swing',near:5,skin:'gate'});
 if(d.wrap)for(const z of COLD)for(const s of [-1,1])door(`aisle${z}${s<0?'w':'e'}`,'Aisle door',s*23.2,z,'z',{w:4.2,h:7,y:HF,kind:'slide',near:4.5,sec:.55,skin:'aisle'});
 const wy=o2=>({h:H,...o2}),low={h:7+HF,skin:'aisle'};
 const walls=[[-98,48,98,48,wy({skin:'out'})],[-98,-48,98,-48,wy({skin:'out'})],[-98,-48,-98,48,wy({skin:'out'})],[98,-48,98,48,wy({skin:'out'})],
  [-46,-48,-46,48,wy()],[46,-48,46,48,wy()],[-46,-30,46,-30,wy()],[-46,30,46,30,wy()],[46,0,98,0,wy()],
  [-18,30,-18,48,wy()],[-10,30,-10,48,wy()],[-18,36,-10,36,wy()],[-18,44,-10,44,wy()],[-10,36,11,36,wy()],[-10,44,22,44,wy()],[11,30,11,36,wy()],[22,30,22,48,wy()],
  // The cooling yard: a fence all round, or the sound wall when the design has one.
  [-126,-49,-126,49,{t:d.wall?.8:.2,h:d.wall?{tower:15,ground:4,river:4}[d.reject]||8:8,skin:d.wall?'sound':'fence'}],[-126,49,-98,49,{t:d.wall?.8:.2,h:d.wall?{tower:15,ground:8,river:8}[d.reject]||8:8,skin:d.wall?'sound':'fence'}],[-126,-49,-98,-49,{t:d.wall?.8:.2,h:8,skin:d.wall?'sound':'fence'}],
  [146,-48,146,48,{t:.2,h:8,skin:'fence'}],[98,-48,146,-48,{t:.2,h:8,skin:'fence'}],[112,48,146,48,{t:.2,h:8,skin:'fence'}]];
 if(d.wrap)for(const z of COLD)for(const s of [-1,1])walls.push([s*23.2,z-2.2,s*23.2,z+2.2,{t:.12,y:HF,h:7.1,skin:'aisle'}]);
 const far=L.home[1]+46,wide=[Math.min(L.home[0]-70,-190),160];
 const floors=[{box:[-60,60,48,60],y:0,deck:'main',kind:'walk'},{box:[-130,-60,49,60],y:0,kind:'walk'},{box:[60,150,48,60],y:0,kind:'walk'},{box:[98,146,-48,48],y:0,kind:'pad'},{box:[-126,-98,-49,49.5],y:0,kind:'pad'},
  {box:[-46.3,-9.7,30,48.4],y:0,kind:'lobby'},{box:[-10,-8,36,44],y:0,kind:'lobby'},{box:[-8,11.2,36,44],y:[0,HF],along:'x',kind:'ramp'},{box:[11,22.3,29.5,44],y:HF,kind:'tile'},{box:[22,46.4,30,48],y:HF,kind:'carpet'},{box:[-45.7,45.7,-29.7,30],y:HF,kind:'tile'},
  {box:[46,51.2,36,42],y:HF,kind:'ramp'},{box:[46.2,51.2,16.8,36],y:[0,HF],along:'z',kind:'ramp'},{box:[46.2,98.4,-48,47.8],y:0,kind:'slab'},{box:[-98.4,-45.6,-47.8,47.8],y:0,kind:'slab'},
  {box:[wide[0],wide[1],60,far],y:0,deck:'land',kind:'land'}];
 // Reach. `stand` is where a person's feet go to use it.
 thing('plugs',[-28.5,4,30.5],{stand:[-28.5,33.6]});thing('gauge',[-14,5,36.3],{stand:[-14,38.4]});
 thing('tile',[30,HF,-7],{stand:[30,-4.4],reach:6.8});if(st.tile)box(29,31,-8,-6,HF-2,HF+4);thing('grate',[5,HF,1],{stand:[5,-.9],reach:6.8});thing('gap',[-13.5,HF+4,-2.2],{stand:[-13.5,.6]});thing('server',[0,HF+3.6,2.2],{stand:[0,-.9]});thing('probe',[10.8,HF+5.6,2.2],{stand:[10.8,-.6]});
 thing('wrap',[23.3,HF+4.6,3.4],{stand:[26,2.4]});thing('handler',[40.2,HF+4.2,-4.8],{stand:[36.6,-4.8]});thing('crahoff',[40.2,HF+5,-1.2],{stand:[37,-1.6]});if(d.liquid)thing('cdu',[31,HF+4.8,5],{stand:[28.6,5]});
 thing('screens',[34,HF+5.4,46.6],{stand:[34,41.4],reach:7.5});thing('drill',[29,HF+2.9,38.3],{stand:[29,40.6]});
 thing('cabinet',[66,4.2,16.5],{stand:[66,13.4]});thing('vent',[96.8,6,24],{stand:[94,24]});thing('arc',[62.5,5,-17.9],{stand:[62.5,-14.6]});thing('xfmr',[71,4.5,-36],{stand:[71,-32.4]});
 if(d.backup==='batt')thing('bess',[105,4.5,-10],{stand:[101.8,-10]});else thing('gen',[105,4.5,-10],{stand:[101.8,-10]});
 if(L.chillers.length){const c=L.chillers[0];thing('chiller',[c.x+3.4,5,c.z+2.4],{stand:[c.x+3.4,c.z+5]})}
 thing('pump',[-46.6,5,-14],{stand:[-48.4,-9]});thing('monitor',[-46.4,5.2,38],{stand:[-49,38]});if(hx)thing('plate',[-90.4,4,18],{stand:[-87.4,18]});if(d.reject==='tower')thing('treat',[-88,5.4,47.4],{stand:[-88,43]});
 const m=L.yard[0]?L.yard[Math.min(1,L.yard.length-1)]:null;if(m)thing('machine',m.kind==='tower'?[m.x+5*m.s,4.5,m.z]:[m.x+4,4.5,m.z],{stand:[Math.min(-100,m.x+8.5),m.z]});
 thing('quiet',[-98.5,5,30],{stand:[-101,30]});if(d.reject==='tower'||d.reject==='adia')thing('water',[-107,3.4,42.6],{stand:[-106.4,45]});thing('sub',[133.8,3.6,-8.6],{stand:[130.2,-8.6]});thing('wall',[-125.6,4.6,45],{stand:[-122,46]});
 for(const [,x,z] of CARS)mid(x,z,7,18,0,5);
 const at=(p,dx,dz)=>[p[0]+dx,p[1]+dz];thing('meter',[L.lot[0]+2,4.4,L.lot[1]-1],{stand:at(L.lot,0,2),from:'lot'});thing('porch',[L.home[0]+3,2.2,L.home[1]+3.4],{stand:at(L.home,1,0),from:'home'});
 const S=(id,name,x,z,look,o2={})=>({id,name,at:[x,z],look,say:W.stops[id],...o2}),c0=L.chillers[0],y0=L.yard[Math.min(1,L.yard.length-1)];
 const stops=[S('front','Front door',-32,57,[-32,6,40]),S('lobby','Lobby',-32,42,[-37,4,33]),S('trap','Mantrap',-14.4,40,[-10,5,40]),S('ramp','Ramp',-6,40,[8,6,40]),
  S('hall','Data hall',20,26.4,[-14,6,8],{y:HF}),S('cold','Cold aisle',20.6,0,[-20,5.6,0],{y:HF}),S('hot','Hot aisle',-20.4,8,[20,6,8],{y:HF}),S('crah','Air handlers',33,-10,[42,5.6,-3],{y:HF}),
  S('control','Control room',34,43,[34,HF+4.2,30],{y:HF}),S('battery','Battery room',53.6,13,[84,3.9,13.6]),S('power','Electrical room',50.4,-12,[82,4,-22]),S('generator','Generators',101.6,1,[118,4,-14]),
  S('substation','Substation',130.6,-1.4,[138,5,-12]),
  S('yard','Cooling yard',-101.5,44,[y0?y0.x:-114,5,y0?y0.z:0]),S('plant','Chiller plant',-50.6,41,[c0?c0.x:-60,4,c0?L.chillers.at(-1).z-20:-6]),S('lot','Lot line',...L.lot,[L.home[0],6,L.home[1]],{y:0}),S('home','Nearest home',...L.home,[YARD[0],9,YARD[1]],{y:0})];
 const rooms=[{id:'site',name:'Outside',box:[-150,150,-62,62],y:0,h:60,out:true,deck:'main',map:false},{id:'land',name:'Outside the fence',box:[wide[0],wide[1],60,far],y:0,h:60,out:true,deck:'land'},{id:'genyard',name:'Generator yard',box:[98,146,-48,48],y:0,h:60,out:true},{id:'coolyard',name:'Cooling yard',box:[-126,-98,-49,49],y:0,h:60,out:true},
  {id:'lobby',name:'Lobby',box:[-46,-18,30,48],h:10},{id:'trap',name:'Mantrap',box:[-18,-10,36,44],h:9},{id:'ramp',name:'Ramp',box:[-10,22,30,44],h:12},{id:'hall',name:'Data hall',box:[-46,46,-30,30],y:HF,h:18},{id:'control',name:'Control room',box:[22,46,30,48],y:HF,h:10},
  {id:'battery',name:'Battery room',box:[46,98,0,48],h:16},{id:'power',name:'Electrical room',box:[46,98,-48,0],h:16},{id:'plant',name:'Chiller plant',box:[-98,-46,-48,48],h:20}];
 return{eye:5.3,rooms,floors,walls,solids,doors,stops,things,decks:{land:{cell:Math.max(3,L.ft/110)}},links:[{a:[-104,58],from:'main',b:[-104,62],to:'land'},{a:[0,58],from:'main',b:[0,62],to:'land'}],layout:L,words:W}}

/** Cars in the lot: kind, middle x and z, which way the nose turns. */
const CARS=[['suv',11.5,88.4,Math.PI/2],['sedan',29.5,87.6,-Math.PI/2],['truck',38.6,88.2,Math.PI/2],['sedan',74.5,88,Math.PI/2],['suv',92.5,87.8,-Math.PI/2],['truck',83.4,70.4,-Math.PI/2],['sedan',101.6,70,Math.PI/2]];
/** Designs that change what stands in the way, for the test. */
const cases=()=>{const S=M.START.data,run=(name,x,T=95)=>{const d=M.fill({...S,...x});return[name,make(d,M.RUN.data(d,T))]};
 return[run('start',{}),run('closed aisles, liquid, dry, far',{wrap:true,liquid:true,reject:'dry',n:8,site:'far',it:3000,store:8}),run('spray, wall, edge, battery',{reject:'adia',wall:true,site:'edge',backup:'batt',n:5}),run('ten chillers and towers with a wall',{n:10,wall:true,quiet:true},40),run('ground loop',{reject:'ground',wall:true})]};
const api={CARS,make,layout,words,cases,loud,running,cloud,like,airAt,grates,perGrate,HF,ROWS,FRONT,COLD,HOT,PITCH,YARD,DIR};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else (window.InsideWorlds=window.InsideWorlds||{}).data=api;
})();
