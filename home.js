/* The home page stage: three machines, then the training lab in live 3D. */
(function(){
'use strict';
const host=document.querySelector('.front .show'),pick=document.querySelector('.stagePick');if(!host||!pick)return;
const calm=matchMedia('(prefers-reduced-motion:reduce)'),tabs=[...pick.querySelectorAll('[data-stage]')],pause=pick.querySelector('.stagePause');
const wide=()=>innerWidth>980;
const stage=Showcase(host,{
 bg:'#08131d',auto:!calm.matches,
 scenes:[
  {id:'garage',src:'assets/garage.webp',pins:[['Data plate',68.2,33.5,64,-46],['Compressor',68.4,57,-92,40],['Service valves',75.6,68,58,42]]},
  {id:'window',src:'assets/window.webp',pins:[['Data plate',64.5,39,-96,-62],['Compressor',68.5,58,-104,66],['Condenser coil',78,42,62,-44]]},
  {id:'chiller',src:'assets/chiller.webp',zoom:.95,center:.515,pins:[['Compressor',53,24,-110,-40],['Control panel',77.4,26.5,58,-44],['Service fitting',71.8,62,66,58]]},
  {id:'lab',src:'assets/lab-hero.webp',live:true}],
 frame:(w,h)=>wide()?{x:.7,y:.485,zoom:Math.min(.92,w*.61/h),side:.26}:{x:.5,y:.5,zoom:1.04,side:.02},
 pick(i){tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))},
 tick(i,p){tabs.forEach((b,j)=>b.style.setProperty('--p',i===j?p.toFixed(3):0))}
});
window.stage=stage;
tabs.forEach((b,i)=>b.onclick=()=>stage.go(i,true));
const label=()=>{const on=stage.playing();pause.setAttribute('aria-label',pause.title=on?'Pause the tour':'Play the tour');pause.classList.toggle('paused',!on)};
pause.onclick=()=>{stage.play(!stage.playing());label()};label();if(calm.matches)pause.hidden=true;
stage.ready.then(()=>stage.open());

// The live lab needs Three.js, so it loads after everything else and only where it pays off.
const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.body.append(s)});
async function lab(){
 if(!wide()||calm.matches||navigator.connection?.saveData||host.classList.contains('flat'))return;
 for(const f of ['vendor/three.js','studio/engine.js','studio/data.js','studio/view3d.js'])await add(f);
 StudioEngine.setCatalog(STUDIO_DATA.catalog);
 const l=STUDIO_DATA.layouts.hero||STUDIO_DATA.layouts.model,L={room:l.room,items:l.items.map(([t,x,y,r,o],i)=>StudioEngine.settle({id:'i'+i,t,x,y,r,o:o||{}},l.room))};
 const room=document.createElement('div');room.className='showRoom';host.append(room);
 const view=StudioView3D(room,{layout:()=>L,state:()=>({sel:null,marks:[],bad:[]}),select(){},pad:()=>wide()?{l:room.clientWidth*.4,r:-room.clientWidth*.01,t:10,b:70}:{l:0,r:0,t:0,b:60}});
 if(!view)return room.remove();
 view.canvas.tabIndex=-1;view.canvas.setAttribute('aria-hidden','true');view.show(true);
 stage.live({frame(s,lean){
  const a=Math.min(1,s/7.7),e=1-(1-a)**3;
  view.cam.yaw=-1.5+e*.95+s*.02+lean[0]*.1;view.cam.tilt=1.02-e*.42+lean[1]*.06;view.cam.zoom=.82+e*.2;view.render()
 }})
}
stage.ready.then(()=>setTimeout(()=>lab().catch(()=>{}),3400))     // after the opening has finished drawing
})();
