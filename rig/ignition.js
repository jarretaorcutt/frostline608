/* How a gas furnace with a hot surface igniter starts, runs, fails and stops. No pictures here, only the control board.
   const f=Rig.ignition.start({fault:'sensor'});  f.call(true);  f.step(.1) ... f.now
   Timing follows the common single-stage board on a condensing furnace: 15 seconds of purge, 17 seconds to heat the igniter,
   gas opens, the igniter stays on 5 more seconds, 2 seconds to prove flame, blower 30 seconds after that, 4 tries, then lockout for 3 hours.
   Anything a student sees on the machine is read from f.now, so the picture can never get ahead of the board. */
(function(){
'use strict';
const T={check:1,spin:4,draft:10,purge:15,warm:17,overlap:5,prove:2,blowerOn:30,post:15,blowerOff:90,recycle:90,tries:4,lockout:3*3600,sag:1.6};
/** What can go wrong, what part it is, and what the board says about it. */
const FAULTS={
 inducer:{part:'inducer',says:'Pressure switch did not close',what:'The inducer motor is dead, so there is no draft.'},
 hose:{part:'pressureHose',says:'Pressure switch did not close',what:'The hose fell off the pressure switch. The draft is fine, but the switch cannot feel it.'},
 vent:{part:'vent',says:'Pressure switch did not close',what:'The vent is blocked, so the inducer cannot move enough air.'},
 stuck:{part:'pressureSwitch',says:'Pressure switch stuck closed',what:'The switch reads closed before the inducer starts, so the board will not trust it.'},
 igniter:{part:'igniter',says:'No flame proved',what:'The igniter is cracked and never glows. Gas opens for a few seconds with nothing to light it.'},
 gas:{part:'gasValve',says:'No flame proved',what:'The igniter glows, but no gas comes.'},
 sensor:{part:'flameSensor',says:'Flame lost, no signal',what:'The burners light, but the sensor is coated and cannot feel the flame.'},
 filter:{part:'limitSwitch',says:'Limit switch open',what:'Too little air crosses the heat exchanger, so it overheats and the limit opens.'}};
/** Steps in the order the board takes them, each with the part to look at. */
const ORDER=[['call','thermostat'],['inducer','inducer'],['switch','pressureSwitch'],['igniter','igniter'],['gas','gasValve'],['flame','flameSensor'],['blower','blower']];
/** Air passing over the heat exchanger warms by this much: Btu per hour in, times efficiency, over 1.08 times cfm. */
const rise=(input,eff,cfm)=>input*eff/(1.08*cfm);
function start(o={}){
 const n={fault:null,call:false,step:'idle',t:0,time:0,try:0,flash:'Ready',locked:false,inducer:0,draft:0,closed:false,glow:0,gas:false,flame:0,signal:0,blower:0,heat:0,limit:true,reached:0,raw:0,...o};
 const go=s=>{n.step=s;n.t=0},reach=i=>{n.reached=Math.max(n.reached,i)},F=f=>n.fault===f;
 const again=why=>{n.gas=false;n.flash=why;if(++n.try>=T.tries){n.locked=true;n.flash='Locked out: '+why.toLowerCase();go('locked')}else go('between')};
 const f={now:n,/** The thermostat asks for heat, or stops. */
  call(on=true){n.call=on;if(on&&n.step==='idle'){n.try=0;n.reached=1;go('check');n.flash='Heat called'}if(!on){if(n.locked){f.reset()}else if(!['idle','post','cool'].includes(n.step))go(n.gas||n.inducer>.1?'post':'idle');n.gas=false}return f},
  /** Turning the power off and on clears a lockout. So does waiting three hours. */
  reset(){Object.assign(n,{locked:false,try:0,gas:false,flash:'Ready',reached:n.call?1:0});go(n.call?'check':'idle');return f},
  fix(){n.fault=null;return f},set(fault){n.fault=fault||null;return f},
  /** Move time forward by s seconds. */
  step(s=.1){while(s>1e-6){const d=Math.min(.1,s);s-=d;tick(d)}return f},
  /** Run until something is true, or give up after max seconds. */
  until(test,max=600){let k=0;while(!test(n)&&k<max){tick(.1);k+=.1}return k}};
 function tick(d){
  n.time+=d;n.t+=d;
  const want=['spin','purge','warm','light','prove','wait','run','post'].includes(n.step)&&!F('inducer')||n.step==='recycle'&&n.t<T.post;n.inducer+=((want?1:0)-n.inducer)*(1-Math.exp(-d/(want?T.sag:2.2)));if(n.inducer<.002)n.inducer=0;
  n.draft=n.inducer**2*(F('vent')?.3:1);n.closed=F('stuck')||!F('hose')&&n.draft>.62;
  const hot=(n.step==='warm'||n.step==='light')&&!F('igniter');n.glow+=((hot?1:0)-n.glow)*(1-Math.exp(-d/(hot?5:1.6)));if(n.glow<.002)n.glow=0;
  const lit=n.gas&&!F('gas')&&(n.flame>.01||n.glow>.72);n.raw=lit?1:0;n.flame+=((lit?1:0)-n.flame)*(1-Math.exp(-d/(lit?.5:.25)));if(n.flame<.005)n.flame=0;
  // A flame carries a tiny current from the sensor to the burner. A coated rod passes almost none.
  n.signal=n.flame*(F('sensor')?.2:4.5);
  const cool=n.blower*(F('filter')?.22:1);n.heat+=(n.flame*1-n.heat*(.16+.84*cool))*d/45;n.limit=n.limit?n.heat<1.28:n.heat<.75;
  switch(n.step){
  case'check':if(n.t>=T.check){if(F('stuck')){n.flash=FAULTS.stuck.says;return}go('spin');reach(2);n.flash='Inducer on'}break;
  case'spin':if(n.closed){reach(3);go('purge');n.flash='Draft proved. Clearing the heat exchanger'}else if(n.t>=T.draft)n.flash='Pressure switch did not close';break;
  case'purge':if(!n.closed){go('spin');break}if(n.t>=T.purge){go('warm');reach(4);n.flash='Igniter warming'}break;
  case'warm':if(!n.closed){go('spin');break}if(n.t>=T.warm){n.gas=true;go('light');reach(5);n.flash='Gas valve open'}break;
  case'light':if(!n.closed){n.gas=false;go('spin');break}if(n.t>=T.overlap){go('prove');n.flash='Checking for flame'}break;
  case'prove':if(!n.closed){n.gas=false;go('spin');break}if(n.t>=T.prove){if(n.signal>=.5){reach(6);go('wait');n.flash='Flame proved'}else again(n.flame>.5?'Flame lost, no signal':'No flame proved')}break;
  case'wait':case'run':
   if(!n.closed||n.signal<.5){n.gas=false;n.flash=n.closed?'Flame lost':'Pressure switch opened';go('recycle');break}
   if(!n.limit){n.gas=false;n.flash='Limit switch open';n.blower=Math.max(n.blower,.01);go('hot');break}
   if(n.step==='wait'&&n.t>=T.blowerOn){go('run');reach(7);n.flash='Heating'}break;
  case'between':n.gas=false;if(n.t>=T.post)go('check');break;
  case'hot':n.gas=false;if(n.limit&&n.t>30){go('check');n.flash='Limit switch closed. Trying again'}break;
  case'recycle':n.gas=false;if(n.t>=T.recycle)go(n.call?'check':'idle');break;
  case'post':n.gas=false;if(n.t>=T.post){go(n.blower>.1?'cool':'idle');n.flash='Blower clears the last of the heat'}break;
  case'cool':if(n.call){go('check');break}if(n.t>=T.blowerOff-T.post){go('idle');n.flash='Ready'}break;
  case'locked':n.gas=false;if(n.t>=T.lockout)f.reset();break}
  const fan=['run','hot','cool','recycle'].includes(n.step)||n.step==='post'&&n.blower>.1;n.blower+=((fan?1:0)-n.blower)*(1-Math.exp(-d/(fan?2:3)));if(n.blower<.002)n.blower=0}
 return f}
const api={T,FAULTS,ORDER,rise,start};if(typeof window!=='undefined')(window.Rig=window.Rig||{}).ignition=api;if(typeof module!=='undefined')module.exports=api;
})();
