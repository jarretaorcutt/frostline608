/* Inside the hospital, the last part: which rooms see which, what happens when something is used, and what the meters read.
   Where everything stands and every word is in hospital.world.js. The rooms are drawn in the other hospital files. */
(function(){
'use strict';
const In=window.Inside,H=In&&In.hosp,W=window.InsideWorlds&&window.InsideWorlds.hospital;if(!In||!H||!W)return;
const n0=v=>Math.round(v).toLocaleString('en-US'),deg=v=>Math.round(v)+'°F',FS=()=>window.FrostSound,LIM=W.LIM;
const car=()=>{const n=In.now;return n&&n.walk&&n.walk.place.lift.car||null};
/* Switches a visitor flips, and design choices they change for real. */
const FLIP={pencil:'pencil',smoke:'smoke',under:'under',gown:'gown',grille:'grille',count:'beam',sink:'sink',lines:'lines',lamp:'lamp',ret:'ret',tissue:'tissue',pull:'pull',fan:'fanoff',tape:'tape',box:'box',stat:'stat',pan:'dye'},
 SET={panel:d=>({pAii:d.pAii==='neg'?'pos':'neg'}),pepanel:d=>({pPe:d.pPe==='pos'?'neu':'pos'}),hepa:d=>({peh:!d.peh}),orpress:d=>({pOr:d.pOr==='pos'?'neu':'pos'}),night:d=>({setback:!d.setback}),damper:d=>({oa:W.next(W.DOSE,W.DOSE.includes(d.oa)?d.oa:100)}),vapor:d=>({hum:!d.hum}),last:d=>({filt:W.next(W.GRADE,d.filt)})};

/** The power failure test. Lights go out, the monitors run on batteries, and ten seconds later the generators carry what matters. */
function drill(N){
 if(N.st.dark||N.st.drill)return;N.st.drill=1;const st=N.st,set=(dim,keep,dark)=>{st.dim=dim;st.keep=keep;st.dark=dark;H.dim(dim,keep);In.refresh()};let t=0,step=0,sec=-1;
 N.jobs.add(dt=>{if(In.now!==N)return false;t+=dt;
  if(step===0){step=1;set(.02,.02,true);N.note('The power is out. The generators are starting.','bad');FS()?.bad?.()}
  if(step===1&&t<10&&Math.floor(t)!==sec){sec=Math.floor(t);N.note(`The power is out. The generators are starting. ${10-sec}`,'bad')}
  if(step===1&&t>=10){step=2;set(.02,1,true);N.note('Ten seconds. Exit lights, monitors and outlets with red covers are back.','good');FS()?.good?.()}
  if(step===2&&t>=15){step=3;st.dark=false;In.refresh();N.note('Next come the isolation room fans. They wait a moment so the generator is not hit with everything at once.','good')}
  if(step===3&&t>=22){step=4;set(1,1,false);st.drill=0;N.note('Power from the street is back. The test is over.','good')}
  if(step===4&&t>=27){N.note('');return false}})}

/** Turn the outdoor thermometer: the same number as the slider under the outside view, so everything the model works out follows. */
function season(N){if(window.Frostline?.S.call)return N.note('The weather is fixed during a service call.');N.weather(N.T>50?10:95);FS()?.click?.()}

// When a room is built, its plain parts are pooled so the room is few draws.
for(const q of Object.values(H.zones)){const make=q.make;q.make=function*(z,...a){make(z,...a);yield;H.pool(z.g)}}
/** With the respirator on you see the top of it at the bottom of your view, as you do for real. */
function respirator(N){let m=N.mask;if(!m){m=N.mask=document.createElement('div');m.setAttribute('aria-hidden','true');m.style.cssText='position:absolute;left:50%;bottom:0;width:min(56%,620px);height:11%;transform:translateX(-50%);pointer-events:none;border-radius:50% 50% 0 0/100% 100% 0 0;background:radial-gradient(ellipse at 50% 130%,#fdfdfb 35%,#e4e7e4 72%,#aab3b3 100%);box-shadow:0 -3px 16px rgba(10,20,26,.4)';In.gl.canvas.after(m)}m.style.display=N.st.gown?'':'none'}

/* ---------- a puff from the smoke pencil: it goes where the air of that room goes ---------- */
const A=W.AT,UP=W.UP,inb=(b,p,m=0)=>p[0]>b[0]-m&&p[0]<b[1]+m&&p[2]>b[2]-m&&p[2]<b[3]+m;
H.air=(p,t,v,seed,now)=>{
 const N=In.now,o=N.o,live=!N.st.dark,y=p[1],pull=(x,h,q,s,r=.6)=>H.sink(v,p,[x,h,q],s,r);
 if(y<12&&p[2]>-46){
  if(inb(A.iso,p))return void H.isoAir(p,t,v);if(inb(A.pe,p))return void H.peAir(p,t,v);if(inb(A.or,p))return void H.orAir(p,t,v,seed,now);
  const i=live?H.crack(o.dpAii):0,e=live?H.crack(o.dpPe):0,r=live?H.crack(o.dpOr):0;v[1]+=.1*Math.exp(-t*.3);
  if(inb(A.ante,p)){H.leak(v,p,-4,-31,1.85,i);H.leak(v,p,-1,-24.5,1.85,i);v[2]+=Math.sign(i)*.35;v[1]-=y>.6?.18:0;return}
  if(inb(A.hall,p,.3)){H.leak(v,p,-4,-31,1.85,i);H.leak(v,p,16,-31,1.85,i);H.leak(v,p,-26,-31,1.85,e);v[0]+=.16;return}
  if(inb(A.surg,p,.3)){H.leak(v,p,-87,-31,2.8,r);H.leak(v,p,-55,-31,2.8,r);v[0]+=.2;return}
  v[0]+=.14;return}
 if(y<UP+10&&y>UP-1&&!N.room?.out){if(inb(A.bath,p)){pull(44.2,UP+8.2,11.6,live?7:0,.5);return}if(inb(A.patient,p)){if(live)pull(40.6,UP+.3,9,2.4,.6);v[1]-=.12;return}v[0]+=.12;v[1]+=.08;return}
 if(N.room&&N.room.id==='ahu'){if(live)v[0]+=5;return}
 if(N.room&&N.room.out){v[0]+=1.7;v[1]+=.3;v[2]-=.7;return}
 v[1]+=.06};
/** What to look for, in words, for this room. */
const drift=(N,id)=>{const o=N.o,neg=o.dpAii<-.3,pos=o.dpAii>.3;return({iso:neg?'The puff drifts to the grille over the bed.':pos?'The puff drifts toward the door.':'The puff hangs in the air.',ante:neg?'The puff drifts toward the patient room.':pos?'The puff drifts toward the hall.':'The puff hangs in the air.',pe:o.dpPe>.3?'The puff drifts to the door.':'The puff sinks and spreads.',or:'The puff is carried down and out, low on the walls.',bath:'The puff goes up into the grille.',patient:'The puff drifts toward the toilet room.',hall:'Try it low, by a shut door.',surg:'Try it low, by a shut door.',site:'Only the wind moves it here.',roof:'Only the wind moves it here.',ahu:'It is gone in a moment. The fans pull everything this way.'})[id]||'The puff hangs and spreads. Nothing pulls on it here.'};
{const walls=H.zones.walls,make=walls.make;walls.make=function*(z){yield* make(z);let home=null;
 const S=H.smoke(z,{n:150,life:7,size:[.07,.75],alpha:.55,turb:.09,src:p=>{const e=z.N.walk.eye,q=Math.random()*.5;p[0]=e.x-Math.sin(e.yaw)*(1.7+q)+(Math.random()-.5)*.12;p[1]=e.y-1.15+(Math.random()-.5)*.12;p[2]=e.z-Math.cos(e.yaw)*(1.7+q)+(Math.random()-.5)*.12},vel:(p,t,v,s,now)=>{H.air(p,t,v,s,now)},gone:p=>home&&(p[1]<home.y-.05||p[1]>home.y+home.h||!inb(home.b,p,p[1]<home.y+.5?.6:0))});
 z.N.puff=()=>{const N=z.N,r=N.room;if(!r)return;home={b:r.box,y:r.y||0,h:r.h-.15};S.burst(46);N.note(drift(N,r.id));clearTimeout(N.hush);N.hush=setTimeout(()=>In.now===N&&N.note(''),5200);N.wake()}}}

const TONE=(ok)=>ok?'cold':'hot',AIRY=new Set(['hall','ante','iso','pe','surg','or','patient','bath']);   // the rooms where the air is drawn
In.add('hospital',{
 name:'hospital',start:'front',from:{at:[66,-97],look:[46,9,-46],y:0},into:'lobby',sound:'hospital',far:260,state:{},
 door:()=>({x:404,y:6,z:284,yaw:Math.PI,tilt:.09,dist:30}),above:e=>({x:356+e.x,y:e.y,z:330+e.z,yaw:e.yaw,tilt:.42,dist:34}),
 world(d,o,act,st){const w=W.make(d,o,act,st,{car});if(In.now?.flat||!In.now)setTimeout(()=>In.now?.flat&&H.quizText?.(w));return w},zones:H.zones,
 sees:{site:['site','lobby'],entry:['lobby','site','hall'],lobby:['lobby','site','hall','car:lift0'],hall:['hall','site','lobby','ante:ante','pe:pe','surg:surgery'],ante:['ante','hall:ante','iso:iso'],iso:['iso','ante:iso'],pe:['pe','hall:pe'],surg:['surg','site','or','hall:surgery'],or:['or','surg'],car:['car','lobby:lift0','ward:lift1','roof:lift2','site:lift2'],ward:['ward','patient:patient','car:lift1'],patient:['patient','site','ward:patient','bath:bath'],bath:['bath','patient:bath'],roof:['roof','site','ahu:ahu','ahu:out','car:lift2'],ahu:['ahu','roof:ahu','roof:out','site:ahu','site:out']},
 parts:{or:'or',aii:'iso',pe:'pe',ward:'patient',ahu:'mix',filt:'final',hum:'steam',erv:'pre',fan:'fans',stack:'stack',boiler:'plant',chiller:'plant'},
 shine:(N,r)=>!!r&&!r.out&&r.id!=='ahu'&&r.id!=='car',
 act(id,N){
  const st=N.st;if(id.startsWith('ride'))return void setTimeout(()=>In.now===N&&N.walk.ride('car',+id[4]),30);
  if(SET[id])return void N.design(SET[id](N.d));if(FLIP[id])st[FLIP[id]]=!st[FLIP[id]];
  if(id==='gown')respirator(N);if(id==='drill')drill(N);if(id==='cough')N.cough?.();if(id==='clear')N.haze?.();
  if(id==='monitor'&&!st.horn){st.horn=1;FS()?.bad?.();setTimeout(()=>{if(In.now===N){st.horn=0;In.refresh()}},1600)}
  if(id==='wheel')N.spin?.();if(id==='hot')N.feel?.();if(id==='season')season(N)},
 meters(N,e,room){
  if(!room)return[];const o=N.o,d=N.d,f=W.facts(d,o),out=[],pa=(v,ok)=>out.push(['Against the hall',W.inw(N.st.dark?0:v),TONE(ok&&!N.st.dark)]),ac=v=>out.push(['Air changes an hour',String(v)]);
  if(room.id==='site'||room.id==='roof')return[['Outside',deg(N.T)]];if(room.id==='ahu'){const s=Math.floor((e.x+34)/W.SEC),t=[f.mix,f.mix,f.rec,f.warm,f.cold,f.cold,f.cold,f.cold,f.cold][Math.max(0,Math.min(8,s))];return[['Air in this section',deg(t),t>80?'hot':t<58?'cold':'']]}
  if(room.id==='iso'||room.id==='ante'){pa(o.dpAii,o.dpAii<=-LIM);if(room.id==='iso')ac(d.achAii)}else if(room.id==='pe'){pa(o.dpPe,o.dpPe>=LIM);ac(d.achPe||12)}else if(room.id==='or'){pa(o.dpOr,o.dpOr>=LIM);ac(d.achOr);out.push(['Humidity',n0(o.rh*100)+'%'])}else if(room.id==='patient'){ac(d.achPt);out.push(['Humidity',n0(o.rh*100)+'%'])}
  return out},
 loud:(N,e,r)=>!r?null:({site:50,roof:56,ahu:40,or:50,iso:47,pe:49,car:52,bath:47})[r.id]||44,
 light(N,room){
  const k=N.st.dim??1,b={site:{dir:[-.5,.8,-.62]},roof:{dir:[-.5,.8,-.62]},lobby:{key:['#fff3e2',.95],env:1.05,reach:26},entry:{key:['#fff6ea',.8],env:1.05},hall:{key:['#fff6ea',.95],env:1.05,reach:26},ante:{key:['#fff6ea',.8],env:.95,reach:12},iso:{key:['#fff6ea',.85],env:.95,reach:14},pe:{key:['#f4f8ff',.85],env:.95,reach:16},or:{key:['#f2f8ff',.42],env:.82,sky:.26,reach:20},surg:{key:['#f7f8f4',.95],env:1,reach:24},ward:{key:['#fff4e6',.9],env:1,reach:26},patient:{key:['#fff4e4',.75],env:1,reach:18},bath:{key:['#fff6ea',.8],env:.95,reach:10},car:{key:['#fff4e6',.7],env:.9,reach:10},ahu:{key:['#f7faf8',.3],env:.72,sky:.2,reach:14}}[room&&room.id]||{};
  if(!room||room.out)return b;const key=b.key||['#fff6ea',.9];return{...b,key:[key[0],key[1]*Math.max(.02,k)],env:(b.env??.95)*Math.max(.06,k*.94+.06),hemi:['#f1efe8','#8a8a80',(b.sky||.3)*Math.max(.05,k)]}},
 enter(){H.quiz?.()},leave(N){H.dim(1,1);if(N&&N.mask)N.mask.remove()},
 // Doors of the other floors are never in sight.
 tick(N){const b=N.walk.body;for(const q of N.doors.values())if(q.g.visible&&Math.abs(q.g.position.y-b.g)>9)q.g.visible=false},
 tools:[{id:'air',name:'Air lines',when:N=>!!N.room&&AIRY.has(N.room.id),on:N=>!N.st.noair,press(N){N.st.noair=!N.st.noair;In.refresh();N.note(N.st.noair?'Air lines are off.':'Blue lines are clean air. Amber lines are air that has been past a patient.');clearTimeout(N.hush);N.hush=setTimeout(()=>In.now===N&&N.note(''),5200)}},{id:'puff',name:'Puff smoke',when:N=>!!N.st.pencil&&!!N.puff,on:()=>false,press:N=>N.puff()},{id:'sound',name:()=>FS()&&!FS().muted?'Sound on':'Sound off',on:()=>!!FS()&&!FS().muted,press(){FS()?.setMuted(!FS().muted)}}]});
})();
