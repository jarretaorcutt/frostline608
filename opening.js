(()=>{
'use strict';
const home=$('#startScreen'),intro=$('#splash'),rigs=[['garage','Type II','Split system'],['window','Type I','Window A/C'],['chiller','Type III','Centrifugal chiller']];
const pins=[
 [['Data plate',68.2,33.5,64,-46],['Compressor',68.4,57,-92,40],['Service valves',75.6,68,58,42]],
 [['Data plate',64.5,39,-96,-62],['Compressor',68.5,58,-104,66],['Condenser coil',78,42,62,-44]],
 [['Compressor',53,24,-110,-40],['Control panel',77.4,26.5,58,-44],['Service fitting',71.8,62,66,58]]];
let selected=state.career.current.family,loaded=0,ended=false,drawn=false;
const under=c=>!c.done&&(c.discovered||c.scans.flat().length||c.events.length);
const stage=Showcase($('.machineView .show'),{
 bg:'#060e17',start:selected,auto:!state.still&&!under(state.career.current),still:()=>state.still,
 scenes:rigs.map(([id],i)=>({id,src:assets[id],pins:pins[i],...(i===2&&{zoom:.95,center:.515})})),
 frame:(w,h)=>w>720?{x:.725,y:.5,zoom:Math.min(.93,w*.57/h),side:.24}:{x:.5,y:.61,zoom:.9,side:.02},
 pick:i=>label(i),
 tick:(i,p)=>$('.rigTime').style.setProperty('--p',p.toFixed(3))
});
const artwork=stage.pics;
function tourIcon(){const on=stage.playing(),b=$('.tour');b.innerHTML=icon(on?'pause':'play');b.setAttribute('aria-label',b.title=on?'Pause the tour':'Play the tour');$('#rigLabel').setAttribute('aria-live',on?'off':'polite')}
// The tour waits while someone is aiming at the start button, so the machine never changes under the pointer.
for(const e of [$('.leadCopy'),$('.rigChoose')]){
 for(const n of ['pointerenter','focusin'])e.addEventListener(n,()=>stage.hold(true));
 for(const n of ['pointerleave','focusout'])e.addEventListener(n,()=>stage.hold(false))
}
function pickRig(i){
 i=(i+3)%3;
 if(drawn&&i!==stage.now())stage.go(i,true);
 label(i)
}
function label(i){
 selected=i;
 const c=state.career.current;
 const [,type,name]=rigs[i];$('#rigType').textContent=type;$('#rigName').textContent=name;
 const resume=c.family===i&&under(c);
 $('.launchMain span').textContent=resume?'Resume service call':c.done?'New service call':'Start service call'
}
function audioIcon(){
 const sound=$('.homeSound');sound.innerHTML=icon(state.sound?'sound':'muted');
 sound.setAttribute('aria-label',sound.title=state.sound?'Mute sound':'Enable sound')
}
function startPage(fromGame=false){
 if(fromGame)actions.park();
 document.body.classList.add('atHome');pickRig(state.career.current.family);audioIcon();
 if(fromGame){
  window.scrollTo(0,0);
  if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  $('#front-title').focus({preventScroll:true})
 }
}
function leave(){
 document.body.classList.remove('atHome');window.scrollTo(0,0);returnFocus=null;
}
actions.home=()=>startPage(true);
function runFront(k){
 if(k==='sound'){setSound();audioIcon();return}
 tone('pick');
 if(k==='prev'||k==='next'){stage.play(false);tourIcon();return pickRig(selected+(k==='prev'?-1:1))}
 if(k==='tour'){stage.play(!stage.playing());tourIcon();return}
 if(k==='author')return actions.about();
 if(k==='help')return actions.directions();
 if(k==='sources')return studySources();
 if(k==='start'){
   leave();actions.dispatch(selected);
   if(!overlay.open)$('[data-site2=plate],#ticket [data-svc=roster]')?.focus({preventScroll:true});
   return
 }
 if(k==='guided'){leave();actions.lab();actions.missions();return}
 if(k==='exam')return actions.exam();
 actions.bench(k)
}
home.addEventListener('click',e=>{const link=e.target.closest('[data-front]');if(link)runFront(link.dataset.front)});
const tools=[['.q-guide',0],['.q-pt',1]];
for(const [target,i] of tools)$(target+' .qArt').innerHTML=picture(i);
$('.q-wire .qArt').innerHTML=`<svg viewBox="0 0 88 88" aria-hidden="true">
<path d="M20 68C13 74 1 40 10 24L14 18" fill="none" stroke="#9bbed7" stroke-width="3"/>
<path d="M59 72C74 81 84 53 76 24L71 18" fill="none" stroke="#fb695e" stroke-width="3"/>
<g transform="rotate(12 44 44)">
<rect x="22" y="6" width="45" height="76" rx="8" fill="#9c6420"/>
<rect x="22" y="3" width="45" height="76" rx="7" fill="#f9b541" stroke="#ffd786"/>
<rect x="26" y="8" width="37" height="67" rx="5" fill="#243242"/>
<rect x="29" y="13" width="31" height="17" rx="2" fill="#acdad2"/>
<text x="44" y="25" text-anchor="middle" font-size="11" fill="#10251f" font-weight="900" font-family="monospace">24.0</text>
<circle cx="44" cy="48" r="13" fill="#111a23" stroke="#98a8bb" stroke-dasharray="1 3"/>
<circle cx="44" cy="48" r="9" fill="#3c5366"/><path d="M40 55l9-14" stroke="#111723" stroke-width="7"/><path d="M46 45l3-4" stroke="#ffcc43" stroke-width="3"/>
<circle cx="35" cy="68" r="4" fill="#07111d" stroke="#556477"/><circle cx="54" cy="68" r="4" fill="#200a12" stroke="#ff6550" stroke-width="2"/></g></svg>`;
$('.q-exam .qArt').innerHTML=`<svg viewBox="0 0 88 88" aria-hidden="true"><g transform="rotate(-11 44 44)">
<rect x="16" y="10" width="55" height="72" rx="6" fill="#162536" stroke="#6a8ba2" stroke-width="2"/>
<rect x="21" y="14" width="45" height="61" rx="3" fill="#bddce8"/>
<path d="M32 19V9H39Q43 -1 49 9H56V19Z" fill="#3a586a" stroke="#88c0d2"/>
${[29,43,57].map(y=>`<path d="M26 ${y}l3 3 6-7" stroke="#006f83" stroke-width="2.5" fill="none"/><path d="M40 ${y}h20" stroke="#557d91" stroke-width="2.5"/>`).join('')}
</g><path d="M63 74L81 27" stroke="#00101c" stroke-width="8"/><path d="M63 74L81 27" stroke="#ffc14b" stroke-width="6"/><path d="M61 79L62 68L68 71Z" fill="#ffe9bd"/></svg>`;
/** While the intro runs, what is not there yet cannot be reached. The site's own bar is there from the start, so it works from the start. */
function asleep(on){home.classList.toggle('booting',on);for(const e of home.children)if(!e.matches('[data-menu]'))e.inert=on}
function dismiss(quick){
 if(ended)return;
 ended=true;intro.classList.add('done');asleep(false);intro.inert=true;
 if(!drawn){drawn=true;stage.open(quick!==false)}
 setTimeout(()=>intro.remove(),state.still?0:330);
}
tourIcon();if(state.still||matchMedia('(prefers-reduced-motion:reduce)').matches)$('.tour').hidden=true;
$('#skipBoot').onclick=()=>{dismiss();$('.launchMain').focus({preventScroll:true})};
const direct=['calls','inside','pt','controls','ai','guided','exam','author','sources'].includes(location.hash.slice(1));
if(!direct)startPage();
let seen=false;
try{seen=!!sessionStorage.getItem('frostline-intro-21');if(!direct)sessionStorage.setItem('frostline-intro-21','seen')}catch{}
if(direct||state.still||seen){
 dismiss();
 if(location.hash==='#sources'){startPage();studySources()}
}else{
 asleep(true);
 const opened=stage.ready.then(()=>{if(!ended&&!drawn){drawn=true;stage.open()}return new Promise(r=>setTimeout(r,2000))});
 const resources=[...artwork,...home.querySelectorAll('.qArt img,.labBrand img')];
 const all=Promise.all(resources.map(img=>img.decode().catch(()=>{}).then(()=>{
    if(ended)return;
    loaded++;$('.bootLine i').style.width=100*loaded/resources.length+'%';
    if(loaded===resources.length)$('#bootStatus').textContent='Training bay ready';
 })));
 Promise.all([all,opened]).then(()=>dismiss(false));
 setTimeout(()=>dismiss(false),6000)
}
})();
