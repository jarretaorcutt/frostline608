/* Inside the gold mine, part 1: where everything stands and what it says. No drawing here, so tests/walk.js can walk it in Node.
   Feet, the same numbers as system/park/mine.view.js: the shaft at x -84, z 31, the vent raise at x 112, the road toward -z.
   The view from above squeezes the depth 25 to 1. In here one level is drawn at its real size, and it always hangs 500 ft under the yard. The cage ride
   covers the real depth of the design with its counter, its clock and the levels that slide past.
   InsideWorlds.mine.make(d,o,act,st) gives a place for Rig.walk. d is the design, o its results, act(id) runs when a thing is used, st is what the visitor has done. */
(function(){
'use strict';
const node=typeof module!=='undefined'&&module.exports,M=node?require('../model.js'):SystemModel;if(node)require('../park/mine.model.js');
const K=M.MINE,n0=v=>Math.round(v).toLocaleString('en-US'),n1=v=>v.toFixed(1),F=v=>Math.round(v)+'°F',clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot;
const LY=-500,SX=-84,SZ=31,SR=9.5,CAGE=[-88,-80,28,34],GATE=27.5,EDGE=21.5;   // the level, the shaft and its radius, the cage, the gate line, the edge of the hole

/* ---------- the level: tunnels as center lines ---------- */
/* pts [x,z], w wide, h high. The rock in mine.rock.js and the walls people bump into are both made from this list. shot: how much sprayed concrete covers the rock. */
const TUN=[
 {id:'station',pts:[[-84,23],[-84,-5]],w:26,h:17,shot:1,end:1},
 {id:'stub',pts:[[-90,10],[-124,8]],w:12,h:11,shot:.1,end:1},
 {id:'drift',pts:[[-84,10],[-60,10],[-34,8],[-6,11],[24,14],[54,14],[72,20],[86,28.5],[94,31],[112,31]],w:14,h:12,shot:.45},
 {id:'heading',pts:[[14,13],[14,-10],[15,-36],[15.5,-64]],w:14,h:12.4,shot:0,end:1},
 {id:'bay',pts:[[14,13],[13,51]],w:15,h:12,shot:.2,end:1},
 {id:'refuge',pts:[[50,14],[50,47]],w:13,h:10,shot:1,end:1}];
const FACE=-64,STOP=-54,BULK=24,REG=98;   // the rock face, the last row of bolts, the refuge wall, the regulator wall
const along=(a,b,x,z)=>{const u=b[0]-a[0],v=b[1]-a[1];return clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v),0,1)};
/** Feet from a point to a tunnel's side wall, seen from above. Less than zero is inside. */
function gap(t,x,z){let d=1e9;for(let i=1;i<t.pts.length;i++){const a=t.pts[i-1],b=t.pts[i],k=along(a,b,x,z),e=hyp(x-mix(a[0],b[0],k),z-mix(a[1],b[1],k));if(e<d)d=e}return d-t.w/2}
/** The center of a tunnel at a given x (or z when `up`). */
function mid(id,v,up){const p=TUN.find(t=>t.id===id).pts,k=up?1:0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];if((v-a[k])*(v-b[k])<=0&&a[k]!==b[k])return mix(a[1-k],b[1-k],(v-a[k])/(b[k]-a[k]))}return p.at(-1)[1-k]}
/** Both side walls of every tunnel as straight pieces, open where another tunnel comes in. */
const INSET=.4;
function sides(){
 const out=[],cut=(t,x,z)=>TUN.some(q=>q!==t&&gap(q,x,z)<-INSET-.06),opt={y:LY,h:11,t:.3,skin:'rock'};
 const run=(t,a,b)=>{const n=Math.max(1,Math.ceil(hyp(b[0]-a[0],b[1]-a[1])/.5)),at=i=>[mix(a[0],b[0],i/n),mix(a[1],b[1],i/n)];let from=null;for(let i=0;i<=n;i++){const p=at(i),open=cut(t,...p);if(!open&&!from)from=p;if((open||i===n)&&from){const q=open?at(i-1):p;if(hyp(q[0]-from[0],q[1]-from[1])>.3)out.push([from[0],from[1],q[0],q[1],opt]);from=null}}};
 for(const t of TUN){const p=t.pts,r=t.w/2-INSET;
  for(const s of [-1,1]){const line=p.map((q,i)=>{const n=j=>{const a=p[j],b=p[j+1],l=hyp(b[0]-a[0],b[1]-a[1]);return[-(b[1]-a[1])/l,(b[0]-a[0])/l]},u=n(Math.max(0,i-1)),v=n(Math.min(p.length-2,i)),k=1+u[0]*v[0]+u[1]*v[1];return[q[0]+s*r*(u[0]+v[0])/k,q[1]+s*r*(u[1]+v[1])/k]});for(let i=1;i<line.length;i++)run(t,line[i-1],line[i])}
  if(t.end){const a=p.at(-2),b=p.at(-1),l=hyp(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],c=[b[0]-u[0]*INSET,b[1]-u[1]*INSET];run(t,[c[0]-u[1]*r,c[1]+u[0]*r],[c[0]+u[1]*r,c[1]-u[0]*r])}}
 return out}

/* ---------- machines ---------- */
const TON=2000;                      // the plant the visitor can switch on from the spray chamber
/** Where the machines stand. The fleet grows with the horsepower the visitor chose outside. */
function layout(d){
 const n=clamp(Math.round(d.hp/1000),1,4),fleet=[{kind:'loader',x:17.4,z:-30,turn:0}];
 if(n>1)fleet.push({kind:'truck',x:36,z:10.7,turn:Math.PI/2});
 if(n>2)fleet.push({kind:'truck',x:70.5,z:16.4,turn:Math.PI/2-.34});
 return{fleet,n,jumbo:{x:13.3,z:34},fan:{x:-43,z:mid('drift',-43)-1.2},bag:[[-38,mid('drift',-38)-1.2],[-20,mid('drift',-20)-1.2],[-1,mid('drift',-1)-1.3],[7.4,8.7],[10.9,3],[11.2,-6],[11.6,-22],[12.1,-36.5]],hang:9.35,ft:d.depth}}   // hang: how high the tube runs

/* ---------- the numbers a visitor reads ---------- */
/** Real depth, in feet, at a height in this picture. */
const deep=(d,y)=>Math.abs(clamp(-y/-LY,0,1)*d.depth);   // never minus zero
/** The air in the shaft at a depth. Chilled air leaves the sprays almost full of water, so it starts out as cool as its wet bulb. Then only its own weight warms it. */
/** Why the air on the cage board is hotter or colder than the rock. Two straight lines that cross somewhere on the way down. */
function fall(d,o){
 const cold=o.cutF>.5,top=cold?o.wbs-o.cutF+1:o.T,rock=K.rockT(0),gain=K.AUTO_DB*1000,add=K.rockT(1000)-rock,meet=(top-rock)/(add-gain)*1000;
 return`${cold?`The spray chamber cools the air to ${F(top)}.`:`The air goes in at ${F(top)} today.`} It gains ${n1(gain)}°F for every 1,000 ft it falls, because the air above squeezes it. The rock in this hot ground starts near ${F(rock)} but gains ${F(add)} every 1,000 ft. ${meet<60?'So the rock is hotter than the air all the way down, and it heats the air.':meet>d.depth-60?'So the air stays hotter than the rock all the way to this level.':`So the air is hotter at first. Past about ${n0(Math.round(meet/100)*100)} ft the rock is, and it heats the air.`}`}
function shaftAir(d,o,ft){const wet=o.wbs-o.cutF,dry=o.cutF>.5?wet+1:o.T,w=wet+K.AUTO_WB*ft;return{wb:w,db:Math.max(w,dry+K.AUTO_DB*ft),rock:K.rockT(ft)}}
/** The mouth of the tube in the dead end. The air shoots out, dips a little and reaches the face. */
const TUBE={x:12.1,y:9.35,z:-36.5,r:1.85},AREA=168,COOL=.3;   // COOL: how far the air has warmed up by the time it leaves the tube, on the scale of warmed()
/** Speed next to the tube's jet, as a share of the speed in its mouth. The core stays whole for about six tube widths, the edge spreads as it goes. */
function jet(x,y,z){const s=TUBE.z-z;if(s<0||s>27)return 0;const D=TUBE.r*2,core=TUBE.r*Math.max(0,1-s/(6*D)),r=hyp(x-TUBE.x-s*.12,y-TUBE.y+s*.12);return Math.min(1,6*D/Math.max(s,.1))*Math.exp(-((Math.max(0,r-core)/(.17*s+.15))**2))}
/** How far the air has picked up heat: 0 at the shaft, half at the mouth of the heading, 1 at the face and on the way out. y counts from the floor. */
function warmed(x,z,y=5,on=false){if(z<4&&x>4&&x<25){const j=on?Math.pow(jet(x,y,z),.7):0;return mix(1,COOL+.5*clamp((TUBE.z-z)/25,0,1),j)}return x<14?clamp((x+70)/84,0,1)*.5:clamp(.5+(x-14)/10*.5,.5,1)}
/** How fast the air moves, in feet a minute. Null where the model has nothing to say. ASSUMPTION: two levels share the air that reaches the faces, and one of them is this one. */
function windAt(d,o,st,x,y,z,room){
 if(!room||room.out||y>-8)return null;const slow=st.slow?.5:1,level=o.face*.5*slow*(st.reg?.05:1);
 if(room.id==='ride')return d.fan*slow/(Math.PI*SR*SR);if(room.id==='station')return level/390;if(room.id==='refuge'||room.id==='stub')return 0;if(room.id==='bay')return level/AREA*.08;
 if(room.id!=='heading')return level/AREA;if(!st.fan)return 0;const q=o.face/K.HEADS;return Math.max(q/AREA,q/(Math.PI*TUBE.r**2)*jet(x,y-LY,z))}
/** What a reading means for somebody working there: how bad, and in words. */
const person=(wb,v)=>v!==null&&v<20?['stop','No air moves. Nobody works here']:wb>K.WB_STOP?['stop','Too hot. Work stops']:wb>K.WB_SLOW?['slow','Work slows. Rest and drink']:wb>K.WB_LIMIT?['warm','Over the limit. Watch each other']:['good',v===null?'Good to work':v<100?'Good to work, light air':v<600?'Good to work, good breeze':'Good to work, windy'];
/** The air where somebody stands: dry bulb, wet bulb, rock and real depth. */
function airAt(d,o,st,x,y,z,room){
 const ft=deep(d,y);if(!room)return null;
 if(y>-8){if(room.id==='dry')return{db:72,wb:null,ft:0};if(room.id==='cooler'&&o.cutF>.5){const u=clamp((x+147)/12,0,1),wb=o.wbs-o.cutF*u;return{db:mix(o.T,wb+1,Math.min(1,u*1.6)),wb,ft:0}}return{db:o.T,wb:o.wbs,ft:0}}
 const s=shaftAir(d,o,ft);if(room.id==='ride'||room.id==='station')return{...s,ft};
 const u=warmed(x,z,y-LY+5.3,!!(st&&st.fan));return{db:mix(s.db,o.dry,u),wb:mix(s.wb,o.wb,u),rock:s.rock,ft}}
/** The dead end: its air, the engine in it, and how soot builds up and washes out. µg/m³ and minutes. */
const HEAD={ft3:K.HEADS?168*58:9744};
function heading(d,o){const q=o.face/K.HEADS,hp=d.hp/K.HEADS;return{q,hp,make:K.DPM_E[d.diesel]*hp/(HEAD.ft3*.02832),wash:q/HEAD.ft3,sec:HEAD.ft3/q*60}}
const WORK=wb=>wb<=K.WB_LIMIT?['good','Good to work']:wb<=K.WB_SLOW?['warm','Over the design limit']:wb<=K.WB_STOP?['slow','Work slows down']:['stop','Work stops'];
const CREW=23;                       // people already underground when you tag in
const ride=d=>Math.round(14+d.depth/250);

/* ---------- words ---------- */
/* say: what a stop tells you when you get there. Things: verb is the prompt, text is the card, read is one number from the design. */
function words(d,o,st){
 const b=shaftAir(d,o,d.depth),h=heading(d,o),cold=d.cool>0,[,work]=WORK(o.wb),wb=(o.over?'Over ':'')+F(o.wb),bev=d.diesel==='bev',dpm=n0(o.dpm)+' µg/m³',fast=Math.round(d.depth/2500*60);
 return{stops:{
  front:`A gold mine in Nevada. The steel tower is the headframe, and the wheels on top hold the ropes for the cage. The deepest level is ${n0(d.depth)} ft under your boots. The rock down there is ${F(o.rockT)}.`,
  dry:'Everybody starts here. Hang your tag, take a lamp and put on a self-rescuer. The law wants all three before you go underground.',
  collar:`The shaft. People ride in the cage, rock rides in the skip beside it, and the fresh air for the whole mine goes down the same hole.`,
  cage:`Ring the bell and the hoist operator takes you down. People may ride no faster than 2,500 ft a minute, so ${n0(d.depth)} ft takes ${fast} seconds at the very least. Watch the thermometer on the way.`,
  station:`${n0(d.depth)} ft down. The air here is ${F(b.db)} and no machine has touched it yet. The weight of the air above squeezed it on the way down, and squeezing air warms it.`,
  drift:'A tunnel like this is called a drift. Steel bolts pin the rock together and wire mesh catches what breaks loose. Fresh air is walking the same way you are.',
  auxfan:'Around the corner is a dead end, and a dead end gets no air by itself. This fan takes fresh air from the drift and pushes it down the tube. It hangs upwind of the corner so it does not breathe its own used air.',
  heading:st.fan?'The tube is blowing on the face, and the smoke comes back past you along the walls. That is the only way out of here for it.':'The last blast left this dead end full of smoke. Nobody goes in until it is clear. Start the fan and watch the far end.',
  face:`The working face. ${st.fan?'':'The fan is off, so the smoke has nowhere to go. '}Each blast moves this wall further in. The rock behind it has never been cooled by any air. It is ${F(o.rockT)}.`,
  refuge:'If the way out is blocked, you come in here and shut the door. The law wants one of these for anybody who cannot get out in an hour, close enough to reach in 30 minutes.',
  raise:'All the used air leaves through here. The big fan on the surface pulls it up a hole behind this wall. The ladders in that hole are the second way out, because one way out is never enough.',
  cooler:cold?'Back on the surface. Air comes in behind you, passes through cold spray and goes down the shaft. Walk with the air and watch the wet bulb drop.':`Back on the surface. This chamber could chill the air before it goes down, but this design has no cooling. The air goes in at ${F(o.wbs)} wet bulb, just as it is.`,
  plant:cold?`Ammonia chillers make the cold water for the sprays. They are making ${n0(o.tons)} tons now. Only cold water leaves this yard.`:'The chillers stand idle. This design sends the air down without cooling it.',
  crusher:'Rock from the skip gets broken up here. Breaking rock makes a fine dust with silica in it, and silica scars lungs for good.',
  fan:`The main fan sits on top of the raise you just saw and pulls on the whole mine. It moves ${n0(d.fan)} cfm. That is every breath anybody takes down there.`},
 things:{
  tag:{verb:st.tag?'Take your tag back':'Hang your tag on the board',title:'Tag board',text:st.tag?'Your number is on the underground side now. In this mine nobody fires a blast until every tag has come back.':'This board is the exact count of who is underground. The law keeps it up here on the surface, where a fire below cannot reach it.',read:['Underground now',String(CREW+(st.tag?1:0))]},
  lamp:{verb:st.lamp?'Hang the lamp back up':'Take a cap lamp',title:'Cap lamp',text:st.lamp?'It clips to your hard hat and lights whatever you look at. You can switch it off underground with the button on the right. Try it once. It is a kind of dark you have not seen before.':'There is no daylight down there and most of the mine has no lights. Everybody underground carries a lamp.'},
  rescuer:{verb:st.rescuer?'Hang the self-rescuer back up':'Put on a self-rescuer',title:'Self-rescuer',text:'A fire fills a mine with carbon monoxide, and you cannot smell it. This gives you one hour to get out or to reach a refuge. You wear it or carry it all shift.',read:['Lasts','1 hour']},
  down:{verb:'Ring for the way down',title:'Bell signals',text:'The hoist operator sits in another building and cannot see you, so bells do the talking. Every mine posts its own code. In every one of them the cage may not move on a single bell.',read:['Ride',n0(d.depth)+' ft down']},
  up:{verb:'Ring for the way up',title:'Bell signals',text:'The hoist operator cannot see you, so bells do the talking. The gate has to be shut before the cage moves.',read:['Ride',n0(d.depth)+' ft up']},
  squeeze:{verb:'Read the shaft thermometers',title:'Squeezed air',text:`Air at the bottom carries the weight of all the air above it. That squeeze warms it ${n0(d.depth*K.AUTO_DB)}°F on the way down, the way a bicycle pump gets warm. Its wet bulb climbs ${n0(o.comp)}°F. No heater, no engine, just depth.`,read:['Shaft bottom',`${F(b.db)} dry, ${F(b.wb)} wet`]},
  phone:{verb:'Pick up the phone',title:'Mine phone',text:'Radio does not get far in a tunnel, and it dies around a corner. So there is a phone at the station, and the cable along the wall leaks radio on purpose. A handset works anywhere near it.'},
  reader:{verb:'Look at the tag reader',title:'Tag reader',text:`It sees the tag on every person and machine that goes by. When a level is empty, the fan slows down.${st.tag?' It has just seen yours.':''}`,read:['On this level',st.tag?'You and the crew':'The crew']},
  probe:{verb:st.probe?'Pull the probe out':'Push a probe into the rock',title:'Rock temperature',text:st.probe?`Deep in the hole it is ${F(o.rockT)}. Every ${n0(1/K.GRAD)} ft further down adds another degree. That heat pushes into the drift day and night, and only the air takes it away.`:'Air has cooled the skin of this rock for years. Push the probe into the drill hole and see what is behind it.',read:st.probe?['In the rock',F(o.rockT)]:null},
  bolts:{verb:'Look at the bolts and mesh',title:'Bolts and mesh',text:'Each plate is the end of a steel bolt that goes feet deep into the rock. It pins the broken skin to the solid rock behind it. The mesh catches the small pieces in between. The gray coat is concrete, sprayed on.'},
  bar:{verb:['Tap the rock with the bar','Pry the loose rock down','Look at the scaling bar'][st.bar||0],title:'Sounding the rock',text:['Tap it and listen. Solid rock rings. Rock that has come loose sounds hollow.','That was a dull thud. This piece has come loose. Stand to the side, under bolts that hold, and use the long bar so it lands away from you.','Better on the floor than on you. A long bar keeps you out from under it. Bolts and mesh go up next.'][st.bar||0]},
  spot:{verb:'Read the spot cooler',title:'Spot cooler',text:'Chilled water from the surface runs through this coil and a fan blows the drift air across it. The air is cooled a second time, right before the tube takes it to the face.',read:['Cools the face by',n0(K.climb(d,o.wbs).spotF)+'°F']},
  auxctl:{verb:st.fan?'Stop the fan':'Start the fan',title:'Auxiliary fan',text:st.fan?`The tube fills and ${n0(h.q)} cfm comes out near the face. It hits the rock, turns around and pushes the smoke out. The air in this dead end changes every ${n0(h.sec)} seconds. You see it here sped up.`:'The tube hangs flat and nothing moves in there. When a fan like this quits, the crew comes out, or the air gets tested and tested again until it runs.',read:['Out of the tube',st.fan?n0(h.q)+' cfm':'0 cfm']},
  loader:{verb:st.loader?'Shut the loader off':'Start the loader',title:{t2:'Loader with an older diesel',t4:'Loader with a filtered diesel',bev:'Battery loader'}[d.diesel],text:bev?'No exhaust pipe and no soot. It also puts less than half the heat of a diesel into the air. The fan still has to run for the people, the rock heat and the blasting smoke.':`${st.loader?'Watch the soot meter by the face.':'Start it and watch the soot meter by the face.'} With the fan running it settles near ${dpm}. The limit over a shift is ${K.DPM_LIMIT}. NIOSH says to plan on 100 cfm of air for each hp, and this mine sends ${n0(o.per)}.`,read:['Air for each hp',n0(o.per)+' cfm']},
  engine:{verb:{t2:'Swap in a filtered diesel',t4:'Swap in a battery loader',bev:'Go back to the older diesel'}[d.diesel],title:'What is under the hood',text:{t2:'An older engine with nothing on the exhaust. More air thins the soot out, but it would take more air than any fan here can send.',t4:'A newer engine with a filter in the exhaust. About a tenth of the soot, with the same air. The cheapest place to stop soot is the tailpipe.',bev:'A battery pack and a motor. The soot is gone at the source, so the air only has to carry heat and dust.'}[d.diesel],read:['Soot at the face',bev?'None':dpm]},
  soot:{verb:'Read the soot monitor',title:'Soot monitor',text:'The legal test is a filter worn for a whole shift and sent to a lab. This one reads while you work, so the crew can send more air now instead of waiting for the lab.',read:['Limit over a shift',K.DPM_LIMIT+' µg/m³']},
  wet:{verb:'Spin the wet bulb thermometer',title:'Wet bulb',text:`One bulb wears a wet sock and dries off the way your skin does. When the air is already full of water, sweat stops cooling you, so miners go by this number. ${work}. The design limit is 82°F, work slows above 86 and stops above 90.`,read:['Wet bulb here',wb]},
  gold:{verb:'Look for the gold',title:'Where is the gold?',text:'You will not find it by eye. In this kind of rock the gold is in specks too small to see even with a microscope. Lab samples tell the crew which way to go. The dots of paint show where the next holes get drilled.'},
  valve:{verb:st.valve?'Shut the air valve':'Open the air valve',title:'Air for the refuge',text:st.valve?'Air hisses in and the room pushes back. Now air leaks out through every crack, so smoke cannot leak in.':'A pipe brings compressed air into this room. Open it and watch the strips over the door.'},
  rphone:{verb:'Pick up the refuge phone',title:'Phone to the surface',text:'This line has to work when the rest of the mine has no power. The rescue team needs to hear how many people are in here and who is hurt.'},
  shelf:{verb:'Look at the shelf',title:'What belongs in here',text:'The law lists it: an air line, a water line, hand tools, and something to seal the cracks. The walls cannot burn, and the room is big enough for everybody who works nearby.'},
  reg:{verb:st.reg?'Open the regulator':'Close the regulator',title:'Regulator',text:st.reg?'The blades are shut. The air goes to levels that need it more, and this one goes still.':'Air takes the easiest way out. These blades make this way harder or easier, so each level gets its share.',read:['Blades',st.reg?'Shut':'Open']},
  sprays:{verb:cold?'Shut the chillers down':`Start ${n0(TON)} tons of chillers`,title:'Bulk air cooler',text:cold?`Cold water falls through the air and the two touch, so there is no coil to plug up. It takes ${n0(o.cutF)}°F off the wet bulb here on the surface. That is what makes the face ${wb} wet bulb${o.wb>K.WB_LIMIT?', still over the 82°F limit':''}.`:`Without it the face is at ${wb} wet bulb. The design limit is 82°F.`,read:['Face wet bulb',wb]},
  chill:{verb:'Read the chiller',title:'Ammonia chiller',text:'Ammonia is a very good refrigerant and it is toxic, so here it stays on the surface and only cold water goes to the sprays. The tower next to it throws the heat away.',read:['Cooling now',`${n0(o.tons)} of ${n0(d.cool)} tons`]},
  gauge:{verb:'Read the pressure gauge',title:'Fan pressure',text:`The shaft, the drifts and the raise all push back on the air. It takes ${n1(o.press*(st.slow?.25:1))} in. of water to pull ${n0(d.fan*(st.slow?.5:1))} cfm through them.${st.slow?' Half the air needs only a quarter of the pull.':''}`,read:['Pull',n1(o.press*(st.slow?.25:1))+' in.']},
  slow:{verb:st.slow?'Bring the fan back to full speed':'Slow the fan to half speed',title:'Fan speed',text:st.slow?'Half the air, one eighth of the power. That is why it pays to slow a fan when nobody is on a level.':'It is shift change. The levels are empty and the fan is still running flat out. Slow it down and watch the power.',read:['Fan power',n0(o.kwFan/(st.slow?8:1))+' kW']},
  vod:{verb:d.vod?'Run the fan at one speed again':'Let the tags run the fan',title:'Ventilation on demand',text:d.vod?'Readers underground see where people and machines are, and the drive in this cabinet slows the fan when a level is empty. Three mines saved 21 to 30% of their electricity.':'The fan runs at one speed day and night, even for empty levels. Tag readers and a drive would let it follow the work.',read:['Fan power',n0(o.kwFan)+' kW']},
  dust:{verb:{none:'Turn on water sprays',spray:'Switch to a baghouse',bag:'Shut the dust control off'}[d.dust],title:'Crusher dust',text:{none:'Nothing catches the dust, and the operator breathes it all shift.',spray:'Water knocks most of the dust down before it gets into the air. The rest still floats.',bag:'A fan pulls the dust through cloth bags. What comes out of the stack is clean.'}[d.dust]+` MSHA’s 2024 limit is ${K.SIL_PEL} µg/m³, and testing starts at ${K.SIL_ACT}. A court has that rule on hold.`,read:['Silica here',n0(o.silica)+' µg/m³']}}}}

/* ---------- the place ---------- */
function make(d,o,act=()=>'',st={}){
 const L=layout(d),W=words(d,o,st),solids=[],doors=[],things=[],walls=[],box=(x0,x1,z0,z1,y0=0,y1=8)=>solids.push({box:[x0,x1,z0,z1],y:[y0,y1]});
 const thing=(id,room,at,o2={})=>{const w=W.things[id];if(w)things.push({id,room,name:w.title,verb:w.verb,at,use:()=>act(id),...o2})},low=(id,room,at,o2={})=>thing(id,room,[at[0],at[1]+LY,at[2]],{y:LY,from:'station',...o2});
 const wall=(x0,z0,x1,z1,o2={})=>walls.push([x0,z0,x1,z1,{h:10,...o2}]),cage=()=>st.cage&&st.cage(),shut=()=>{const l=cage();return l&&l.to!==null?'The cage is moving.':''};
 // The hole, the same at the top and the bottom: a plate from the edge to the cage, rails on it, and a gate that only opens for a cage.
 for(const y of [0,LY]){const r={y,h:8,t:.2,skin:'rail'};wall(CAGE[0]-.2,EDGE,CAGE[0]-.2,CAGE[3]+.2,r);wall(CAGE[1]+.2,EDGE,CAGE[1]+.2,CAGE[3]+.2,r);wall(CAGE[0]-.2,CAGE[3]+.2,CAGE[1]+.2,CAGE[3]+.2,r);wall(CAGE[0]-.2,GATE,CAGE[1]+.2,GATE,r);
  doors.push({id:y?'gate1':'gate0',name:'Shaft gate',at:[SX,GATE],along:'x',w:5.4,h:7.2,y,near:5.2,sec:.9,skin:'shaft',lock:shut})}
 for(const s of [-1,1])wall(SX+s*SR,EDGE,SX+s*(CAGE[1]-SX+.2),EDGE,{h:4,t:.2,skin:'rail'});for(const x of [SX-SR,SX+SR])wall(x,EDGE,x,SZ+SR,{h:4,t:.2,skin:'rail'});wall(SX-SR,SZ+SR,SX+SR,SZ+SR,{h:4,t:.2,skin:'rail'});
 // Surface: the lamp room, the collar house, the spray chamber, and buildings you only see from outside.
 const dry=[-144,-130,-70,-26];wall(dry[0],dry[2],dry[1],dry[2],{skin:'dry'});wall(dry[0],dry[3],dry[1],dry[3],{skin:'dry'});wall(dry[0],dry[2],dry[0],dry[3],{skin:'dry'});wall(dry[1],dry[2],dry[1],dry[3],{skin:'dry'});
 doors.push({id:'in',name:'Lamp room door',at:[-130,-62],along:'z',w:3.6,skin:'steel'},{id:'out',name:'Door to the shaft',at:[-137,-26],along:'x',w:3.6,skin:'steel'});
 box(-139,-135,-53,-39,0,1.6);                                                          // the bench down the middle
 const H=[-101,-67,12,48],hw={h:22,skin:'collar'};wall(H[0],H[2],-91,H[2],hw);wall(-77,H[2],H[1],H[2],hw);wall(H[0],H[2],H[0],H[3],hw);wall(H[1],H[2],H[1],H[3],hw);wall(H[0],H[3],H[1],H[3],hw);
 for(const x of [-96,-72])for(const z of [24,38])box(x-1,x+1,z-1,z+1,0,50);              // the feet of the headframe
 const C=[-152,-124,44,58],cw={h:14,skin:'cooler'};wall(C[0],C[2],C[1],C[2],cw);wall(C[0],C[3],C[1],C[3],cw);wall(C[0],C[2],C[0],C[3],{...cw,skin:'louver'});wall(C[1],C[2],C[1],C[3],cw);
 doors.push({id:'coolin',name:'Spray chamber door',at:[-149.4,44],along:'x',w:3.2,skin:'steel'},{id:'coolout',name:'Cold end door',at:[-127.6,44],along:'x',w:3.2,skin:'steel'});
 box(-49,-23,46,66,0,16);box(19,53,49,73,0,24);box(71,113,51,85,0,22);box(60,72,45.5,54.5,0,12);for(const [x,z] of [[122,60],[122,80],[138,70]])solids.push({at:[x,z],r:8,y:[0,22]});
 for(const z of [72,82])box(-149,-135,z-3,z+3,0,8);box(-124,-112,74,86,0,12);           // chillers and the tower
 solids.push({at:[112,32],r:7.4,y:[0,14]});box(96,104,33,39,0,7);box(-71,-61,37,46,0,9);
 for(let i=0;i<5;i++)box(-157,-149,-23+i*9,-16+i*9,0,5);
 // Underground: rock on both sides, the refuge wall with its door, the regulator, and the chain nobody steps over.
 walls.push(...sides());for(const s of [-1,1])wall(SX+s*(CAGE[1]-SX+.2),EDGE,SX+s*12.6,EDGE,{y:LY,h:12,skin:'rock'});
 wall(43.5,BULK,56.5,BULK,{y:LY,h:11,t:1,skin:'bulk'});doors.push({id:'refuge',name:'Refuge door',at:[50,BULK],along:'x',w:3.2,h:6.6,y:LY,sec:1,skin:'refuge'});
 wall(REG,23.5,REG,38.5,{y:LY,h:12,t:.8,skin:'reg'});
 const at=(x0,x1,z0,z1,y1=8)=>box(x0,x1,z0,z1,LY,LY+y1);at(7.4,22.6,STOP-.5,STOP+.1,4);at(-101.2,-100.6,3,17,4);
 for(const m of L.fleet){if(m.kind==='loader')at(m.x-3.6,m.x+3.6,m.z-13.6,m.z+13.2,7.4);else for(let i=-1;i<2;i++)solids.push({at:[m.x+Math.sin(m.turn)*i*(m.kind==='truck'?8.6:4),m.z+Math.cos(m.turn)*i*(m.kind==='truck'?8.6:4)],r:m.kind==='truck'?3.9:3,y:[LY,LY+8]})}
 at(9.5,17,21.6,48);at(43.9,45.7,28,45,1.7);at(54.3,56.1,31,45,1.7);
 // What you can use. `stand` is where your feet go.
 const E=(id,z)=>low(id,'heading',[mid('heading',z,1)-5.6,4.8,z],{stand:[mid('heading',z,1)-3.6,z+.4]});
 thing('tag','dry',[-143.4,5,-58],{stand:[-140.4,-58]});thing('lamp','dry',[-143.2,4.6,-46.5],{stand:[-140.8,-46.5]});thing('rescuer','dry',[-143.2,4.4,-35],{stand:[-140.4,-35]});
 thing('down','collar',[-80.5,4.7,30],{stand:[-83,30.6]});thing('up','station',[-80.5,LY+4.7,30],{y:LY,from:'station',stand:[-83,30.6],hide:()=>{const l=cage();return !l||l.at!==1}});   // the bell is only there when the cage is
 low('squeeze','station',[-95.8,5.2,20],{stand:[-92.8,19.2]});low('phone','station',[-72,4.8,20],{stand:[-75,19.4]});if(d.vod)low('reader','drift',[-57,8.6,mid('drift',-57)-5.6],{stand:[-57,mid('drift',-57)-1]});
 low('probe','drift',[-42,4.5,mid('drift',-42)+6.4],{stand:[-42,mid('drift',-42)+3.8]});low('bolts','drift',[-33,6.6,mid('drift',-33)-6.2],{stand:[-33,mid('drift',-33)-2.8],reach:6.6});low('bar','drift',[-23,8,mid('drift',-23)+5.8],{stand:[-23,mid('drift',-23)+1.4],reach:6.8});if(d.spot)low('spot','drift',[-50,5.2,mid('drift',-50)+5],{stand:[-50,mid('drift',-50)+1]});
 E('auxctl',-9);low('loader','heading',[13.6,5.2,-34],{stand:[11,-34]});low('engine','heading',[13.6,4.4,-20.5],{stand:[11,-20.5]});E('wet',-42);E('soot',-48.6);low('gold','heading',[16,5.2,-63],{stand:[14.6,-52.4],reach:12.5});
 low('shelf','refuge',[55.6,4.8,28],{stand:[52.8,28]});low('valve','refuge',[44.6,4.8,27],{stand:[47.4,27]});low('rphone','refuge',[50,4.8,46],{stand:[50,43.2]});low('reg','raise',[REG-.6,4.8,26.2],{stand:[95,27.2]});
 thing('sprays','cooler',[-131,4.8,44.6],{stand:[-131,47.6]});thing('chill','site',[-134.8,4.6,72],{stand:[-132,72]});thing('dust','site',[24.4,5,48.8],{stand:[24.4,45.8]});
 thing('gauge','site',[108.4,4.8,24.2],{stand:[107.4,21.2]});thing('slow','site',[100,4.8,33],{stand:[100,30]});thing('vod','site',[95.8,4.6,36],{stand:[93,36]});
 // Places in the order of the tour.
 const S=(id,name,x,z,look,y=0)=>({id,name,at:[x,z],y,look:y?[look[0],look[1]+LY,look[2]]:look,say:W.stops[id]}),dz=x=>mid('drift',x);
 const stops=[S('front','Mine yard',-108,-72,[-84,25,31]),S('dry','Lamp room',-133.2,-61,[-144,4.8,-55]),S('collar','Shaft collar',-84,15,[-84,5.2,31]),S('cage','The cage',-84,32.9,[-84,5.9,20]),
  S('station','Level station',-84,12.4,[-60,5.6,8.6],LY),S('drift','Main drift',-62,dz(-62)+1.9,[-24,6.6,8.4],LY),S('auxfan','Auxiliary fan',-53.4,dz(-53.4)+1.7,[-42,8.6,8],LY),S('heading','Dead end',13,2,[15,5.6,-60],LY),S('face','Working face',13.2,-45.2,[15.6,4.5,-62],LY),
  S('refuge','Refuge chamber',50.4,30.6,[47,4.6,46],LY),S('raise','Vent raise',88.4,29.4,[99,7.2,31.4],LY),
  S('cooler','Bulk air cooler',-148.4,50.4,[-130,5.6,51]),S('plant','Refrigeration plant',-129,66,[-144,5,77]),S('crusher','Crusher',27.6,39.4,[37.6,7.2,58]),S('fan','Main fan',98,14,[112,12,32])];
 const rooms=[{id:'site',name:'Mine yard',box:[-172,152,-102,114],y:0,h:60,out:true,map:false},{id:'yard',name:'Mine yard',box:[-160,140,-76,92],y:0,h:60,out:true},{id:'dry',name:'Lamp room',box:dry,h:10},{id:'collar',name:'Shaft collar',box:H,h:22},{id:'cooler',name:'Spray chamber',box:C,h:14},
  {id:'ride',name:'Shaft',box:[CAGE[0]-.1,CAGE[1]+.1,CAGE[2],CAGE[3]+.1],y:LY+10,h:-LY-11.6,deck:'level',map:false},{id:'station',name:'Level station',box:[-98,-70.6,-6,34.4],y:LY,h:17,deck:'level'},{id:'stub',name:'Old drift',box:[-124,-98,1,16],y:LY,h:11,deck:'level'},
  {id:'drift',name:'Main drift',box:[-70.6,92,0,38],y:LY,h:12,deck:'level'},{id:'heading',name:'Dead end',box:[6.6,23,FACE,4],y:LY,h:12.4,deck:'level'},{id:'bay',name:'Drill bay',box:[5.6,21,21,51],y:LY,h:12,deck:'level'},{id:'refuge',name:'Refuge chamber',box:[43.5,56.5,BULK,47],y:LY,h:10,deck:'level'},{id:'raise',name:'Vent raise',box:[84,REG,20,39],y:LY,h:12,deck:'level'}];
 const X0=SX-SR,X1=SX+SR,fl=(x0,x1,z0,z1,y,kind,deck)=>({box:[x0,x1,z0,z1],y,kind,deck}),floors=[fl(-172,X0,-102,114,0,'gravel','main'),fl(X1,152,-102,114,0,'gravel','main'),fl(X0,X1,-102,EDGE,0,'gravel','main'),fl(X0,X1,SZ+SR,114,0,'gravel','main'),fl(CAGE[0],CAGE[1],EDGE,CAGE[2],0,'steel','main'),
  fl(-126,118,-66,EDGE,LY,'muck','level'),fl(-66,118,EDGE,54,LY,'muck','level'),fl(CAGE[0],CAGE[1],EDGE,CAGE[2],LY,'steel','level')];
 return{eye:5.3,rooms,floors,walls,solids,doors,stops,things,lifts:[{id:'cage',name:'The cage',box:CAGE,sec:ride(d),stops:[{name:'Surface',y:0,deck:'main'},{name:`${n0(d.depth)} ft level`,y:LY,deck:'level'}]}],layout:L,words:W}}

/** Designs that change what stands in the way, for the test. */
const cases=()=>{const S=M.START.mine,run=(name,x,T=95,st)=>{const d={...S,...x};return[name,make(d,M.RUN.mine(d,T),()=>'',st)]};
 return[run('start',{}),run('good',M.GOOD_mine),run('deep, big fleet, spot cooler, tags',{depth:4000,hp:4000,fan:600000,cfmhp:200,diesel:'bev',cool:8000,spot:true,vod:true,dust:'spray'}),run('shallow and small',{depth:1000,hp:1000,fan:100000,cfmhp:50},40,{fan:true,tag:true,bar:2})]};
const api={make,layout,words,fall,cases,airAt,windAt,person,TUBE,COOL,shaftAir,deep,heading,warmed,gap,mid,sides,WORK,CREW,TON,TUN,LY,SX,SZ,SR,CAGE,GATE,EDGE,FACE,STOP,BULK,REG,HEAD,ride};
if(node)module.exports=api;else (window.InsideWorlds=window.InsideWorlds||{}).mine=api;
})();
