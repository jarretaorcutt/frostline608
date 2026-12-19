/* The home page stage: the data center in live 3D first, then the three machines. */
(function(){
'use strict';
const host=document.querySelector('.front .show'),pick=document.querySelector('.stagePick');if(!host||!pick)return;
const calm=matchMedia('(prefers-reduced-motion:reduce)'),tabs=[...pick.querySelectorAll('[data-stage]')],pause=pick.querySelector('.stagePause');
const wide=()=>innerWidth>980;
const stage=Showcase(host,{
 bg:'#08131d',auto:!calm.matches,
 scenes:[
  {id:'system',src:'assets/home-data.webp',live:true},
  {id:'garage',src:'assets/garage.webp',pins:[['Data plate',68.2,33.5,64,-46],['Compressor',68.4,57,-92,40],['Service valves',75.6,68,58,42]]},
  {id:'window',src:'assets/window.webp',pins:[['Data plate',64.5,39,-96,-62],['Compressor',68.5,58,-104,66],['Condenser coil',78,42,62,-44]]},
  {id:'chiller',src:'assets/chiller.webp',zoom:.95,center:.515,pins:[['Compressor',53,24,-110,-40],['Control panel',77.4,26.5,58,-44],['Service fitting',71.8,62,66,58]]}],
 frame:(w,h)=>wide()?{x:.7,y:.485,zoom:Math.min(.92,w*.61/h),side:.26}:{x:.5,y:.5,zoom:1.04,side:.02},
 pick(i){tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))},
 tick(i,p){tabs.forEach((b,j)=>b.style.setProperty('--p',i===j?p.toFixed(3):0))}
});
window.stage=stage;
tabs.forEach((b,i)=>b.onclick=()=>stage.go(i,true));
const label=()=>{const on=stage.playing();pause.setAttribute('aria-label',pause.title=on?'Pause the tour':'Play the tour');pause.classList.toggle('paused',!on)};
pause.onclick=()=>{stage.play(!stage.playing());label()};label();if(calm.matches)pause.hidden=true;
// The data center stays up until its flyover has played, then the tour moves on to the machines.
let freed=false;const free=()=>{if(!freed){freed=true;stage.hold(false)}};
stage.hold(true);setTimeout(free,wide()&&!calm.matches?30000:7000);
stage.ready.then(()=>stage.open());

// The live buildings need Three.js, so they load after everything else and only where it pays off.
const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.body.append(s)});
async function buildings(){
 if(!wide()||calm.matches||navigator.connection?.saveData||host.classList.contains('flat'))return setTimeout(free,7000);
 for(const f of ['vendor/three.js','system/places.js','system/model.js','system/kit.js','system/fx.js','system/buildings.js','system/scene.js'])await add(f);
 const room=document.createElement('div');room.className='showRoom';host.append(room);
 const view=SystemScene(room,{manual:true,pad:()=>wide()?{l:room.clientWidth*.4,r:10,t:70,b:110}:{l:0,r:0,t:10,b:70}});if(!view){free();return room.remove()}
 const show={school:[{plant:'water',n:2,size:60,kids:600,oa:10,econ:true,tower:'mid',dt:14},88],house:[{shell:'code',sys:'cold',tons:3,fire:40,duct:'mid'},88],data:[{climate:'reno',grid:'local',reject:'dry',n:3,supply:64,liquid:true,site:'town',wrap:true,quiet:true,wall:true,backup:'batt',reuse:'district',rain:true,solar:0,store:0,offsite:{geo:9},it:1000},88]},order=['data'];   // the data center that passes every test
 for(const k in show)view.set(k,show[k][0],SystemModel.RUN[k](...show[k]));
 view.canvas.tabIndex=-1;view.canvas.setAttribute('aria-hidden','true');view.go('all',true);view.step(.016);
 // Each visit starts above Main Street and goes down into the data center next door.
 let last=1e9,turn=-1,down=false,seen0=0;
 stage.live({frame(s){
  if(s<last){turn=(turn+1)%order.length;down=false;view.go('all',true);last=s}
  if(!down&&s>1.5){down=true;view.go(order[turn])}
  if(!seen0)seen0=performance.now();else if(performance.now()-seen0>13000)free();   // one full flight down into the data center
  const dt=Math.min(.1,s-last);last=s;if(!view.S.fly)view.S.cam.yaw+=dt*.016;view.step(Math.max(.001,dt))
 }})
}
stage.ready.then(()=>setTimeout(()=>buildings().catch(free),600))     // soon, because the data center opens the tour
})();
