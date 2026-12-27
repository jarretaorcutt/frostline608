/* Frostline sound. Everything is synthesized with the Web Audio API: no files, no requests.
   Nothing starts before the first user gesture, and the mute button silences all of it. */
(function(){
'use strict';
var KEY='frostline-sound',AC=window.AudioContext||window.webkitAudioContext;
var ctx=null,sfx=null,amb=null,noiseBuf=null,want=null,cur=null,lastTick=0,muted=false;
try{muted=localStorage.getItem(KEY)==='off'}catch(e){}

var soon=false;
/** Starting the sound can take a fifth of a second. So the page answers the first tap before that, and `then` runs when there is sound. */
function ensure(then,now){
 if(!AC)return false;
 // A door can tick before the visitor has touched the page. Nothing could be heard yet, and starting the sound takes a third of a second.
 if(!ctx){if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return false;
  if(!now){if(!soon){soon=true;requestAnimationFrame(function(){setTimeout(function(){soon=false;if(ensure(null,true)&&then)then()},30)})}return false}
  try{ctx=new AC()}catch(e){return false}
  sfx=ctx.createGain();sfx.gain.value=.5;sfx.connect(ctx.destination);
  amb=ctx.createGain();amb.gain.value=heardGain();amb.connect(ctx.destination);
 }
 if(ctx.state==='suspended')ctx.resume().catch(function(){});
 return true}
function live(){return ctx&&!muted&&ctx.state!=='closed'}

/* One short enveloped oscillator. */
function tone(f,t0,dur,vol,type,f2){
 var o=ctx.createOscillator(),g=ctx.createGain();
 o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+dur);
 g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.004);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
 o.connect(g);g.connect(sfx);o.start(t0);o.stop(t0+dur+.02)}

function click(){if(!ensure(click)||!live())return;var t=ctx.currentTime;tone(1500,t,.045,.10,'sine',900);tone(300,t,.03,.05,'triangle')}
function tick(){if(!ensure()||!live())return;var n=performance.now();if(n-lastTick<50)return;lastTick=n;tone(2300,ctx.currentTime,.018,.04,'sine')}
function good(){if(!ensure(good)||!live())return;var t=ctx.currentTime;tone(659.25,t,.28,.11,'sine');tone(880,t+.11,.42,.11,'sine');tone(1318.5,t+.11,.3,.025,'sine')}
function bad(){if(!ensure()||!live())return;var t=ctx.currentTime;tone(150,t,.22,.2,'sine',60);tone(90,t,.2,.08,'triangle',50)}

/* ---------- ambience ---------- */
function noise(){
 if(noiseBuf)return noiseBuf;
 var n=ctx.sampleRate*2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
 for(var i=0;i<n;i++)d[i]=Math.random()*2-1;
 return noiseBuf=b}
function hiss(out,type,f,q,vol){
 var s=ctx.createBufferSource();s.buffer=noise();s.loop=true;
 var fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;
 var g=ctx.createGain();g.gain.value=vol;s.connect(fl);fl.connect(g);g.connect(out);s.start();return{src:s,filter:fl,gain:g}}
function hum(out,f,vol,type){
 var o=ctx.createOscillator(),g=ctx.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.value=vol;o.connect(g);g.connect(out);o.start();return o}
function wobble(param,rate,depth){
 var l=ctx.createOscillator(),g=ctx.createGain();l.frequency.value=rate;g.gain.value=depth;l.connect(g);g.connect(param);l.start();return l}
function burst(out,every,make){
 var id=0;(function next(){id=setTimeout(function(){if(ctx&&ctx.state==='running')make(out);next()},every()) })();
 return function(){clearTimeout(id)}}

/* Each recipe builds into `out` and returns a list of stop functions. */
function recipe(name,out){
 var live=[],timers=[],t0=ctx.currentTime;
 function N(type,f,q,v){var h=hiss(out,type,f,q,v);live.push(h.src);return h}
 function H(f,v,type){var o=hum(out,f,v,type);live.push(o);return o}
 function W(p,r,d){live.push(wobble(p,r,d))}
 switch(name){
  case 'house':N('lowpass',380,.5,.5);H(120,.05,'sine');break;
  case 'school':N('bandpass',500,.6,.6);H(100,.07,'sine');H(200,.025,'sine');break;
  case 'data':{var a=N('bandpass',1400,.5,.7);W(a.filter.frequency,.3,200);H(60,.1,'sine');H(120,.03,'sine');break}
  case 'kitchen':{N('lowpass',700,.6,.9);N('highpass',5000,.8,.1);H(90,.04,'sawtooth');break}
  case 'hospital':N('highpass',2500,.5,.14);N('lowpass',300,.5,.25);break;
  case 'cold':{H(55,.09,'sine');var c=H(110,.04,'triangle');W(c.frequency,.4,1.5);N('lowpass',260,.5,.3);break}
  case 'shop':{N('lowpass',240,.6,.5);H(70,.05,'sine');
   timers.push(burst(out,function(){return 700+Math.random()*3200},function(o2){
    var n=3+Math.floor(Math.random()*7),t=ctx.currentTime;
    for(var i=0;i<n;i++){var at=t+i*(.012+Math.random()*.03),b=ctx.createBufferSource();b.buffer=noise();
     var f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=2500+Math.random()*4500;f.Q.value=1.5;
     var g=ctx.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.4+Math.random()*.4,at+.002);g.gain.exponentialRampToValueAtTime(.0001,at+.02+Math.random()*.03);
     b.connect(f);f.connect(g);g.connect(o2);b.start(at,Math.random()*1.5,.08)}}));break}
  case 'mine':{N('lowpass',140,.8,.9);H(42,.1,'sine');H(63,.04,'sine');
   timers.push(burst(out,function(){return 6000+Math.random()*9000},function(o2){
    var t=ctx.currentTime,b=ctx.createBufferSource();b.buffer=noise();var f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=90;
    var g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.9,t+1.2);g.gain.linearRampToValueAtTime(0,t+3.5);
    b.connect(f);f.connect(g);g.connect(o2);b.start(t,Math.random(),3.6)}));break}
  case 'all':case 'park':{var w=N('bandpass',500,.4,.35);W(w.filter.frequency,.08,150);W(w.gain.gain,.11,.15);break}
  default:break}
 return function(){timers.forEach(function(f){f()});live.forEach(function(n){try{n.stop(ctx.currentTime+.05)}catch(e){}})}}

var LEVEL=.06;   // peak ambience gain: well under the clicks
var curName=null;
function sync(){
 var name=(live()&&!document.hidden)?want:null;
 if(name===curName)return;
 if(!ctx)return;
 var t=ctx.currentTime;
 if(cur){var old=cur;old.gain.gain.cancelScheduledValues(t);old.gain.gain.setValueAtTime(old.gain.gain.value,t);old.gain.gain.linearRampToValueAtTime(0,t+.8);setTimeout(old.stop,900);cur=null}
 curName=name;if(!name)return;
 var g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(LEVEL,t+.8);g.connect(amb);
 var kill=recipe(name,g);cur={gain:g,stop:function(){kill();try{g.disconnect()}catch(e){}}}}
function ambient(name){want=name||null;if(ctx)sync()}
/* How loud the ambience plays, from the sound level a person would hear. 55 dBA plays at the normal level; every
   20 dB is ten times the sound pressure, so 45 dBA plays at about a third and 65 at about three times. null resets. */
var heardDb=null;
function heardGain(){return heardDb==null?1:Math.min(3,Math.max(.05,Math.pow(10,(heardDb-55)/20)))}
function heard(db){heardDb=(db==null||!isFinite(db))?null:db;if(amb&&ctx)amb.gain.setTargetAtTime(heardGain(),ctx.currentTime,.25)}

function setMuted(b){
 muted=!!b;try{localStorage.setItem(KEY,muted?'off':'on')}catch(e){}
 paint();if(ctx)sync();if(!muted){if(ensure(function(){sync();click()})){sync();click()}}}

/* ---------- the nav button ---------- */
var btn=null;
function paint(){
 if(api)api.muted=muted;
 (watchers||[]).forEach(function(f){try{f(muted)}catch(e){}});
 if(!btn)return;
 btn.setAttribute('aria-pressed',String(!muted));   // The name stays "Sound"; pressed says whether it is on.
 btn.classList.toggle('off',muted)}
var watchers=[];function onChange(f){watchers.push(f)}

var api=window.FrostSound={click:click,tick:tick,good:good,bad:bad,ambient:ambient,heard:heard,onChange:onChange,muted:muted,setMuted:setMuted};

/* ---------- gestures ---------- */
function first(){if(ensure(sync))sync()}
['pointerdown','keydown','touchend'].forEach(function(n){addEventListener(n,first,{once:false,passive:true,capture:true})});
document.addEventListener('visibilitychange',function(){if(ctx)sync()});
document.addEventListener('click',function(e){
 var el=e.target.closest&&e.target.closest('button,a[href],[role=tab],[role=button],summary');
 if(!el||el.disabled||el.hasAttribute('data-nosound')||el.hasAttribute('data-pick')||el.id==='soundBtn'||el.hasAttribute('data-sound'))return;
 click()},true);
document.addEventListener('change',function(e){
 var t=e.target;if(t&&t.tagName==='INPUT'&&(t.type==='radio'||t.type==='checkbox'))click()},true);
document.addEventListener('input',function(e){
 var t=e.target;if(t&&t.tagName==='INPUT'&&t.type==='range')tick()},true);

function init(){
 btn=document.querySelector('[data-sound]');
 if(btn){btn.hidden=false;btn.addEventListener('click',function(){setMuted(!muted)})}
 paint()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
