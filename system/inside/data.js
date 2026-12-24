/* Inside the data center, the last part: which rooms see which, what happens when something is used, and what the meters read.
   The rooms themselves are in data.hall.js, data.rooms.js and data.yard.js; where everything stands and every word is in data.world.js. */
(function(){
'use strict';
const In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.data;if(!In||!W)return;
const n0=v=>Math.round(v).toLocaleString('en-US'),deg=v=>Math.round(v)+'°F',HF=W.HF,FS=()=>window.FrostSound;
const SIGHT=In.dataSight||{tools:[],again(){},leave(){},meters:()=>[]},FLIP={tile:'moveTile',gap:'moveGap',server:'moveServer',handler:'moveCrah',cabinet:'moveCabinet'},KEY={handler:'crah'};

/* ---------- the power failure drill ---------- */
/** Seconds since the street power went, and what changes then. The seconds come from the makers and the code: batteries at once, engines within 10 seconds, compressors in about a minute. */
const STEPS=bat=>bat?[[0,'Street power is gone. The battery yard has the whole building. Nothing stopped.','warn'],[8,'The lights stayed on and the fans never slowed. That is what this choice buys.','ok']]
 :[[0,'Street power is gone. Batteries carry the servers. The room fans and pumps have stopped.','warn'],[10,'The generators have the building. Fans and pumps start again.','ok'],[64,'About a minute in, the chiller compressors start again. The cooling is back.','ok']];
const mix=(a,b,t)=>a+(b-a)*t;
function endDrill(N,say){const s=N.st;s.drill=null;s.step=-1;s.still=false;s.dim=1;In.parts.dim(1);N.note(say||'');In.refresh()}
function drill(N){const s=N.st;if(s.drill!=null)return endDrill(N);s.drill=0;s.step=-1;s.rest=0;N.wake()}
/** The first 12 seconds run at true speed. After that the clock runs six times as fast, so the wait for the compressors is short. */
function clock(N,dt){
 const s=N.st;if(s.drill==null){if(s.rest>0&&(s.rest-=dt)<=0)N.note('');return s.rest>0}
 const bat=N.d.backup==='batt',L=STEPS(bat);s.drill+=dt*(s.drill<12?1:s.drill<L.at(-1)[0]?6:1);const want=!bat&&s.drill<10?.1:1;s.still=!bat&&s.drill<10;s.dim=N.calm()?want:mix(s.dim??1,want,1-Math.exp(-dt*(want<1?16:5)));In.parts.dim(s.dim);
 let i=L.length-1;while(i>0&&s.drill<L[i][0])i--;if(i!==s.step){s.step=i;N.note(L[i][1],L[i][2]);FS()?.[i?'good':'bad']?.();In.refresh()}
 if(s.drill>L.at(-1)[0]+9){endDrill(N,'Drill over. Street power is back.');s.rest=5}return true}

In.add('data',{...In.dataShow,
 name:'data center',start:'front',from:{at:[-54,88],look:[-31,9,48],y:0},into:'lobby',sound:'data',far:240,state:{},
 why:d=>d.scale&&d.scale!=='hall'?'Pick the data hall size to walk inside.':'',
 door:()=>({x:733,y:6,z:9,yaw:.04,tilt:.09,dist:26}),above:e=>({x:765+e.x,y:e.y,z:-40+e.z,yaw:e.yaw,tilt:.42,dist:34}),
 world:(d,o,act,st)=>W.make(d,o,act,st),zones:In.dataZones||{},
 // A room behind a shut door is not drawn. The control room looks into the hall through its window, and the lobby is glass.
 sees:{site:['site','lobby','coolyard','genyard','home'],land:['site','home','coolyard','genyard'],genyard:['genyard','site','power:gen'],coolyard:['coolyard','site','plant:yard','home'],lobby:['lobby','site','plant:plant'],trap:['lobby','site'],ramp:['lobby','hall:hall','aisles:hall','control:control'],
  hall:['hall','aisles','air','control','lobby:hall'],control:['control','hall','aisles','air','lobby:control','battery:battery'],battery:['battery','control:battery','power:power'],power:['power','battery:power','genyard:gen','site:gen'],plant:['plant','lobby:plant','coolyard:yard','site:yard']},
 /** Parts of the view from above that you can go and stand beside. */
 parts:{chiller:'plant',tower:'yard',crah:'crah',racks:'cold',aisle:'hot',floor:'cold',headers:'plant',cdu:'cold',probe:'cold',ups:'battery',gen:'generator',wall:'yard'},
 shine:(N,r)=>!!r&&(r.id==='hall'||r.id==='lobby'||r.id==='trap'||r.id==='plant'||r.id==='power'||r.id==='battery'),
 act(id,N){
  const st=N.st;if(FLIP[id]){const k=KEY[id]||id;st[k]=!st[k];N[FLIP[id]]?.(st[k]?1:0);return}
  if(id==='wrap')return void N.design({wrap:!N.d.wrap});if(id==='quiet')return void N.design({quiet:!N.d.quiet});if(id==='wall')return void N.design({wall:!N.d.wall});
  if(id==='crahoff')st.crahoff=!st.crahoff;if(id==='pump')st.pump=!st.pump;if(id==='gen')st.test=!st.test;if(id==='monitor')st.alarm=!st.alarm;if(id==='drill')drill(N);if(id==='porch')N.night(!st.night)},
 tick:clock,leave(N){SIGHT.leave(N);In.parts.dim(1)},again:N=>SIGHT.again(N),enter(N,r){if(r&&r.id!=='hall')SIGHT.leave(N)},
 meters(N,e,room){
  if(!room)return[];const s=N.st,t=W.airAt(N.d,N.o,e.x,room.id==='hall'?HF+4:3,e.z,room),out=[];if(room.out){out.push(['Outside',deg(N.o.T??N.T)]);if(room.id==='land')out.push(['From the machines',n0(Math.hypot(e.x-W.YARD[0],e.z-W.YARD[1]))+' ft'])}else if(t!==null)out.push(['Air here',deg(t),t>N.o.inlet+4?'warm':t<=N.o.inlet?'cold':'']);out.push(...SIGHT.meters(N));if(s.drill!=null)out.push(['Power out for',n0(s.drill)+' s','warm']);return out},
 /** The sound outdoors, with the two limits the page checks: 45 dBA at a home and 55 at a lot line. */
 bar(N,e,room){if(!room||!room.out)return null;const v=W.loud(N.d,N.o,e.x,e.z,W.running(N.d,N.st));return{label:'Plant sound here',value:v,unit:'dBA',min:30,max:85,marks:[[45,'Home'],[55,'Lot line']],tone:v<=45?'good':v<=55?'ok':'loud',say:v<=45&&!N.st.night?'Soft, '+W.like(v):W.like(v)[0].toUpperCase()+W.like(v).slice(1)}},
 loud:(N,e,room)=>!room?null:room.out?W.loud(N.d,N.o,e.x,e.z,W.running(N.d,N.st)):{hall:74,plant:80,ramp:60,power:64,battery:55}[room.id]||44,
 light:(N,room)=>{const k=N.st.dim??1;if(!room||room.out)return{};const b={control:{key:['#dfeaf2',.45],env:.7,lamp:.8},lobby:{key:['#fff4e2',1],env:1},hall:{key:['#f2f8ff',1.15],env:1,reach:26},plant:{key:['#f4f7f2',1.05],env:.95}}[room.id]||{};const key=b.key||['#f3f8ff',1.1];return{...b,key:[key[0],key[1]*k],env:(b.env||.95)*(.25+.75*k),hemi:['#e8f0f6','#6d757b',.28*(.3+.7*k)]}},
 tools:[...SIGHT.tools,{id:'night',when:N=>!!N.room&&!!N.room.out,name:N=>N.st.night?'Make it day':'Make it night',on:N=>!!N.st.night,press(N){N.night(!N.st.night)}},{id:'weather',when:N=>!!N.room&&(!!N.room.out||N.room.id==='plant'),name:N=>`Weather: ${deg(N.o.T??N.T)}`,on:()=>false,press(N){const C=window.SystemModel.climate(N.d.climate),L=[C.hot,60,Math.min(28,C.cold)].map(Math.round),T=N.o.T??N.T;N.weather(L[(L.reduce((b,t,i)=>Math.abs(t-T)<Math.abs(L[b]-T)?i:b,0)+1)%3])}},{id:'sound',name:()=>FS()&&!FS().muted?'Sound on':'Sound off',on:()=>!!FS()&&!FS().muted,press(){FS()?.setMuted(!FS().muted)}}]});
})();
