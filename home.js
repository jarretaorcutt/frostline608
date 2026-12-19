/* The home page stage: eight stops, each with its own headline. The data center opens in live 3D. */
(function(){
'use strict';
const host=document.querySelector('.front .show'),pick=document.querySelector('.stagePick'),lead=document.querySelector('.front .lead');if(!host||!pick||!lead)return;
const calm=matchMedia('(prefers-reduced-motion:reduce)'),pause=pick.querySelector('.stagePause');
const wide=()=>innerWidth>980;
// Each stop: the picture, its tab, the headline, one sentence or two, and where the buttons go.
const STOPS=[
 {scene:{id:'system',src:'assets/home-data.webp',live:true},tab:['Next door','Data center'],
  h:'Design a data center you could live next to.',p:'Quiet enough for the neighbors. Clean power, and almost no water. Pick a place, move a slider, and run the same tests an engineer would. The technology already exists. Frostline lets you see it all in one place, free in your browser.',
  go:[['Design the data center','system.html#data?climate=reno&grid=local&tour=1'],['See one that passes','system.html#data?climate=reno&grid=local&reject=dry&n=3&supply=64&liquid=true&site=town&wrap=true&quiet=true&wall=true&backup=batt&reuse=district&rain=true&solar=0&store=0&offsite=geo:9&it=1000']]},
 {scene:{id:'yard',src:'assets/home-yard.webp'},tab:['In your yard','Garage rack'],
  h:'Put a data center in your yard that your neighbors and trees will love.',p:'One rack, a mini-split and solar on the roof. Check the noise at the neighbor\u2019s window, send the heat into the house, and see whether it costs you anything a year.',
  go:[['Build the garage rack','system.html#data?climate=reno&grid=local&scale=garage&it=1&reject=split&quiet=true&solar=12&store=12&circuit=120-15&reuse=house&backup=batt&n=2&wrap=true'],['Start from scratch','system.html#data?climate=reno&grid=local&scale=garage']]},
 {scene:{id:'hall',src:'assets/home-hall.webp'},tab:['Work in one','Careers'],
  h:'Want to work in a data center? Here\u2019s what you need to know.',p:'Data centers need HVAC technicians around the clock to keep chillers, pumps and cooling loops running. Learn how the heat leaves a server, then follow the air, water and power through a real design.',
  go:[['Learn how chillers work','course/chillers.html'],['Walk through the data center','system.html#data?climate=reno&grid=local&tour=1']]},
 {scene:{id:'mine',src:'assets/home-mine.webp'},tab:['Gold mine','Nevada'],
  h:'Understand the HVAC that keeps a Nevada gold mine breathing.',p:'Thousands of feet down, the rock can pass 140\u00b0F. Push fresh air to the working face, clear the diesel exhaust and dust, and cool the deepest levels so people can work.',
  go:[['Go down the mine','system.html#mine'],['See the industrial park','system.html#park']]},
 {scene:{id:'garage',src:'assets/garage.webp',pins:[['Data plate',68.2,33.5,64,-46],['Compressor',68.4,57,-92,40],['Service valves',75.6,68,58,42]]},tab:['Refrigeration','The cycle'],
  h:'Explore the refrigeration cycle.',p:'Open the cabinet and follow the refrigerant around the loop: compressor, condenser, metering device and evaporator. Then read the gauges and work out superheat and subcooling.',
  go:[['Look inside in 3D','simulator.html#inside'],['Learn the cycle','course/cycle.html']]},
 {scene:{id:'chiller',src:'assets/chiller.webp',zoom:.95,center:.515,pins:[['Compressor',53,24,-110,-40],['Control panel',77.4,26.5,58,-44],['Service fitting',71.8,62,66,58]]},tab:['Simulations','Service calls'],
  h:'Run the service call before you run the real one.',p:'Recover refrigerant from a split system, a window unit or a centrifugal chiller, with new conditions each time. Then practice for the EPA 608 exam, with a source for every answer.',
  go:[['Start a service call','simulator.html#calls'],['Practice the EPA 608 exam','simulator.html#exam']]},
 {scene:{id:'lab',src:'assets/home-lab.webp'},tab:['Lab design','Training labs'],
  h:'Design a training lab that passes inspection.',p:'Five things in this lab are wrong. Find them before the fire marshal does. The Lab Design Studio measures every clearance, exit and eyewash, and tells you which rule you broke and who it would hurt.',
  go:[['Inspect this lab','design.html#inspect'],['Build your own','design.html#build']]},
 {scene:{id:'park',src:'assets/home-park.webp'},tab:['Safer systems','Industrial park'],
  h:'Build safer systems, from a kitchen to a hospital.',p:'Hoods that pull smoke and grease out of a kitchen. Operating rooms that keep germs out. Freezers that hold temperature, and shops that clear the fumes. Fix each design until every check passes.',
  go:[['Explore the industrial park','system.html#park'],['Open the hospital','system.html#hospital']]}];
// The tabs come from the list, so the page and the stops never disagree.
pick.querySelectorAll('[data-stage]').forEach(b=>b.remove());
const tabs=STOPS.map(s=>{const b=document.createElement('button');b.type='button';b.dataset.stage='';b.setAttribute('aria-pressed','false');b.innerHTML='<b></b><span></span>';b.querySelector('b').textContent=s.tab[0];b.querySelector('span').textContent=s.tab[1];pick.insertBefore(b,pause);return b});
pick.style.setProperty('--n',STOPS.length);
const h1=lead.querySelector('h1'),say=lead.querySelector('.say'),acts=lead.querySelector('.acts');
let shown=0;
function words(i,first){
 if(i===shown&&!first)return;shown=i;const s=STOPS[i];
 const put=()=>{h1.textContent=s.h;say.textContent=s.p;acts.replaceChildren(...s.go.map(([t,href],j)=>{const a=document.createElement('a');a.className=j?'button quiet':'button';a.href=href;a.textContent=t;return a}));lead.classList.remove('swap')};
 if(first||calm.matches)return put();
 lead.classList.add('swap');setTimeout(put,260);    // fade out, change the words, fade back in
}
const stage=Showcase(host,{
 bg:'#08131d',auto:!calm.matches,
 scenes:STOPS.map(s=>s.scene),
 frame:(w,h)=>wide()?{x:.7,y:.485,zoom:Math.min(.92,w*.61/h),side:.26}:{x:.5,y:.5,zoom:1.04,side:.02},
 pick(i){tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));words(i)},
 tick(i,p){tabs.forEach((b,j)=>b.style.setProperty('--p',i===j?p.toFixed(3):0))}
});
window.stage=stage;
tabs.forEach((b,i)=>b.onclick=()=>stage.go(i,true));
const label=()=>{const on=stage.playing();pause.setAttribute('aria-label',pause.title=on?'Pause the tour':'Play the tour');pause.classList.toggle('paused',!on)};
pause.onclick=()=>{stage.play(!stage.playing());label()};label();if(calm.matches)pause.hidden=true;
// The data center stays up until its flyover has played, then the tour moves on.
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
