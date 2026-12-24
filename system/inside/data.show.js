/* Inside the data center: the picture for each chapter of Go deeper, and what "Try it" offers in here.
   How a picture is described is in show.js. The numbers come from the model or from the chapter being read. */
(function(){
'use strict';
const In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.data,M=window.SystemModel;if(!In||!W||!M)return;
const n0=v=>Math.round(v).toLocaleString('en-US'),[YX,YZ]=W.YARD,[DX,DZ]=W.DIR,GOOD='#5fe0a0',WARN='#ffc759',BAD='#ff7f63',COC=M.COC||4;
const tone=(v,a,b)=>v<=a?'good':v<=b?'warn':'bad',run=(d,T)=>M.RUN.data(d,T),wet=d=>d.reject==='tower',Cap=s=>s[0].toUpperCase()+s.slice(1);
const NAMES={tower:'cooling towers',dry:'dry air coolers',adia:'dry coolers with spray',ground:'wells in the ground',river:'river water'};

/** Look back at the plant from above and beyond the nearest home, so both are in the picture. */
function over(ft,side=.35){const b=190+.24*ft,h=130+.24*ft,m=ft*.45;return{at:[YX+DX*(ft+b)+DZ*b*side,h,YZ+DZ*(ft+b)-DX*b*side],look:[YX+DX*m,0,YZ+DZ*m],fov:46,reach:Math.min(420,170+ft*.3)}}
/** Rings where the distance doubles: 100 feet, 200, 400 and on. Each one is 6 dBA quieter than the last. */
function sound(N){
 const at=r=>W.loud(N.d,N.o,YX+DX*r,YZ+DZ*r,W.running(N.d,N.st)),L=W.layout(N.d,N.o),list=[],marks=[];for(let r=100;r<=Math.max(400,L.ft*1.05);r*=2){const v=at(r);list.push({r,color:v>55?BAD:v>45?WARN:GOOD});const a=.42,x=YX+(DX*Math.cos(a)-DZ*Math.sin(a))*r,z=YZ+(DZ*Math.cos(a)+DX*Math.sin(a))*r;marks.push({at:[x,.6,z],text:n0(v)+' dBA',more:n0(r)+' feet',tone:v>55?'bad':v>45?'warn':'good'})}
 return{rings:{at:[YX,YZ],list,wave:1,edge:Math.max(420,L.ft*1.1)},marks}}
const home=(N,more)=>{const L=W.layout(N.d,N.o),v=N.o.dbaHome;return{at:[L.home[0],15,L.home[1]+18],text:'Nearest home: '+n0(v)+' dBA',more:more||n0(L.ft)+' feet from the machines',tone:tone(v,45,55)}};
const plantMark=N=>({at:[YX,16,YZ],text:'The machines',more:Cap(NAMES[N.d.reject])});

/** The tower yard with its water written on it. */
function water(N){
 const o=N.o,L=W.layout(N.d,o),t=L.yard[Math.min(1,L.yard.length-1)],g=o.water;return[t&&{at:[t.x,12.6*t.s,t.z],text:`Into the air: ${n0(g*(COC-1)/COC)} gallons an hour`,more:N.st.vapor?'Water vapor. Drawn here, because you cannot see it on a warm day.':'As water vapor'},
  {at:[-107.4,4.1,42.4],text:`In through the meter: ${n0(g)} gallons an hour`,more:'It makes up for what leaves'},t&&{at:[t.x+4*t.s,.8,t.z+6*t.s],text:`Down the drain: ${n0(g/COC)} gallons an hour`,more:'It carries the minerals away'}]}
const YARD={at:[-172,38,82],look:[-112,7,8],fov:46,reach:90},GENS={at:[176,40,52],look:[118,9,-10],fov:44,reach:90},PACKS={at:[176,30,92],look:[120,5,34],fov:44,reach:90};

const SHOW={
 noise(N,tab){
  if(tab==='worry'||tab==='law'||tab==='ask'){const L=W.layout(N.d,N.o);return{stop:'lot',night:true,shot:{at:[L.lot[0]-DX*34+9,6.2,L.lot[1]+DZ*34],look:[YX+6,16,0],fov:52,reach:120},marks:[{at:[L.lot[0]+2,5.8,L.lot[1]-1],text:n0(N.o.dbaLot)+' dBA at the lot line',more:Cap(W.like(N.o.dbaLot)),tone:tone(N.o.dbaLot,55,60)}],say:`Night at the lot line, ${n0(L.ft/2)} feet from the machines.`}}
  const fix=tab==='good'?{wall:true,quiet:true}:null,L=W.layout(N.d,N.o),s=sound(N),near=s.marks.map(m=>m.text+' at '+m.more).join(', ');if(fix)s.marks.push({at:[YX,16,46],text:'Sound wall and quiet fans',more:N.own&&N.own.d.wall&&N.own.d.quiet?'Your design has both':'Shown here. Your design keeps its own.',tone:'good'});
  return{stop:'lot',peek:fix,shot:over(L.ft),rings:s.rings,marks:[...s.marks,home(N,fix&&N.own?`${n0(N.own.o.dbaHome)} dBA in your design`:'')],say:`Rings around the machines from above. ${near}. The nearest home hears ${n0(N.o.dbaHome)} dBA.`}},
 hum(N,tab){
  const L=W.layout(N.d,N.o),y=L.yard[0];
  if(tab==='science'||tab==='limits')return{stop:'yard',peek:{wall:true},st:{waves:true},shot:{at:[-262,72,178],look:[-142,16,44],fov:46,reach:110},marks:[{at:[-112,44,128],text:'A low hum: 63 hertz',more:'Its waves are 18 feet long and bend over the wall. The wall takes off about 8 dB.',tone:'bad'},{at:[-206,34,-8],text:'A hiss: 1,000 hertz',more:'Its waves are 1 foot long. The same wall takes off about 17 dB.',tone:'good'},{at:[-126,16,49],text:'Sound wall'}],say:'Two sounds leave the yard, drawn slowed down. The long waves of the hum bend over the sound wall. The short waves of the hiss mostly stop there.'};
  if(tab==='good')return{stop:'yard',peek:{quiet:true},shot:YARD,marks:[{at:[y?y.x:-112,13.5,y?y.z:0],text:'Big fans that turn slowly',more:N.o.hum?'The low hum check still fails':'The low hum check passes',tone:N.o.hum?'bad':'good'}],say:'The cooling yard with quiet fans.'};
  if(tab==='try')return{stop:'yard',shot:YARD,marks:[{at:[y?y.x:-112,13.5,y?y.z:0],text:Cap(NAMES[N.d.reject]),more:N.o.hum?'The low hum check fails':'The low hum check passes',tone:N.o.hum?'bad':'good'}]};
  return{stop:'home',night:true,shot:{at:[L.home[0]+13,6,L.home[1]+15],look:[YX+20,14,0],fov:52,reach:120},marks:[plantMark(N),{at:[L.home[0]-6.4,5.8,L.home[1]-.4],text:n0(N.o.dbaHome)+' dBA on the porch',more:N.o.hum?'dBA leaves out most of a low hum':undefined,tone:tone(N.o.dbaHome,45,55)}],say:'Night on the porch of the nearest home, looking toward the machines.'}},
 site(N,tab){
  const fix=tab==='good'?{site:'far'}:null,L=W.layout(N.d,N.o),s=sound(N);return{stop:'home',peek:fix,shot:over(L.ft,.55),rings:s.rings,marks:[...s.marks.slice(-3),home(N,fix?'Shown at 2,000 feet':'')],say:`The nearest home stands ${n0(L.ft)} feet from the machines and hears ${n0(N.o.dbaHome)} dBA.`}},
 water(N,tab){
  const d=N.own?N.own.d:N.d;
  if(tab==='good'){const k=N.o.kw-run({...N.d,reject:'tower'},N.T).kw;return{stop:'yard',peek:{reject:'dry'},shot:YARD,marks:[{at:[-108,9,0],text:'Dry air coolers: no water used here',more:`${k>=0?n0(k)+' kW more':n0(-k)+' kW less'} electricity right now than cooling towers`,tone:'good'}],say:'The same yard with dry air coolers. No water is used on this site.'}}
  if(tab==='try'&&!wet(N.d))return{stop:'yard',shot:YARD,marks:[{at:[-108,9,0],text:Cap(NAMES[N.d.reject]),more:N.o.water>.5?n0(N.o.water)+' gallons an hour':'No water used here',tone:N.o.water>.5?'warn':'good'}]};
  const fix=wet(d)?null:{reject:'tower'},far=tab==='science'||tab==='limits'||tab==='try';
  return{stop:'yard',peek:fix,st:far?{vapor:true}:{},shot:far?YARD:{at:[-102.6,5.6,47.4],look:[-108.4,3.6,41.6],fov:50,reach:60},marks:far?water(N):[{at:[-107.4,4.2,42.4],text:n0(N.o.water)+' gallons an hour',more:fix?'Shown with cooling towers. Your design has '+NAMES[d.reject]+'.':'The meter on the city main'}],say:`Cooling towers use ${n0(N.o.water)} gallons an hour right now. Three quarters goes into the air and the rest down the drain.`}},
 drywet(N,tab){
  const d=N.own?N.own.d:N.d,o=N.o,L=['tower','dry','adia'].map(r=>{const q=run({...d,reject:r},N.T);return`${Cap(NAMES[r])}: ${n0(q.water)} gallons an hour and ${n0(q.kw)} kilowatts`});
  if(tab==='good')return{stop:'front',peek:{liquid:true},shot:{at:[84,34,128],look:[4,4,60],fov:46,reach:100},marks:[{at:[5,9,66],text:'Coolers for the warm water from the chips',more:'Outdoor air and fans do this. No water is used up.',tone:'good'}],say:'With liquid cooling, warm water from the chips goes to four coolers by the front walk.'};
  return{stop:'yard',peek:tab==='science'?{reject:'dry'}:null,shot:YARD,marks:[{at:[-110,wet(N.d)?13:9.5,-2],text:Cap(NAMES[N.d.reject]),more:`${n0(o.water)} gallons an hour and ${n0(o.kw)} kW right now`}],say:L.join('. ')+'.'}},
 air(N,tab){
  if(tab==='good')return{stop:'generator',peek:{backup:'diesel4'},st:{test:true},shot:GENS,marks:[{at:[123.4,18,-10],text:'A Tier 4 engine on test',more:'About 85 percent less soot than the older Tier 2',tone:'good'}],say:'The generator yard with cleaner engines. The exhaust of the one on test is hard to see.'};
  if(tab==='try')return{stop:'generator',st:{test:true},shot:GENS,marks:[{at:[118,14,-10],text:N.d.backup==='batt'?'Batteries. No exhaust.':N.d.backup==='diesel4'?'Cleaner diesel on test':'Older diesel on test',tone:N.d.backup==='diesel2'?'warn':'good'}]};
  const L=W.layout(N.d,N.o),d=N.own?N.own.d:N.d,still=tab==='science'||tab==='limits';return{stop:'generator',peek:d.backup==='batt'?{backup:'diesel2'}:null,st:still?{test:'all',calmair:true}:{test:true},shot:still?{at:[212,58,96],look:[114,10,0],fov:46,reach:130}:GENS,marks:still?[{at:[126,20,12],text:'No wind: the exhaust stays low and close',more:'All three engines running',tone:'bad'}]:[{at:[123.4,18,-10],text:'One engine on test',more:`${n0(Math.hypot(L.home[0]-116,L.home[1]+10))} feet from the nearest home`,tone:'warn'}],say:still?'Three diesel generators running with no wind. The exhaust stays close to the ground.':'One diesel generator running on test, with its exhaust drifting off.'}},
 fire(N,tab){
  const d=N.own?N.own.d:N.d,st=d.store>0?null:{store:4};if(tab==='worry'||tab==='law'||tab==='ask')return{stop:'battery'};
  if(tab==='good')return{stop:'generator',peek:st,shot:PACKS,marks:[{at:[117,10.4,34],text:'Outside, each in its own container',more:st?'Shown with 4 hours of battery':'',tone:'good'},{at:[104,3,50],text:'A clear way in for the fire crew',tone:'good'}],say:'Four battery containers stand outside, apart from the building.'};
  const L=W.layout(N.d,N.o),c=[122.5,34],r=Math.hypot(L.home[0]-c[0],L.home[1]+4-c[1]),mine=tab==='try';
  return{stop:'generator',peek:mine?null:st,shot:{at:[c[0]+250,250,c[1]+330],look:[c[0]-70,0,c[1]+66],fov:48,reach:300},rings:{at:c,list:[{r:330,color:BAD}],wave:0},marks:[{at:[c[0],10,c[1]],text:'Battery containers',more:!N.d.store?'None in this design':st&&!mine?'Shown with 4 hours. Your design has none.':N.d.store+' hours of the load'},{at:[c[0]+233,.6,c[1]+233],text:'330 feet',more:'If one burns, keep people this far back',tone:'bad'},{at:[L.home[0],15,L.home[1]+18],text:`Nearest home: ${n0(r)} feet from the batteries`,tone:r<330?'bad':'good'}],say:`A ring 330 feet around the battery containers. The nearest home is ${n0(r)} feet away.`}},
 grid(N,tab){
  const s=N.st.drill,bat=N.d.backup==='batt',d=N.own?N.own.d:N.d;
  if(tab==='science')return{stop:'power',st:N.reading==='grid science'?{drill:s}:{drill:0,step:-1},marks:[{at:[54.2,7.8,-17.9],text:s==null?'Main breaker: closed':bat?'Running on batteries':s<10?'Main breaker: open':'Running on the generators',more:s==null?'Street power feeds the building':'The street lost power, so the building left the grid',tone:s==null?'good':s<10&&!bat?'bad':'warn'}],say:'Street power fails. The main breaker opens and the building goes to its own power.'};
  if(tab==='good'){const h=d.store||4;return{stop:'generator',peek:d.store>0?null:{store:4},shot:PACKS,marks:[{at:[117,10.4,34],text:`Batteries for ${h} hours of the load`,more:d.store>0?'They can carry the building while the grid is short':'Shown here. Your design has none.',tone:'good'}],say:`Battery containers that can carry the load for ${h} hours.`}}
  if(tab==='try')return{stop:'generator',shot:PACKS,marks:[{at:[117,10.4,34],text:N.d.store?`Batteries for ${N.d.store} hours of the load`:'No batteries',tone:N.d.store?'good':'warn'}]};
  return{stop:'control'}},
 bills:N=>({stop:'substation',shot:{at:[172,24,34],look:[136,6,-10],fov:46,reach:80},marks:[{at:[138,10.6,-10],text:n0(N.o.kw)+' kW right now',more:'Everything the building uses comes through here'}],say:`Three transformers bring in ${n0(N.o.kw)} kilowatts.`}),
 refrigerant(N,tab){const c=N.walk.place.thing.chiller;return tab==='good'?{stop:'plant',shot:{at:[-55,6.2,34.4],look:[-46.4,5.6,38.4],fov:50,reach:30},marks:[{at:[-46.6,6.2,38],text:'Leak alarm',more:'A horn sounds, lights flash and an exhaust fan clears the air',tone:'good'}],say:'The refrigerant monitor by the door of the plant room.'}:{stop:c?'plant':'yard',marks:c?[{at:[c.at[0]-3.4,5.6,c.at[2]-2.4],text:'The refrigerant stays inside this machine',more:'Only water leaves it'}]:[]}},
 heat(N,tab){const o=N.o,L=W.layout(N.d,o),y=L.yard[Math.min(1,L.yard.length-1)];return{stop:'yard',peek:tab==='good'?{reuse:'school'}:null,shot:YARD,marks:[{at:[y?y.x:-110,14,y?y.z:0],text:`${n0(o.rejBtu/3412)} kW of heat leaves here`,more:tab==='good'?`${n0(o.erf*100)} percent of the energy is used again, at the school`:'Nearly all the electricity turns into heat',tone:tab==='good'?'good':''}],say:`${n0(o.rejBtu/3412)} kilowatts of heat leave through this yard.`}},
 who:N=>({stop:'front',shot:{at:[-170,120,250],look:[4,0,0],fov:46,reach:260},marks:[{at:[YX,14,0],text:'Cooling yard'},{at:[0,22,0],text:'Data hall',more:n0(N.d.it)+' kW of computers'},{at:[72,22,0],text:'Power and batteries'},{at:[118,14,-10],text:N.d.backup==='batt'?'Backup batteries':'Generators'},{at:[-32,13,50],text:'Front door'}],say:'The whole site from above.'}),
 jobs:()=>({stop:'hall'}),
 trust(N,tab){if(tab!=='good'&&tab!=='try')return{stop:'control'};const s=sound(N),L=W.layout(N.d,N.o);return{stop:'lot',shot:over(L.ft),rings:s.rings,marks:[...s.marks.slice(-3),home(N)],say:`The nearest home hears ${n0(N.o.dbaHome)} dBA.`}}
};

const dba=N=>[['At the nearest home',n0(N.o.dbaHome)+' dBA',tone(N.o.dbaHome,45,55)],['At the lot line',n0(N.o.dbaLot)+' dBA',tone(N.o.dbaLot,55,60)]],use=N=>[['Water used here',n0(N.o.water)+' gallons an hour'],['Electricity',n0(N.o.kw)+' kW']];
const tries={
 noise:{ids:['site','quiet','wall','reject'],text:'Move the nearest home. Then add quiet fans and the sound wall, and watch the numbers on the ground.',read:dba},
 site:{ids:['site','wall','quiet'],text:'Move the nearest home and see when the numbers turn green with no wall and no quiet fans.',read:dba},
 hum:{ids:['reject','quiet','wall'],text:'Pick dry air coolers and read the low hum check. Then turn on quiet fans.',read:N=>[['Low hum check',N.o.hum?'Fails':'Passes',N.o.hum?'bad':'good'],...dba(N)]},
 trust:{ids:['quiet','wall','site'],text:'Turn quiet fans on and off. If the plan promised them and nobody installed them, a reading after opening is how the town finds out.',read:dba},
 water:{ids:['reject','rain'],text:'Switch between cooling towers and dry air coolers. One number goes down and the other goes up.',read:use},
 drywet:{ids:['reject','liquid'],text:'Compare the towers, the dry coolers and the spray. Then turn on liquid cooling and compare again.',read:use},
 air:{ids:['backup','store'],text:'Switch from older diesel to cleaner diesel, then to batteries only, and watch the exhaust.',read:N=>[['Nitrogen oxides from test hours',n0((N.o.noxKg||0)*2.205)+' lb a year'],['Soot from test hours',n0((N.o.pmKg||0)*2.205)+' lb a year']]},
 fire:{ids:['store','backup'],text:'Add 4, 8, then 12 hours of battery and watch the yard. Then set backup power to batteries only.',read:N=>{const L=W.layout(N.d,N.o),r=Math.hypot(L.home[0]-122.5,L.home[1]-30);return[['Nearest home from the batteries',n0(r)+' feet',r<330?'bad':'good']]}},
 grid:{ids:['store'],text:'Set the battery to 4 hours, then 12. That is about how long the building could run without pulling from the grid.',read:N=>[['Battery',N.d.store?N.d.store+' hours of the load':'None']]},
 bills:{ids:['it'],text:'Raise the computing load and read what one year of electricity costs.',read:N=>[['Electricity right now',n0(N.o.kw)+' kW'],['Electricity for one year','$'+n0(M.annual('data',N.d).cost)]]},
 refrigerant:{ids:['liquid','n'],text:'Turn on liquid cooling and see how much heat skips the chillers.',read:N=>[['Through the chillers',n0(N.o.tons)+' tons'],['Straight from the chips to outdoor coolers',n0(N.o.liqTons)+' tons']]},
 heat:{ids:['reuse','liquid'],text:'Send the waste heat to the school, then to homes, and watch how much of the energy gets used twice.',read:N=>[['Used a second time',n0(N.o.erf*100)+' percent']]},
 jobs:{ids:['it','n'],text:'Raise the computing load and add chillers to match. Somebody installs every one of them and keeps it running.',read:N=>[['Cooling needed',n0(N.o.tons)+' tons'],['Cooling installed',n0(N.o.cap)+' tons',N.o.cap>=N.o.tons?'good':'bad']]},
 who:{ids:['it'],text:'Raise the computing load and see what the building asks for.',read:N=>[['Electricity right now',n0(N.o.kw)+' kW'],...dba(N).slice(0,1)]}
};
In.dataShow={deeper:{front:'overview',hall:'hall',cold:'racks',plant:['chillers','heatreuse'],control:'control',battery:'batteries',substation:'substation',generator:'generators',yard:['water','tower','drycoolers'],lot:'fence',home:'home'},run,tries,
 show(N,q){const f=SHOW[q.key];if(!f)return null;const s=f(N,q.tab);N.reading=q.key+' '+q.tab;return s}};
})();
