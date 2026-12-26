/* The bench, part 2: the job. What is hooked to what, what each move does, and what goes wrong. No pictures, runs in Node too.

   const J=Bench.job();              a fresh job. Bench.job({at:9}) starts it as if the first nine steps were done.
   J.act('hose','blue','suction')    make a move. Gives back {ok:true}, with a note when there is something to add, or {ok:false,say:'why not'}.
   J.run(2)                          let two minutes pass with everything as it stands
   J.read()                          every reading a tech could take right now
   J.careful=true                    time stops the moment something goes wrong, until J.halt is set back to false
   J.on(e=>{})                       hears about anything worth stopping for: {kind:'bad'|'stop',id,title,text}. bad cost something, stop was caught in time.
   J.next()                          the next step of STEPS that is not done
   J.pack()   J.unpack(o)            the whole job as a small plain object, and back. False when it does not add up, and then nothing changed
   J.todo(step)                      the one thing to do next for that step, from whatever state things are in: {say,acts,at,parts}. This is the hint.
   J.help(step)                      do all of it, one thing at a time, without a mistake. Goes back to an earlier step when that one came undone.
   STEPS is the whole job in order. The guided run, the hints, the written version and the tests all read it.
   A step is done when the job says so, however the student got there. go() is the short way there, for starting a chapter part way in. */
(function(root){
'use strict';
const M=typeof module!=='undefined'?require('./model.js'):root.Bench.model;
const PLATE=6.5,LINE=25,COVERS=15,PER=.6,TARGET=PLATE+(LINE-COVERS)*PER/16;   // pounds, feet, ounces a foot
const oz=lb=>{const o=M.lboz(Math.max(0,lb));return `${o.lb} lb ${o.oz} oz`},r1=v=>Math.round(v*10)/10,OPEN=.05;
/** The cylinders on the truck. sg is how heavy the liquid is against water. */
const TANKS={A:{tag:'R-410A',lb:12.4,sg:M.SG,note:'12.4 lb of R-410A in it'},B:{tag:'R-410A',lb:37.4,sg:M.SG,note:'37.4 lb of R-410A in it'},C:{tag:'R-22',lb:8.2,sg:1.19,note:'8.2 lb of R-22 in it'}};
const psi=p=>{const g=M.gauge(p),v=Math.round(g.v);return g.unit==='psig'||!v?`${Math.max(0,g.unit==='psig'?v:0)} psig`:`${v} in Hg`},um=v=>Math.round(v).toLocaleString('en-US');
/** Nitrogen test pressure, psig: the plate's limit on the low side, and how close to it counts. How deep the vacuum has to go so the ten minute test stays under HOLD microns. */
const TEST={at:250,low:240,high:257},DEEP=256,HOLD=500,AIR=760000;
/** Room inside the gauge set, the yellow hose and the red hose, cubic feet: two 5 ft hoses with a 1/4 inch bore and a little in the gauge set. Full of liquid R-410A at 80 °F that is about 4 oz. BIT is the regulator turned in just far enough to break a vacuum, about 2 psig. */
const HOSES=.00377,FULL=HOSES*M.rhoL(80),BIT=.005;

function start(){return{t:0,out:'recover',wear:{glasses:false,gloves:false},tool:{suction:false,liquid:false},core:{suction:true,liquid:true},ball:{suction:1,liquid:1},
 hose:{blue:null,red:null,yellow:null,out:null,vac:null,gauge:null},knob:{low:0,high:0},air:{feed:true,out:true,fresh:true},
 tank:null,valve:{vapor:0,liquid:0},scale:{on:false,zero:0},mac:{on:false,input:'closed',output:0,trip:false,cleared:false,ran:false,low:false},
 n2:{gas:null,valve:0,screw:0,loose:false,out:0},drier:'old',pump:{on:false,valve:0,ballast:0,wet:0,oil:'clear'},
 fresh:{out:false,flip:false,valve:0,lb:25,given:0},line:0,sys:M.system({lb:TARGET,amb:80,held:0,gassy:0}),cyl:M.cylinder({lb:12.4}),
 best:null,test:null,quiet:0,sat:0,vented:0,liquid:false,rate:0,did:{},rec:{},events:[]}}

/* Every mistake that matters, and what it teaches. */
const WHY={
 bare:['Gloves and glasses first','Liquid R-410A boils at about 60 below zero. One spurt from a hose end can freeze skin or an eye.'],
 vent:['Refrigerant in the air',x=>`That valve was open with nothing on the other end. ${x} went into the air before you shut it. Knowingly venting refrigerant breaks the Clean Air Act. Connect both ends first, then open.`],
 pulled:['You opened a live connection',x=>`That hose still had pressure behind it. ${x} sprayed out before you got the valve shut. Close the valve at the tool first, then take the hose off.`],
 n2out:['That was still under pressure',x=>`There was ${x} of nitrogen behind it. A loose hose or fitting can whip hard enough to hurt you. Shut the valves, let the nitrogen out slowly, then take things apart.`],
 toolOpen:['Shut the tool valve first','The rod and its cap come off the core tool before a hose goes on. With that valve open, the pressure comes out with them. Shut the valve on the tool, put the hose on, then open it.'],
 notZero:['The scale is not zeroed',x=>`Start now and nobody will know how much ${x}. Set the cylinder on the scale and zero it first.`],
 trip:['The machine shut itself off','It pushed against a closed valve until the high pressure switch opened at 550 psig. Find the closed valve between the outlet and the cylinder, open it, then press reset.'],
 air:['Air went into the cylinder','Those hoses were full of air. It cannot turn to liquid in the cylinder, so it takes up room and raises the pressure. A little each time adds up. Purge every hose first.'],
 airPump:['The inlet was open to the air','Nothing was on the machine inlet, so it pulled in air and pumped it into the cylinder. Air cannot turn to liquid in there. It takes up room and raises the pressure. Connect the yellow hose first.'],
 cylOpen:['The cylinder was open',x=>`That valve on the cylinder had nothing connected to it. ${x} came back out before you shut it. Open a cylinder valve only when its hose is on, and shut it before the hose comes off.`],
 mixed:['That cylinder holds R-22','One refrigerant to a cylinder. A mix is very hard to separate. A reclaimer may refuse it or charge you to destroy it.'],
 room:['Not enough room in that one',x=>`It already holds 37.4 lb and may hold 40.4. This job needs about ${x}. Pick a cylinder with space.`],
 over:['Past 80 percent',x=>`The cylinder is over its limit. Liquid swells as it warms, and at ${x} °F this one would have no space left. Shut off and switch cylinders.`],
 relief:['The relief valve opened','The cylinder filled with liquid and had no vapor space left. Pressure passed 600 psig and the relief valve let refrigerant out. That is what the 80 percent limit prevents.'],
 left:['Refrigerant left in the machine','You unhooked the machine without clearing it. A few ounces of liquid were still inside, and they went in the air. Turn it to purge first and let it pump itself out.'],
 coreOut:['The core was still out',x=>`There was nothing left in that port to hold the pressure. ${x} blew out with the tool. Put the core back and seat it before the tool comes off.`],
 n2mix:['There is still refrigerant in there',x=>`The system holds ${x} of R-410A. Nitrogen mixes into it, and then the mix has to be recovered too. You shut the gauge set in time. Take the refrigerant out first.`],
 early:['You opened it under pressure',x=>`${x} went into the air. This unit has to be at 0 psig before you open it.`],
 tooSoon:['You did not wait',x=>`The gauge read 0 psig, but refrigerant was still boiling out of the oil. ${x} went into the air. Stop the machine and watch the gauges for five minutes. If pressure comes back, recover again.`],
 suck:['It pulled in outside air','The system was in a vacuum when you opened it, so it drew in air and the water that air carries. Bring it up to 0 psig with dry nitrogen first.'],
 oxygen:['Stop. That is oxygen','Oxygen under pressure can make compressor oil explode. Use dry nitrogen with a regulator. Never oxygen and never shop air.'],
 slam:['Full pressure hit the regulator','Its screw was turned in when you opened the tank. Back the screw out until it feels loose, then open the tank valve slowly.'],
 pop:['The relief valve opened','You went past 250 psig, the design pressure on the data plate. The relief valve let gas out before the indoor coil could burst. It is the backup for a regulator that fails, so never count on it. You turned the regulator back to 250.'],
 burst:['Past the data plate','The plate gives the low side a design pressure of 250 psig. Go past it and you can burst the indoor coil. You turned the regulator back to 250.'],
 trapped:['Those hoses were full of liquid',x=>`${x} of R-410A was still in the gauge set and hoses. Some sprayed out, and it is so cold it freezes skin. Liquid shut in a hose is dangerous too. It swells as it warms and can burst the hose. Next time recover it first.`],
 pullBack:['That takes the new charge back out','The valve on the core tool was open, so the machine was pulling on the system. You shut the machine off and closed the tool. Only the hoses need to be emptied.'],
 notYet:['The test is not over','Shut the nitrogen off, let the system sit for fifteen minutes and soap every joint you touched. Then let the nitrogen out.'],
 backward:['The arrow points the wrong way','Liquid flows from the outdoor unit toward the house. The arrow has to point the same way.'],
 blown:['The pump took pressure',x=>`The system was still at ${x}. That blows oil out of the pump. Let the nitrogen out first.`],
 openEnd:['The gauge set is open to the air','Outside air was coming in through the gauge set as fast as the pump took it out. You shut the valves on the gauge set. Now it can pull down.'],
 back:['Air and pump oil went the wrong way','You stopped the pump with the valves open, and the vacuum pulled them back into the system. Close the valve at the core tool first, then the valve at the pump. Then switch the pump off. Now the system has to be pulled down again.'],
 backIn:['The pump was not running','You opened the valve to a pump that was off, and the vacuum pulled air and pump oil back into the system. Start the pump first, then open the valve. Now the system has to be pulled down again.'],
 lost:['The vacuum is gone','A hose came off while the system was in a vacuum, so air and the water in it went in. Shut the valve on the core tool before you take a hose off. Now the system has to be pulled down again.'],
 gaugeOff:['The vacuum is gone','The micron gauge came off while the system was in a vacuum, so air and the water in it went in. Let refrigerant bring the system just above 0 psig first. Then the gauge can come off. Now the system has to be pulled down again.'],
 milky:['The pump oil is milky','It is full of water, and water in the oil keeps boiling inside the pump. It cannot pull deep like this. Change the oil. Next time open the gas ballast while the system is wet.'],
 soon:['It did not hold',x=>`It climbed to ${x} microns in ten minutes, and it has to stay under 500. Water is still leaving the oil. Start the pump, open the valve and pull deeper this time.`],
 leaky:['It kept climbing',x=>`It went up to ${x} microns in ten minutes and never leveled off. That is a leak. Go back to nitrogen and bubbles and find it.`],
 gaugeAtPump:['The gauge is at the pump','There it reads the pump, not the system. The far end of the hose can be many times higher. Put it on the core tool.'],
 untested:['Nobody has tested it yet','Without a standing test nobody knows if this system is dry and tight. Water and new oil make acid. Cut the pump off and watch the micron gauge for ten minutes before you charge.'],
 vaporCharge:['Vapor is coming out','Upright, this cylinder gives vapor. R-410A is a blend and goes in as liquid. You shut the valve again. Turn the cylinder over first.'],
 lowSide:['Not on the suction side','The big line leads straight to the compressor. Liquid that lies there can wreck it at the first start. You shut the blue valve. Charge on the red side.'],
 airIn:['Air went in with the charge','The gauge set and its hoses were full of air, and you pushed it into a clean system. Air does not turn to liquid. It raises head pressure, and the water in it makes acid. Next time let a little refrigerant push the air out at the end of the red hose first.'],
 gaugeHigh:['The micron gauge is still on','Pressure can ruin it. One common model is only good to 72 psi. You shut the valve in time and took the gauge off. Next time let in a little, stop just above 0 psig, take the gauge off, then go on.'],
 overcharge:['Too much refrigerant',x=>`You are ${x} over, and you shut the valve. Extra charge raises head pressure and can flood the compressor. On a real job you recover the difference. Slow down for the last half pound.`],
 undercharge:['Short on charge',x=>`It still needs ${x}. A low charge starves the coil and overheats the compressor. Weigh in the rest before you close the record.`]
};

/* The charge a student works out. Two ways to get it wrong, and why. */
const CHARGES=[[PLATE,'That is the plate charge. It covers 15 feet of line, and this line set is 25 feet. Add for the extra feet.'],[TARGET,''],[PLATE+LINE*PER/16,'That adds 0.6 oz for all 25 feet. The plate charge already covers the first 15.']];

function job(o={}){
 const J={},ears=[],S=J.S=start();
 const event=(id,x,kind,t)=>{const [title,why]=WHY[id];return{t,kind,id,title,text:typeof why==='function'?why(x):why,...(x===undefined?{}:{x})}},tell=(id,x,kind='bad')=>{const e=event(id,x,kind,S.t);S.events.push(e);if(kind==='bad'&&J.careful)J.halt=true;for(const f of ears)f(e);return e};
 const no=(id,x)=>({ok:false,say:tell(id,x,'stop').text}),not=say=>({ok:false,say}),P=()=>M.systemP(S.sys),G=()=>M.psig(P()),live=()=>G()>1,deep=()=>G()<-1;
 const spill=lb=>{lb=Math.min(lb,Math.max(0,S.sys.lb));S.sys.lb-=lb;S.sys.inOil=Math.min(S.sys.inOil,S.sys.lb);S.vented+=lb;return oz(lb)};
 /** Is a side open to the gauge set? Only once the core is out and the valve on its tool is open. */
 const through=k=>S.tool[k]&&S.ball[k]>OPEN&&!S.core[k],lowOn=()=>S.hose.blue==='suction'&&through('suction'),highOn=()=>S.hose.red==='liquid'&&through('liquid'),feeds=()=>S.knob.low>OPEN&&lowOn()||S.knob.high>OPEN&&highOn();
 const hosed=k=>k==='suction'?S.hose.blue==='suction'||S.hose.vac==='pump':S.hose.red==='liquid',cores=()=>S.core.suction||S.core.liquid,path=()=>S.mac.output>OPEN&&!!S.hose.out&&S.valve[S.hose.out]>OPEN,limit=()=>M.capacity({wc:S.cyl.wc,tare:S.cyl.tare});
 const onScale=()=>S.out==='charge'?S.fresh.out?S.fresh.lb+8:0:S.tank?S.cyl.lb+S.cyl.tare:0,holds=()=>S.mac.t0!==undefined&&!S.mac.cleared;
 const sealed=()=>S.drier==='new',inlet=()=>S.hose.vac==='pump'&&S.ball.suction>OPEN&&S.pump.valve>OPEN,gasOn=()=>S.n2.valve>OPEN&&S.n2.screw>.003&&S.hose.yellow==='n2'&&feeds(),bleeding=()=>S.n2.loose&&S.hose.yellow==='n2'&&feeds();
 const good=()=>!!S.test&&S.test.ok===true,held=()=>!!S.did.soap&&!!S.did.sat,going=()=>S.mac.on&&!S.mac.trip&&S.mac.input==='recover'&&path()&&S.hose.yellow==='in'&&feeds();
 const filling=()=>S.fresh.valve>OPEN&&S.hose.yellow==='fresh'&&S.fresh.flip,charging=()=>S.hose.yellow==='fresh'&&S.knob.high>OPEN&&highOn()&&(filling()||S.line>.01);
 /** The new cylinder fills the hoses it can reach. Once the way into the system is open, that counts as part of the charge, because the hoses were already full when the scale was zeroed. */
 const fill=()=>{const want=FULL*(S.knob.high>OPEN&&S.hose.red?1:.5),d=want-S.line;if(filling()&&d>0){S.line=want;S.fresh.lb-=d;S.did.empty=false;if(charging())S.fresh.given+=d}};
 /** All of it is in the air. The steps nobody did are marked, so they never count as done. */
 const forfeit=lost=>{for(const s of STEPS)if(s.part===1&&!s.done(S,J))S.did['no_'+s.id]=true;if(lost>1)S.did.ventAll=true};
 /** Whatever the vacuum and its test proved no longer counts. */
 const spoil=()=>{S.best=S.test=null;delete S.rec.low;delete S.rec.stand};
 /** Down to 0 psig, with nitrogen or air making up what is missing. */
 const level=()=>{S.sys.dry=Math.max(0,(M.ATM-M.systemP({...S.sys,dry:0}))*51715);if(sealed())spoil()};
 /** Something came open with pressure behind it. */
 const blowOut=(id,lb)=>{if(S.sys.lb>.1){if(S.sys.lb-lb<.1&&S.drier==='old')forfeit(lb);tell(id,spill(lb));if(S.sys.lb<.1){level();S.did.gone=true}return}const was=psi(P());level();if(held())S.did.release=true;else{S.did.pressed=S.did.soap=false;S.sat=0}tell('n2out',was)};
 /** Something came open in a vacuum: air goes in, and water with it. */
 const letIn=(id='lost')=>{level();S.sys.free+=sealed()?.4:0;tell(sealed()?id:'suck')};
 const backflow=id=>{S.sys.dry=Math.min(AIR,S.sys.dry+250000);S.sys.held+=.3;S.ball.suction=0;spoil();tell(id)};
 /** After every move: what is open that should not be, and what it does. Whoever opened it shuts it again. */
 const check=()=>{
  // The outlet gauge on the regulator holds what is shut in behind it until the bleed valve opens.
  if(S.n2.valve>OPEN)S.n2.out=S.n2.screw*400;else if(S.n2.loose||S.hose.yellow!=='n2')S.n2.out=0;
  if(feeds()&&!S.hose.yellow&&(live()||deep())){S.knob.low=S.knob.high=0;live()?blowOut('vent',.25):letIn()}
  for(const k of ['vapor','liquid'])if(S.tank&&S.out==='recover'&&S.valve[k]>OPEN&&S.hose.out!==k){S.valve[k]=0;S.cyl.lb-=.25;S.vented+=.25;tell('cylOpen',oz(.25))}
  if(S.fresh.valve>OPEN&&S.hose.yellow!=='fresh'){S.fresh.valve=0;S.fresh.lb-=.25;S.vented+=.25;tell('vent',oz(.25))}
  if(bleeding()&&S.sys.lb>.3&&live()){S.n2.loose=false;blowOut('vent',.25)}else if(bleeding()&&deep()){S.n2.loose=false;letIn()}
  if(gasOn()&&S.sys.lb>.3){S.knob.low=S.knob.high=0;tell('n2mix',oz(S.sys.lb),'stop')}
  if(gasOn()&&S.drier==='open'){S.knob.low=S.knob.high=0;return 'The liquid line is still open, so the nitrogen blew straight out. Fit the new drier first.'}
  if(filling()&&S.knob.low>OPEN&&lowOn()){S.knob.low=0;tell('lowSide','','stop')}
  if(charging()&&!good()){S.fresh.valve=S.knob.high=0;tell('untested','','stop')}else if(charging()&&!S.did.tare){S.fresh.valve=S.knob.high=0;tell('notZero','went in','stop')}
  fill();
  if(S.drier==='new'&&S.mac.on&&S.mac.input==='recover'&&S.hose.yellow==='in'&&feeds()&&S.sys.lb>.1){S.mac.on=false;S.ball.suction=S.ball.liquid=0;tell('pullBack','','stop')}
  if(inlet()&&live()){const was=psi(P());level();S.did.release=true;tell('blown',was)}
  if(inlet()&&!S.pump.on&&sealed()&&deep())backflow('backIn')};
 /* ---------- moves ---------- */
 const DO={
  wait(min){J.run(min)},until(m){J.until(r=>r.microns<=m,90)},
  /** Put one set of tools away and bring out the next: recover, nitrogen, evacuate or charge. */
  bring(k){
   if(S.out===k)return;
   if(k==='recover'&&S.drier!=='old'&&S.sys.lb<.1&&S.line<.01)return not('The refrigerant is already out of this one. You do not need the machine now.');
   if((k==='evacuate'||k==='charge')&&S.drier==='old')return not(S.did.weigh?'Not yet. The old drier comes out first, and that lets air back in. The pump and the new charge come after that.':'Not yet. There is refrigerant in the system, and it comes out first.');
   if((k==='evacuate'||k==='charge')&&S.drier==='open')return not('The liquid line is still open. Fit the new drier first.');
   if((k==='evacuate'||k==='charge')&&!held())return not('Test it with nitrogen first. Nitrogen finds a leak in minutes, and the pump takes it all out again afterward.');
   if(k==='evacuate'&&S.sys.lb>.1)return not('The charge is already in. A vacuum pump never goes on a charged system.');
   const was=S.out;if(was==='recover'){if(S.hose.out)DO.hose('out',null);else if(holds()){S.vented+=.2;S.mac.cleared=true;tell('left')}S.mac.on=false}
   if(S.hose.yellow)DO.hose('yellow',null);if(was==='nitrogen')S.n2.valve=0;if(was==='evacuate'){if(S.hose.vac)DO.hose('vac',null);S.pump.on=false;S.pump.valve=0}if(was==='charge')S.fresh.valve=0;
   if(k==='charge'&&!S.did.tare)S.scale.zero=0;S.out=k;if(k==='recover'&&S.drier==='new'){Object.assign(S.mac,{input:'closed',output:0,trip:false,how:null});S.scale.zero=onScale()}},
  wear(k){S.wear[k]=true},
  plate(){S.did.plate=true},
  tool(k,v=true){
   if(!S.wear.glasses||!S.wear.gloves)return no('bare');if(!v&&(k==='suction'&&(S.hose.blue||S.hose.vac)||k==='liquid'&&S.hose.red))return not('Take the hose off that tool first.');
   if(!v&&k==='suction'&&S.hose.gauge==='system'){if(sealed()&&deep())return not('The micron gauge is on that tool. Take the tool off now and air rushes in.');S.hose.gauge=null}
   S.tool[k]=v;if(!v&&!S.core[k]){if(live()){const all=S.sys.lb>.1;blowOut('coreOut',S.sys.lb);if(all&&S.fresh.given){S.fresh.given=0;S.fresh.lb=25;S.did.tare=S.did.over=false}}else if(deep())letIn()}
   if(S.tool.suction&&S.tool.liquid)S.did.tools=true},
  /** Back the core out past the ball valve, then shut the valve. The rod and its cap sit where the hose goes, so it is one or the other. */
  pull(k){if(!S.tool[k])return not('The core tool goes on the port first.');if(hosed(k))return not('Take the hose off that tool first. The rod goes in where the hose is.');S.core[k]=false;S.ball[k]=0;if(!cores())S.did.cores=true},
  /** Push a core back in through its tool. */
  seat(k){if(!S.tool[k])return not('The core tool has to be on the port to put a core back.');if(hosed(k))return not('Shut the tool valve and take the hose off first. The rod goes in where the hose is.');S.ball[k]=1;S.core[k]=true},
  ball(k,v){S.ball[k]=v},
  hose(k,to){
   to=to||null;const was=S.hose[k],side=k==='vac'?'suction':to;if(to===was)return;
   if(to==='ox')return no('oxygen');if((k==='blue'||k==='red')&&to&&(!S.wear.glasses||!S.wear.gloves))return no('bare');
   if(k==='blue'&&to==='liquid'||k==='red'&&to==='suction')return not('Blue is the low side. It goes to the big suction valve. Red goes to the small liquid valve.');
   if(k==='vac'&&to&&S.hose.blue==='suction')return not('The blue hose is on that port. Take it off first.');if(k==='blue'&&to&&S.hose.vac)return not('The vacuum hose is on that port. Take it off first.');
   if(k==='blue'||k==='red'||k==='vac'){
    if(to&&!S.tool[side])return not('Put the core tool on that port first. A hose straight on the port leaves the core in, and the core chokes the flow.');
    if(to&&!S.core[side]&&S.ball[side]>OPEN&&live())return no('toolOpen');
    const from=k==='red'?'liquid':'suction';if(was&&through(from)&&(live()||deep())){S.hose[k]=null;S.ball[from]=0;if(k==='red')S.line=0;live()?blowOut('pulled',.12):letIn()}
    if(k==='red'&&was&&S.line>.01){S.vented+=S.line;const x=oz(S.line);S.line=0;S.did.empty=true;tell('trapped',x)}if(k==='red')S.air.fresh=true}
   if(k==='out'){
    if(to&&!S.tank)return not('There is no cylinder on the scale yet. Pick one first.');
    if(was){const open=S.valve[was]>OPEN,wet=holds();S.mac.on=false;S.mac.output=0;S.valve[was]=0;S.hose.out=null;if(open){S.cyl.lb-=.25;S.vented+=.25;tell('cylOpen',oz(.25))}if(wet){S.vented+=.2;S.mac.cleared=true;tell('left')}}
    if(to)S.air.out=true}
   if(k==='yellow'){if(to==='n2'&&S.line>.01)return not('There is liquid refrigerant in that hose. Recover it before nitrogen goes on.');S.n2.loose=false;if(was==='in'){S.mac.on=false;if(holds()&&S.mac.input!=='closed'){S.vented+=.2;S.mac.cleared=true;tell('left')}}if(was==='n2'&&S.n2.valve>OPEN&&S.n2.screw>OPEN){S.n2.valve=0;if(!(feeds()&&live()))tell('n2out',`${Math.round(S.n2.screw*400)} psig`)}if(to==='n2')S.n2.gas='nitrogen';if(to==='in'||to==='n2')S.air.feed=S.line<.01;if(to==='fresh')S.air.fresh=true}
   if(k==='gauge'&&was==='system'&&sealed()&&deep()&&S.sys.lb<.01)letIn('gaugeOff');
   S.hose[k]=to;if(k==='gauge'&&to==='pump')tell('gaugeAtPump','','stop')},
  knob(k,v){S.knob[k]=v},
  purge(k){
   if(k==='feed'){if(S.hose.yellow!=='in')return not('Put the yellow hose on the machine first.');if(!feeds())return not('Nothing is pushing the air out yet. Crack the blue valve on the gauge set first.');if(G()<.3)return not(`The system is at ${psi(P())}, so there is no pressure to push the air out.`);S.sys.lb-=.006}
   if(k==='out'){if(!S.hose.out)return not('Put the gray hose on the cylinder first.');if(!(S.valve[S.hose.out]>OPEN))return not('Nothing is pushing the air out yet. Crack the valve on the cylinder first.')}
   if(k==='fresh'){if(S.hose.yellow!=='fresh')return not('Put the yellow hose on the new cylinder first.');if(S.hose.red!=='liquid')return not('The red hose is off. The air has to go out at the end of it, so put it on the liquid tool first.');if(S.ball.liquid>OPEN)return not('The liquid tool is open. Shut its valve first, or the air goes into the system.');
    if(!(S.fresh.valve>OPEN))return not('Nothing is pushing the air out yet. Crack the valve on the new cylinder first.');if(!(S.knob.high>OPEN))return not('The red valve on the gauge set is shut, so nothing gets to the red hose. Open it first.');S.fresh.lb-=.006;if(S.sys.lb<.01)S.did.tare=false}
   S.air[k]=false},
  tank(k){if(k==='C')return no('mixed');if(k==='B'&&!o.loose)return no('room',oz(TARGET));S.tank=k;S.cyl=M.cylinder({lb:TANKS[k].lb});S.scale.zero=0;S.valve.vapor=S.valve.liquid=0},
  scale(){S.scale.on=true},zero(){if(!onScale())return not('There is nothing on the scale yet.');S.scale.on=true;S.scale.zero=onScale();if(S.out!=='charge'){S.did.zero=true;S.rec.from=S.cyl.lb}else S.did.tare=true},
  valve(k,v){S.valve[k]=v},output(v){S.mac.output=v},input(m){S.mac.input=m;if(m==='purge'&&!S.mac.on&&holds())return{note:'Now switch it on. It pumps itself out into the cylinder.'}},/** The bleed valve under the regulator, opened with the tank shut. That is where test nitrogen goes out. S.n2.loose: it is open. */
  loose(v){if(v&&S.hose.yellow!=='n2')return not('The yellow hose is not on the regulator.');if(v&&S.n2.valve>OPEN)return not('The tank is still open. Shut its valve first, or you let out the whole tank.');if(v&&sealed()&&G()>=TEST.low&&!held())return no('notYet');S.n2.loose=v},
  reset(){S.mac.trip=false;S.mac.how=null},
  power(on){if(on&&S.mac.trip)return not('The high pressure switch is open. Clear the blocked path, then press the red reset button.');if(on&&!S.did.zero&&!S.did.weigh)return no('notZero','came out');S.mac.on=on;if(on&&S.mac.input==='closed')return{note:'It is running, but the inlet valve is shut. Nothing comes in.'}},
  weigh(){
   if(S.drier==='old'&&G()>.5)return not(`Not yet. The system is at ${psi(P())}, and the rule for this unit is 0 psig. Keep recovering.`);if(S.drier==='old'&&!S.did.waited)return not('Not yet. Leave the machine off and watch the gauges for five minutes. Refrigerant is still boiling out of the oil.');
   if(!S.mac.cleared)return not('There is still refrigerant inside the machine. Purge it into the cylinder first, so it gets weighed too.');S.rec.recovered=S.cyl.lb-(S.rec.from??S.cyl.lb);S.rec.level=psi(P());S.did.weigh=true},
  gas(k){if(k==='oxygen')return no('oxygen');S.n2.gas=k},
  n2valve(v){if(v>OPEN&&S.n2.loose)return not('The bleed valve under the regulator is open. Shut it first.');if(v>OPEN&&!(S.n2.valve>OPEN)&&S.n2.screw>OPEN)tell('slam');S.n2.valve=v},
  screw(v){S.n2.screw=v;if(v*400>TEST.at+5){S.n2.screw=TEST.at/400;tell(S.n2.valve>OPEN?'pop':'burst','',gasOn()?'bad':'stop')}},
  open(){
   if(!S.wear.glasses||!S.wear.gloves)return no('bare');if(S.drier!=='old')return;S.mac.on=false;
   if(G()>2.5){if(S.sys.lb>.15)forfeit(S.sys.lb),tell('early',spill(Math.max(0,S.sys.lb-.09)));else tell('n2out',psi(P()))}else if(deep()){tell('suck');S.sys.free+=1.5}else if(S.mac.ran&&!S.did.waited&&S.sys.lb>.1)tell('tooSoon',spill(S.sys.lb));
   S.drier='open';S.sys.lb=0;S.sys.inOil=0;S.sys.dry=AIR;S.sys.gassy=300000;S.sys.held=o.held??.4;S.sys.vapor=0},
  drier(way){if(S.drier!=='open')return not('Open the nuts and take the old one out first.');if(way==='backward')return no('backward');S.drier='new'},
  soap(){if(G()<TEST.low)return{note:`No bubbles at ${psi(P())}. Bring it up to ${TEST.at} psig and soap it again. A small leak only shows at full test pressure.`};S.did.soap=true;return{note:'Not a bubble grows on any joint you touched.'}},
  pump(on){const was=S.pump.on;S.pump.on=on;if(!on&&was&&inlet()&&sealed()&&S.sys.dry<500000)backflow('back')},
  pumpValve(v){S.pump.valve=v},ballast(v){S.pump.ballast=v},oil(){S.pump.wet=0;S.pump.oil='clear';S.did.milky=false},
  hold(){
   if(S.hose.gauge!=='system')return not(S.hose.gauge?'The gauge is at the pump. With the valve shut it cannot see the system. Put it on the core tool.':'There is no micron gauge on the system yet. Put it on the core tool first.');
   S.test={t0:S.t,list:[{t:0,m:S.sys.dry+S.sys.vapor}]};S.rec.low=S.sys.dry+S.sys.vapor},
  fresh(out){S.fresh.out=out;S.scale.on=true},flip(v){S.fresh.flip=v},
  freshValve(v){S.fresh.valve=v;if(v>OPEN&&!S.fresh.flip&&S.hose.yellow==='fresh'){S.fresh.valve=0;tell('vaporCharge','','stop')}},
  target(lb){const c=CHARGES.find(c=>Math.abs(c[0]-lb)<.03);if(!c||c[1])return not(c?.[1]||'Take the plate charge and add 0.6 oz for every foot past 15.');S.did.target=true;return{note:`Right. 10 extra feet at 0.6 oz is 6 oz. Weigh in ${oz(TARGET)}.`}},
  finish(){const d=S.sys.lb-TARGET;if(d<-.07)return no('undercharge',oz(-d));if(S.line>.01)return not(`The gauge set and hoses still hold ${oz(S.line)} of liquid. Recover it before you close the record.`);S.rec.charge=S.fresh.given;S.did.finish=true},
  caps(){if(S.tool.suction||S.tool.liquid||cores()!==true||!S.core.suction||!S.core.liquid)return not('Put both cores back and take both tools off first.');S.did.caps=true}
 };
 J.act=(k,...a)=>{const f=DO[k];if(!f)throw Error('no move '+k);const r=f(...a);if(r?.ok===false)return r;const note=check()||r?.note;return note?{ok:true,note}:{ok:true}};
 /* ---------- time ---------- */
 function machine(h){
  const m=S.mac,to=path();
  if(m.on&&m.input==='purge'&&to&&(m.clearing=(m.clearing||0)+h)>.5)m.cleared=true;
  if(S.drier==='new')return emptying(h);if(S.drier!=='old')return;
  if(m.on&&!m.trip&&m.input==='recover'&&S.hose.yellow!=='in'&&to){m.on=false;S.cyl.air+=.6;tell('airPump')}
  else if(m.on&&!m.trip&&m.input==='recover'&&S.hose.yellow==='in'&&feeds()&&m.output>OPEN&&!S.hose.out){m.on=false;m.output=0;tell('vent',spill(.4))}
  if(m.on&&!m.trip&&(m.input==='recover'||m.input==='purge'&&!to&&holds())){
   const f=S.hose.yellow==='in'&&feeds();if(m.input==='recover'&&f){m.t0??=S.t;m.cleared=false;m.clearing=0}
   const how=m.how||(m.how={});Object.assign(how,{on:f||!to,out:to,cores:cores(),from:S.knob.high>OPEN&&highOn()?'liquid':'vapor'});
   const r=M.recover(S.sys,S.cyl,how,h);S.rate=r.rate;S.liquid=r.liquid;S.vented+=r.vented;
   if(r.lb>0){m.ran=true;if(S.air.feed||S.air.out){S.cyl.air+=.4;tell('air');S.air.feed=S.air.out=false}}
   if(r.trip){m.trip=true;m.on=false;S.rate=0;tell('trip')}if(r.relief&&!S.did.relief){S.did.relief=true;tell('relief')}
   if(S.cyl.lb>limit().net+.05&&!S.did.full){S.did.full=true;tell('over',Math.round(M.fullAt(S.cyl.lb,S.cyl.wc)||0))}}
  else M.settle(S.sys,h);
  // Off and quiet for five minutes tells whether the oil is still giving refrigerant back.
  if(m.ran){if(G()<=.5)m.low=true;if(S.rate>0)S.quiet=0;else{S.quiet+=h;if(m.low&&G()>.5)S.rec.back=Math.max(S.rec.back||0,G());if(S.quiet>4.95&&m.low&&G()<=.5)S.did.waited=true}}}
 /** The charge is in and the machine is back to pull the liquid out of the gauge set and its hoses. */
 function emptying(h){
  const m=S.mac;if(!m.on||m.trip||m.input!=='recover'||S.hose.yellow!=='in')return;
  if(!path()){m.trip=true;m.on=false;tell('trip');return}
  const d=Math.min(.6*h,Math.max(0,S.line-(S.knob.high>OPEN?0:FULL/2)));if(!d)return;
  if(S.air.out){S.cyl.air+=.4;S.air.out=false;tell('air')}
  m.t0??=S.t;m.cleared=false;m.clearing=0;S.line-=d;S.cyl.lb+=d;S.rate=d/h;S.rec.hoses=(S.rec.hoses||0)+d;if(S.line<.01){S.line=0;S.did.empty=true}}
 /** Closed up again: nitrogen first, then the vacuum, then the charge. */
 function closed(h){
  const y=S.sys;
  if(gasOn()&&y.lb<.01){const to=(S.n2.screw*400+14.696)*51715;if(to>y.dry+1){spoil();y.dry+=(to-y.dry)*(1-Math.exp(-h/.25))}}
  else if(y.dry>800000&&y.leak)y.dry=(M.testHold(M.psig(y.dry/51715),h,y.leak*8)+14.696)*51715;
  if(y.lb<.01&&G()>=TEST.low&&G()<=TEST.high){S.did.pressed=true;if(gasOn())S.sat=0;else if((S.sat+=h)>14.95&&!S.did.sat){S.did.sat=true;S.rec.test=G()}}
  if(y.lb<.01&&y.dry<790000){
   if(S.pump.on&&inlet()&&feeds()&&!S.hose.yellow){S.knob.low=S.knob.high=0;tell('openEnd','','stop')}
   const r=M.evacuate(y,{path:M.path(J.rig()),open:!!inlet(),on:S.pump.on,pump:S.pump},h);S.atPump=r.pump;S.pump.oil=S.pump.wet>.5?'milky':S.pump.wet>.15?'cloudy':'clear';if(S.pump.wet>.6&&!S.did.milky){S.did.milky=true;tell('milky')}
   if(S.pump.on&&inlet())S.best=r.system}
  if(charging()){
   if(S.air.fresh){S.air.fresh=false;y.dry+=6000;tell('airIn')}fill();
   // With the cylinder shut, only what sits in the hoses runs in.
   if(!filling()){if(P()<M.psat(80)*.8){y.lb+=S.line;S.line=0}}else{const r=M.charge(y,{supply:80,open:S.fresh.valve},h);S.fresh.lb-=r.lb;S.fresh.given+=r.lb;S.rate=r.rate;S.liquid=true;if(y.lb>TARGET+.07&&!S.did.over){S.did.over=true;S.fresh.valve=0;tell('overcharge',oz(y.lb-TARGET))}}}
  if(S.hose.gauge==='system'&&G()>72){S.hose.gauge=null;S.fresh.valve=S.n2.valve=0;tell('gaugeHigh','','stop')}
  if(S.test&&!S.test.over&&inlet())S.test=null;   // opened to the pump again: that is not a test
  if(S.test&&!S.test.over&&S.fresh.given<.001){const t=S.t-S.test.t0,l=S.test.list;if(t-l.at(-1).t>=.499)l.push({t:r1(t),m:y.dry+y.vapor});if(l.at(-1).t>=9.9){const k=S.rec.stand=J.judge();S.test.over=true;S.test.ok=k.kind==='tight';if(!S.test.ok){S.best=null;tell(k.kind==='leak'?'leaky':'soon',um(k.end),'stop')}}}}
 J.run=min=>{for(let left=min;left>1e-9&&!J.halt;){const h=Math.min(left,.1);left-=h;S.t+=h;S.rate=0;S.liquid=false;const old=S.drier==='old';machine(h);
  M.warm(S.cyl,h);if(old&&gasOn()){const to=S.n2.screw*400+14.75,p=P();if(p<to)S.sys.dry+=(to-p)*51715*(1-Math.exp(-h/.25));if(G()>-1)S.did.broken=true}
  // The bleed valve under the regulator is open: nitrogen goes out there until the gauges read 0 psig.
  if(bleeding()&&S.sys.lb<.31&&G()>0){const to=Math.max(0,AIR-(P()*51715-S.sys.dry));S.sys.dry=to+(S.sys.dry-to)*Math.exp(-h/(.25+.1/Math.max(S.knob.low,S.knob.high)));if(G()<.7){level();if(held())S.did.release=true;else if(sealed()){S.did.pressed=S.did.soap=S.did.sat=false;S.sat=0}}}
  if(sealed())closed(h)}
  return J.read()};
 /** How the pump is piped to the system right now. */
 J.rig=()=>({bore:o.bore||'1/2',feet:6,cores:S.core.suction?1:0,via:'direct'});
 J.read=()=>{const p=P(),vac=S.sys.dry+S.sys.vapor+S.sys.lb*1e9,g=x=>M.gauge(x).n,tk=M.cylinderP(S.cyl);return{t:S.t,p,low:lowOn()?g(p):0,high:highOn()?g(p):S.line>FULL*.6||S.line&&S.hose.yellow==='in'?hoseP():0,line:S.line,sys:g(p),tank:S.tank?M.psig(tk):0,tankF:S.cyl.T,share:M.liquid(S.cyl),fill:S.cyl.lb/(S.cyl.wc*M.SG),
  head:S.mac.on&&path()?M.psig(tk)+4:S.mac.how?.head?M.psig(S.mac.how.head):path()?M.psig(tk):0,suck:S.mac.input==='purge'&&holds()&&S.mac.t0!==undefined?M.psig(tk)*Math.max(0,1-(S.mac.clearing||0)/.5):S.hose.yellow!=='in'?0:feeds()?g(p):hoseP(),scale:S.scale.on?onScale()-S.scale.zero:0,got:S.cyl.lb-(S.rec.from??S.cyl.lb),rate:S.rate,liquid:S.liquid,
  microns:Math.min(AIR,vac),gauge:S.hose.gauge==='pump'?S.atPump??AIR:Math.min(AIR,vac),n2:S.n2.out,trip:S.mac.trip,get boils(){return M.boils(Math.min(AIR,vac))},room:limit().net-S.cyl.lb,charge:S.sys.lb}};
 const hoseP=()=>S.line>0?Math.max(0,M.psig(M.press(S.line,HOSES,80))):0;
 J.judge=()=>S.test?M.judge(S.test.list,HOLD):null;J.on=f=>{ears.push(f);return J};J.psi=psi;J.oz=oz;J.limit=limit;Object.assign(J,{lowOn,highOn,feeds,going,good,held,hosed,psig:G});
 /** Run until something is true, or until time is up. */
 J.until=(f,most=60,step=.1)=>{let t=0;while(t<most&&!J.halt&&!f(J.read(),S)){J.run(step);t+=step}return t};
 J.next=()=>S.did.finish&&S.did.caps?undefined:STEPS.find(s=>!s.done(S,J));
 J.todo=s=>s.needs.find(n=>!n.ok(S,J));
 J.help=s=>{for(let i=0;i<150&&!s.done(S,J);i++){const n=J.todo(J.next()||s);if(!n)break;if(typeof n.acts==='function')n.acts(J,S);else for(const m of n.acts)J.act(...m)}return s.done(S,J)};
 /** Numbers are rounded, and the long curve of the micron gauge stays behind. What is left is about 1,600 characters, so it fits in a record and goes along in a student's file. */
 J.pack=()=>{const {trace,traceT,events,test,...s}=S;return JSON.parse(JSON.stringify({...s,events:events.slice(-24).map(e=>[Math.round(e.t),e.kind,e.id,...(e.x===undefined?[]:[e.x])]),...(test?{test:{t0:test.t0,list:test.list.slice(-24).map(p=>[p.t,Math.round(p.m)]),...(test.over?{over:true,ok:!!test.ok}:{})}}:{})},(k,v)=>typeof v==='number'&&!Number.isInteger(v)?+v.toPrecision(7):v))};
 /** It may come from a file somebody changed. Only plain values in the places where they belong get in. */
 J.unpack=o=>{
  const plain=(v,d=0)=>v===null||typeof v==='boolean'||Number.isFinite(v)||typeof v==='string'&&/^[\w .,%\u00b0-]{0,24}$/.test(v)||d<4&&!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,x])=>/^\w{1,12}$/.test(k)&&k!=='__proto__'&&plain(x,d+1));
  const like=(a,b)=>Object.keys(a).every(k=>k in b&&(a[k]===null||b[k]===null||typeof a[k]===typeof b[k])&&(!a[k]||typeof a[k]!=='object'||!!b[k]&&like(a[k],b[k]))),had={...S};
  try{
   const base=start(),{events,test,...s}=o;delete base.events;delete base.test;if(!plain(s)||!like(base,s)||!Array.isArray(events)||events.length>24)return false;
   const list=events.map(([t,kind,id,x])=>{if(!Object.hasOwn(WHY,id)||!['bad','stop'].includes(kind)||!Number.isFinite(t)||x!==undefined&&!plain(x))throw 0;return event(id,x,kind,t)}),hold=test?{t0:+test.t0,list:test.list.slice(0,24).map(([t,m])=>{if(!Number.isFinite(t)||!Number.isFinite(m))throw 0;return{t,m}}),...(test.over===true?{over:true,ok:test.ok===true}:{})}:null;
   for(const k in S)delete S[k];Object.assign(S,s,{events:list,test:hold});const r=J.read();for(const x of STEPS)x.done(S,J);if([r.p,r.sys,r.scale,r.share,r.microns].every(Number.isFinite))return true}catch{}
  for(const k in S)delete S[k];Object.assign(S,had);return false};
 if(o.at)for(const s of STEPS.slice(0,o.at))s.go(J);
 return J}

/* ---------- the job in order ---------- */
/* One thing a step still needs: is it so already, what to say, the moves (or a stretch of time), and where it is done. */
const need=(ok,say,acts,at,...parts)=>({ok,say,acts,at,parts}),A=(J,...m)=>{for(const x of m)J.act(...x)};
const SIDE={suction:{tool:'coreBody',rod:'coreRod',valve:'coreValve',hose:'blue',line:'hoseBlue',knob:'low',wheel:'lowKnob',color:'blue',on:J=>J.lowOn()},liquid:{tool:'coreBody2',rod:'coreRod2',valve:'coreValve2',hose:'red',line:'hoseRed',knob:'high',wheel:'highKnob',color:'red',on:J=>J.highOn()}};
/** Open from the port to the gauge set, on one side, from any state. */
const hook=k=>{const q=SIDE[k],Hose=q.color==='blue'?'Blue':'Red';return[
 need(S=>S.tool[k],`Thread the core tool onto the ${k} port.`,[['tool',k]],'unit',q.tool),
 need((S,J)=>!S.core[k]||!J.hosed(k),`The core is still in that port. Take the ${q.color} hose off, so the rod can go in.`,[['hose',q.hose,null]],'gauges',q.line),
 need(S=>!S.core[k],`Pull the core on the ${k} side.`,[['pull',k]],'unit',q.rod),
 need(S=>S.hose[q.hose]||S.ball[k]<OPEN,`Shut the valve on the ${k} tool before a hose goes on.`,[['ball',k,0]],'unit',q.valve),
 need(S=>S.hose[q.hose],`${Hose} hose to the ${k} valve.`,[['hose',q.hose,k]],'gauges',q.line),
 need(S=>S.ball[k]>OPEN||S.hose.yellow||S.knob[q.knob]<OPEN,`Shut the ${q.color} valve on the gauge set first. The yellow hose is not on anything yet.`,[['knob',q.knob,0]],'gauges',q.wheel),
 need(S=>S.ball[k]>OPEN,`Open the valve on the ${k} tool.`,[['ball',k,1]],'unit',q.valve)]};
/* Before one set of tools goes away: nothing under pressure, nothing open, no refrigerant left in the machine. */
const wet=S=>S.out==='recover'&&S.mac.t0!==undefined&&!S.mac.cleared,rec=S=>S.out!=='recover',calm=J=>Math.abs(J.psig())<1;
const CLEAR=[need(S=>!wet(S)||S.valve[S.hose.out]>OPEN,'Open the valve on the cylinder. The machine has to pump itself out into it.',(J,S)=>J.act('valve',S.hose.out,1),'cylinder','tankVapor'),need(S=>!wet(S)||S.mac.output>OPEN,'Open the outlet valve on the machine. It has to pump itself out.',[['output',1]],'machine','recOutput'),
 need(S=>!wet(S)||S.mac.input==='purge','There is still refrigerant in the machine. Turn the inlet valve to purge.',[['input','purge']],'machine','recInput'),need(S=>!wet(S)||!S.mac.trip,'Press the red reset button on the machine.',[['reset']],'machine','recReset'),need(S=>!wet(S)||S.mac.on,'Switch it on. It pumps itself out into the cylinder.',[['power',true]],'machine','recPower'),
 need(S=>!wet(S),'Give it a minute to clear.',J=>J.run(1),'machine','recHigh'),need(S=>rec(S)||!S.mac.on,'Switch the machine off.',[['power',false]],'machine','recPower'),need(S=>rec(S)||S.valve.vapor<OPEN,'Shut the vapor valve on the cylinder.',[['valve','vapor',0]],'cylinder','tankVapor'),need(S=>rec(S)||S.valve.liquid<OPEN,'Shut the liquid valve on the cylinder.',[['valve','liquid',0]],'cylinder','tankLiquid')];
const LEAVE=[...CLEAR,need(S=>S.out!=='nitrogen'||S.n2.valve<OPEN,'Shut the valve on the nitrogen tank.',[['n2valve',0]],'nitrogen','n2Valve'),need(S=>S.out!=='charge'||S.fresh.valve<OPEN,'Shut the valve on the new cylinder.',[['freshValve',0]],'fresh','freshValve'),need(S=>S.out!=='evacuate'||S.hose.vac!=='pump'||S.ball.suction<OPEN,'Shut the valve on the core tool before the big hose comes off.',[['ball','suction',0]],'pump','coreValve'),
 need((S,J)=>!S.hose.yellow||S.knob.low<OPEN||calm(J),'Shut the blue valve on the gauge set before the yellow hose comes off.',[['knob','low',0]],'gauges','lowKnob'),need((S,J)=>!S.hose.yellow||S.knob.high<OPEN||calm(J),'Shut the red valve on the gauge set before the yellow hose comes off.',[['knob','high',0]],'gauges','highKnob')];
const out=(k,say)=>[...LEAVE.map(n=>({...n,ok:(S,J)=>S.out===k||n.ok(S,J)})),need(S=>S.out===k,say,[['bring',k]],'truck','toolBox')],OUT={recover:out('recover','Bring the recovery machine back out.'),nitrogen:out('nitrogen','Put the last tools away and bring out the nitrogen.'),evacuate:out('evacuate','Put the last tools away and bring out the vacuum pump.'),charge:out('charge','Put the pump away and bring out the new refrigerant.')};
const TANK=need(S=>!!S.tank,'Pick a recovery cylinder with the same refrigerant and enough room.',[['tank','A']],'cylinder'),ZERO=need(S=>!!S.did.zero,'Zero the scale with the cylinder on it.',[['zero']],'cylinder','scaleZero');
const FEED=need(S=>S.hose.yellow==='in','Yellow hose from the gauge set to the machine inlet.',[['hose','yellow','in']],'gauges','hoseYellow'),SEND=need(S=>!!S.hose.out,'Gray hose from the machine outlet to the vapor valve on the cylinder.',[['hose','out','vapor']],'machine','hoseOut');
const PURGE=[need((S,J)=>!S.air.feed||J.feeds(),'Crack the blue valve on the gauge set. That pushes refrigerant into the yellow hose.',[['knob','low',.15]],'gauges','lowKnob'),need(S=>!S.air.feed,'Now purge the yellow hose.',[['purge','feed']],'gauges','hoseYellow'),
 need(S=>!S.air.out||S.valve[S.hose.out]>OPEN,'Open the valve on the cylinder. That pushes refrigerant into the gray hose.',(J,S)=>J.act('valve',S.hose.out,1),'cylinder','tankVapor'),need(S=>!S.air.out,'Now purge the gray hose.',[['purge','out']],'machine','hoseOut')];
const RUN=[...OUT.recover,...hook('suction'),...hook('liquid'),TANK,ZERO,FEED,SEND,...PURGE,
 need(S=>S.valve[S.hose.out]>OPEN,'Open the valve on the cylinder.',(J,S)=>J.act('valve',S.hose.out,1),'cylinder','tankVapor'),need(S=>S.mac.output>OPEN,'Open the outlet valve on the machine.',[['output',1]],'machine','recOutput'),
 need(S=>S.mac.input==='recover','Turn the inlet valve on the machine to recover.',[['input','recover']],'machine','recInput'),need(S=>S.knob.high>OPEN,'Open the red valve on the gauge set.',[['knob','high',1]],'gauges','highKnob'),
 need(S=>!S.mac.trip,'Press the red reset button on the machine.',[['reset']],'machine','recReset'),need(S=>S.mac.on,'Switch the machine on.',[['power',true]],'machine','recPower')];
/** Nitrogen from the tank to the gauge set, ready to open. */
const TO_N2=[...OUT.nitrogen,need(S=>S.hose.gauge!=='system','Take the micron gauge off first. Pressure can ruin it.',[['hose','gauge',null]],'unit','micron'),...hook('suction'),need(S=>S.hose.yellow==='n2','Yellow hose to the nitrogen regulator.',[['hose','yellow','n2']],'gauges','hoseYellow')],N2=[...TO_N2,need(S=>!S.n2.loose,'Shut the bleed valve under the regulator.',[['loose',false]],'nitrogen','n2Bleed'),
 need(S=>S.n2.valve>OPEN||S.n2.screw<OPEN,'Back the regulator screw out until it is loose.',[['screw',0]],'nitrogen','n2Screw'),need(S=>S.n2.valve>OPEN,'Open the nitrogen tank valve slowly.',[['n2valve',1]],'nitrogen','n2Valve')];
/** Nitrogen out of a closed system, through a valve with an open outlet: the bleed valve under the regulator. Never past a loose nut. */
const BLEED=[...TO_N2,need(S=>S.n2.valve<OPEN,'Shut the valve on the nitrogen tank.',[['n2valve',0]],'nitrogen','n2Valve'),need(S=>S.n2.loose,'Stand to one side and open the bleed valve under the regulator slowly.',[['loose',true]],'nitrogen','n2Bleed'),need(S=>S.n2.screw<OPEN,'Back the regulator screw out.',[['screw',0]],'nitrogen','n2Screw'),
 need((S,J)=>J.feeds(),'Crack the blue valve on the gauge set and let it out slowly.',[['knob','low',.3]],'gauges','lowKnob'),need(()=>false,'Watch the gauges go down to 0 psig.',J=>J.until((r,S)=>r.sys<.3,20),'gauges','lowGauge')];
/** A vacuum hose from the pump to the suction tool, and nothing open that should be shut. */
const VAC=[...OUT.evacuate,need(S=>S.tool.suction,'Thread the core tool back onto the suction port.',[['tool','suction']],'unit','coreBody'),need(S=>S.hose.blue!=='suction'||S.ball.suction<OPEN,'Shut the valve on the suction tool.',[['ball','suction',0]],'unit','coreValve'),need(S=>!S.hose.blue,'Take the blue hose off the suction tool.',[['hose','blue',null]],'gauges','hoseBlue'),
 need(S=>S.hose.vac==='pump'||!S.core.suction,'The core is back in that port. Pull it again, or it chokes the hose.',[['pull','suction']],'unit','coreRod'),need(S=>S.hose.vac==='pump','Run the 1/2 inch hose from the suction tool to the pump.',[['hose','vac','pump']],'pump','hoseVac')];
const GAUGE=need(S=>S.hose.gauge==='system','Put the micron gauge on the side port of the core tool.',[['hose','gauge','system']],'pump','micron');
const gone=S=>S.drier!=='old'||!!S.did.gone,down=(S,J)=>!!S.did.weigh||gone(S)||S.mac.low&&J.psig()<=.5,full=S=>S.drier==='new'&&S.sys.lb>TARGET-.07,pulled=(S,J)=>S.best!==null&&S.best<=DEEP||J.good(),mic=S=>S.sys.dry+S.sys.vapor;
const STEPS=[
 ['plate',1,'Read the data plate','Find the refrigerant and the factory charge on the data plate.',S=>!!S.did.plate,J=>A(J,['plate']),[need(S=>S.did.plate,'Read the data plate on the unit. It gives the refrigerant and the factory charge.',[['plate']],'unit','panel')]],
 ['wear',1,'Gloves and glasses','Put on safety glasses and gloves.',S=>S.wear.glasses&&S.wear.gloves,J=>A(J,['wear','glasses'],['wear','gloves']),[need(S=>S.wear.glasses&&S.wear.gloves,'Put on your safety glasses and gloves. They are at the truck.',[['wear','glasses'],['wear','gloves']],'truck','gloves','glasses')]],
 ['tools',1,'Core tools on both ports','Thread a valve core tool onto the suction port and one onto the liquid port.',S=>!!S.did.tools,J=>A(J,['tool','suction'],['tool','liquid']),['suction','liquid'].map(k=>need(S=>S.tool[k],`Thread a core tool onto the ${k} port.`,[['tool',k]],'unit',SIDE[k].tool))],
 ['cores',1,'Pull the cores','Pull both valve cores out through the tools. The valve in each tool shuts behind them.',S=>!!S.did.cores,J=>A(J,['pull','suction'],['pull','liquid']),['suction','liquid'].flatMap(k=>hook(k).slice(0,3))],
 ['gauges',1,'Hook up the gauges','Blue hose to the suction valve. Red hose to the liquid valve. Then open the valve on each core tool.',(S,J)=>J.lowOn()&&J.highOn()||down(S,J),J=>A(J,['hose','blue','suction'],['hose','red','liquid'],['ball','suction',1],['ball','liquid',1]),[...hook('suction'),...hook('liquid')]],
 ['tank',1,'Choose a cylinder','Pick a recovery cylinder with the same refrigerant and enough room.',S=>!!S.tank||gone(S),J=>A(J,['tank','A']),[...OUT.recover,TANK]],
 ['zero',1,'Zero the scale','Turn the scale on and zero it with the cylinder on top.',S=>!!S.did.zero||gone(S),J=>A(J,['scale'],['zero']),[...OUT.recover,TANK,ZERO]],
 ['feed',1,'Gauges to the machine','Yellow hose from the gauge set to the machine inlet.',(S,J)=>S.hose.yellow==='in'||down(S,J),J=>A(J,['hose','yellow','in']),[...OUT.recover,FEED]],
 ['send',1,'Machine to the cylinder','Hose from the machine outlet to the vapor valve on the cylinder.',(S,J)=>!!S.hose.out||down(S,J),J=>A(J,['hose','out','vapor']),[...OUT.recover,TANK,SEND]],
 ['purge',1,'Purge the hoses','Crack the blue valve and push the air out of the yellow hose. Do the gray hose from the cylinder.',(S,J)=>!S.air.feed&&!S.air.out||down(S,J),J=>A(J,['knob','low',.15],['purge','feed'],['knob','low',0],['valve','vapor',.12],['purge','out'],['valve','vapor',0]),[...OUT.recover,...hook('suction'),FEED,SEND,...PURGE]],
 ['start',1,'Open the path and start','Cylinder valve, machine outlet, machine inlet, red valve, power. In that order.',(S,J)=>J.going()||S.mac.ran||down(S,J),J=>{A(J,['valve','vapor',1],['output',1],['input','recover'],['knob','high',1],['power',true]);J.S.mac.t0=J.S.t},RUN],
 ['liquid',1,'Take the liquid first','Run on the red side until the liquid is gone.',(S,J)=>S.mac.ran&&!S.liquid&&J.read().got>2||down(S,J),J=>J.until((r,S)=>!S.liquid&&r.got>2,20),[...RUN,need((S,J)=>S.mac.ran&&!S.liquid&&J.read().got>2,'Let it run on the red side. The scale slows down when the liquid is gone.',J=>J.until((r,S)=>!S.liquid&&r.got>2||r.sys<=0,20),'cylinder','scaleRemote')]],
 ['vapor',1,'Pull the vapor','Open the blue side too and run to 0 psig.',down,J=>{A(J,['knob','low',1]);J.until(r=>r.sys<=0,60)},[...RUN,need(S=>S.knob.low>.5,'Open the blue valve too, so it pulls on both sides.',[['knob','low',1]],'gauges','lowKnob'),need(S=>S.rec.back===undefined,'Pressure came back, so refrigerant is still leaving the oil. Run it again, down to about 10 inches of vacuum this time.',J=>J.until(r=>r.sys<=-10,60),'gauges','lowGauge'),need(()=>false,'Let it run until the blue gauge reads 0 psig.',J=>J.until(r=>r.sys<=0,60),'gauges','lowGauge')]],
 ['wait',1,'Stop, wait and watch','Shut off and watch five minutes. If pressure comes back, recover again.',S=>!!S.did.waited||!!S.did.weigh||gone(S),J=>{A(J,['input','closed'],['power',false]);J.run(5);J.S.rec.back=J.read().sys;A(J,['input','recover'],['power',true]);J.until(r=>r.sys<=-10,40);A(J,['input','closed'],['power',false]);J.run(5);J.S.did.waited=true},[need((S,J)=>S.rec.back===undefined||!J.going()||J.read().sys<=-9.5,'Pressure came back last time. Keep it running, down to about 10 inches of vacuum.',J=>J.until(r=>r.sys<=-10,60),'gauges','lowGauge'),need(S=>!S.mac.on,'Switch the machine off.',[['power',false]],'machine','recPower'),need(()=>false,'Watch the gauges for five minutes. If pressure comes back, recover again.',J=>J.until((r,S)=>S.did.waited||r.sys>.5,5.2),'gauges','lowGauge')]],
 ['weigh',1,'Clear the machine and weigh','Turn the inlet to purge and run the machine until it is empty. Then switch it off, close every valve and write down the weight.',S=>!!S.did.weigh||gone(S),J=>{A(J,['input','purge'],['power',true]);J.run(.6);A(J,['power',false],['input','closed'],['valve','vapor',0],['output',0],['knob','low',0],['knob','high',0],['weigh'])},[...OUT.recover,
  ...CLEAR,need(S=>S.mac.output<OPEN,'Shut the outlet valve on the machine.',[['output',0]],'machine','recOutput'),
  need(S=>S.knob.low<OPEN,'Shut the blue valve on the gauge set.',[['knob','low',0]],'gauges','lowKnob'),need(S=>S.knob.high<OPEN,'Shut the red valve on the gauge set.',[['knob','high',0]],'gauges','highKnob'),need(S=>S.did.weigh,'Write down the weight.',[['weigh']],'cylinder','scaleRemote')]],
 ['gas',2,'Break the vacuum','Use dry nitrogen to bring the system up to 0 psig before you open it.',(S,J)=>!!S.did.broken||S.drier!=='old'||J.psig()>-1&&J.psig()<1&&(!!S.did.weigh||gone(S)),J=>{A(J,['bring','nitrogen'],['gas','nitrogen'],['hose','yellow','n2'],['screw',0],['n2valve',1],['screw',BIT],['knob','low',.3]);J.until(r=>r.sys>=-.05,5,.02);A(J,['knob','low',0],['screw',0]);J.S.did.broken=true},[...N2,need(S=>S.n2.screw>.003&&S.n2.screw<.02,'Turn the regulator screw in just a little, to about 2 psig.',[['screw',BIT]],'nitrogen','n2Screw'),need((S,J)=>J.feeds(),'Crack the blue valve and let a little nitrogen in.',[['knob','low',.3]],'gauges','lowKnob'),need(()=>false,'Watch the blue gauge come up to 0 psig.',J=>J.until((r,S)=>S.did.broken&&r.sys>-.5,5),'gauges','lowGauge')]],
 ['drier',2,'Change the filter drier','Open the flare nuts, take the old drier out and fit the new one, arrow toward the house.',S=>S.drier==='new',J=>A(J,['open'],['drier','right']),[...BLEED.map(n=>({...n,ok:(S,J)=>S.drier!=='old'||J.psig()<=2.5||n.ok(S,J)})),need(S=>S.drier!=='old','Back off the flare nuts and take the old drier out.',[['open']],'unit','flareNuts','nutUnit','nutHouse'),need(S=>S.drier==='new','Fit the new drier with the arrow toward the house.',[['drier','right']],'unit','flareNuts')]],
 ['press',2,'Pressure up with nitrogen','Stand to one side and open the tank valve slowly. Then turn the regulator in until the gauges read 250 psig. If the maker’s manual gives a lower number, stop there.',S=>!!S.did.pressed||!!S.did.release,J=>{A(J,['n2valve',1],['knob','low',1],['knob','high',1],['screw',TEST.at/400]);J.run(2);J.S.did.pressed=true},[...N2,need(S=>S.knob.low>OPEN,'Open the blue valve on the gauge set.',[['knob','low',1]],'gauges','lowKnob'),need((S,J)=>S.knob.high>OPEN||!J.highOn(),'Open the red valve on the gauge set.',[['knob','high',1]],'gauges','highKnob'),need(S=>S.n2.screw*400>TEST.low+4,'Turn the regulator in until the gauges read 250 psig.',[['screw',TEST.at/400]],'nitrogen','n2Screw'),need(()=>false,'Watch the gauges come up to 250 psig.',J=>J.until(r=>r.sys>=TEST.at-1.5,6),'gauges','lowGauge')]],
 ['soap',2,'Watch and soap the joints','Close off the nitrogen, wait fifteen minutes and bubble test every joint you touched.',(S,J)=>J.held()||!!S.did.release,J=>{A(J,['knob','low',0],['knob','high',0]);J.run(15);J.S.rec.test=J.read().sys;A(J,['soap'])},[need(S=>S.knob.low<OPEN,'Shut the blue valve on the gauge set. The system has to stand by itself.',[['knob','low',0]],'gauges','lowKnob'),need(S=>S.knob.high<OPEN,'Shut the red valve on the gauge set. The system has to stand by itself.',[['knob','high',0]],'gauges','highKnob'),need(S=>S.did.soap,'Soap every joint you touched and look for bubbles.',[['soap']],'unit','flareNuts','nutUnit','nutHouse'),need(()=>false,'Leave it for fifteen minutes and watch the gauges.',J=>J.until((r,S)=>S.did.sat,16),'gauges','lowGauge')]],
 ['release',2,'Let the nitrogen out','Shut the tank first. Stand to one side and open the bleed valve under the regulator slowly. Then crack the blue valve and bleed the system down to 0 psig. Take no hose off until every gauge reads 0.',S=>!!S.did.release,J=>{A(J,['n2valve',0],['loose',true],['screw',0],['knob','low',.3]);J.until((r,S)=>S.did.release,10)},BLEED],
 ['vac',3,'Big hose to the pump','Shut the valve on each core tool. Take the blue hose off and run a 1/2 inch vacuum hose from that tool to the pump.',(S,J)=>S.hose.vac==='pump'||J.good(),J=>A(J,['bring','evacuate'],['ball','suction',0],['ball','liquid',0],['hose','blue',null],['hose','vac','pump']),VAC],
 ['micron',3,'Micron gauge on the system','Put the micron gauge on the side port of the core tool, not at the pump.',(S,J)=>S.hose.gauge==='system'||J.good(),J=>A(J,['hose','gauge','system']),[...OUT.evacuate,GAUGE]],
 ['pull',3,'Pull the vacuum','Pump on, gas ballast open, then open the valves. Close the ballast near 2,000 microns and pull down to 250.',pulled,J=>{A(J,['ballast',1],['pump',true],['pumpValve',1],['ball','suction',1]);J.until(r=>r.microns<2000,60);A(J,['ballast',0]);J.until(r=>r.microns<250,120)},[...VAC,GAUGE,
  need((S,J)=>!J.highOn()||S.knob.high<OPEN||S.hose.yellow,'Shut the valve on the liquid tool. The gauge set is open to the air.',[['ball','liquid',0]],'unit','coreValve2'),
  need(S=>S.pump.wet<.3||S.ball.suction<OPEN||!S.pump.on,'The oil is wet. Shut the valve on the core tool so you can change it.',[['ball','suction',0]],'pump','coreValve'),need(S=>S.pump.wet<.3||!S.pump.on,'Switch the pump off and change its oil.',[['pump',false]],'pump','pumpSwitch'),need(S=>S.pump.wet<.3,'Change the pump oil.',[['oil']],'pump','pumpSight'),
  need(S=>S.pump.ballast>OPEN||mic(S)<2000,'Open the gas ballast for the wet part of the job.',[['ballast',1]],'pump','pumpBallast'),need(S=>S.pump.on,'Switch the pump on.',[['pump',true]],'pump','pumpSwitch'),need(S=>S.pump.valve>OPEN,'Open the valve at the pump.',[['pumpValve',1]],'pump','pumpValve'),need(S=>S.ball.suction>OPEN,'Open the valve on the suction tool.',[['ball','suction',1]],'pump','coreValve'),
  need(S=>mic(S)<2000,'Let it pull down to about 2,000 microns.',J=>J.until(r=>r.microns<2000,60),'pump','micron'),need(S=>S.pump.ballast<OPEN,'Close the gas ballast, so the pump can go deep.',[['ballast',0]],'pump','pumpBallast'),need(()=>false,'Keep pulling, down to 250 microns.',J=>J.until(r=>r.microns<250,120),'pump','micron')]],
 ['isolate',3,'Isolate, then stop the pump','Close the valve at the core tool first, then the valve at the pump. Open the gas ballast to let the vacuum out of the pump, and switch it off.',(S,J)=>!S.pump.on&&S.ball.suction<OPEN&&pulled(S,J)||J.good(),J=>A(J,['ball','suction',0],['pumpValve',0],['ballast',1],['pump',false],['hold']),[need(S=>S.ball.suction<OPEN,'Shut the valve on the core tool. That seals the system.',[['ball','suction',0]],'pump','coreValve'),need(S=>!S.pump.on||S.pump.valve<OPEN,'Shut the valve at the pump.',[['pumpValve',0]],'pump','pumpValve'),need(S=>!S.pump.on||S.pump.ballast>OPEN,'Open the gas ballast for a few seconds. It lets the vacuum out of the pump, so oil stays where it belongs.',[['ballast',1]],'pump','pumpBallast'),need(S=>!S.pump.on,'Now switch the pump off.',[['pump',false]],'pump','pumpSwitch')]],
 ['hold',3,'Standing test','Watch the micron gauge for ten minutes. It has to stay under 500.',(S,J)=>J.good(),J=>{J.run(10.2);J.S.rec.stand=J.judge()},[...OUT.evacuate,GAUGE,need(S=>!!S.test&&!S.test.over,'Start timing the standing test.',[['hold']],'pump','micron'),need(()=>false,'Watch the micron gauge for ten minutes. It has to stay under 500.',J=>J.until((r,S)=>!S.test||S.test.over,11),'pump','micron')]],
 ['set',3,'Work out the charge','Plate charge plus 0.6 oz for every foot of liquid line past 15 ft.',S=>!!S.did.target||full(S),J=>A(J,['target',TARGET]),[need(S=>S.did.target,'Work out the charge. Take the plate charge and add 0.6 oz for every foot of liquid line past 15.',[['target',TARGET]],'unit','panel')]],
 ['charge',3,'Weigh in the charge','New cylinder upside down on the scale. Push the air out through the yellow hose, the gauge set and the red hose. Shut the cylinder and zero the scale. Open the liquid tool so what is in the hoses goes in, then take the micron gauge off. Open the cylinder and charge to the target.',full,J=>{A(J,['bring','charge'],['fresh',true],['flip',true],['hose','yellow','fresh'],['freshValve',.1],['knob','high',1],['purge','fresh'],['freshValve',0],['zero'],['ball','liquid',1]);J.run(.2);A(J,['hose','gauge',null],['freshValve',1]);J.until((r,S)=>S.fresh.given>=TARGET-.002,20,.005);A(J,['freshValve',0])},[...OUT.charge,
  need(S=>S.fresh.out,'Set the new cylinder on the scale.',[['fresh',true]],'fresh','freshBody'),need(S=>S.fresh.flip,'Turn the cylinder upside down, so it gives liquid.',[['flip',true]],'fresh','freshBody'),need(S=>S.hose.yellow==='fresh','Yellow hose to the new cylinder.',[['hose','yellow','fresh']],'gauges','hoseYellow'),...hook('liquid').slice(0,5),
  need(S=>!S.air.fresh||S.ball.liquid<OPEN,'Shut the valve on the liquid tool until the hoses are purged.',[['ball','liquid',0]],'unit','coreValve2'),need(S=>!S.air.fresh||S.fresh.valve>OPEN,'Crack the valve on the new cylinder. That pushes refrigerant into the yellow hose.',[['freshValve',.1]],'fresh','freshValve'),need(S=>!S.air.fresh||S.knob.high>OPEN,'Open the red valve on the gauge set, so it runs on into the red hose.',[['knob','high',1]],'gauges','highKnob'),
  need(S=>!S.air.fresh,'Now purge the hoses. Loosen the red hose at the liquid tool, let a little out, and snug it up.',[['purge','fresh']],'gauges','hoseRed'),need(S=>S.did.tare||S.fresh.valve<OPEN,'Shut the valve on the new cylinder.',[['freshValve',0]],'fresh','freshValve'),need(S=>S.did.tare,'Zero the scale now, with the hoses full.',[['zero']],'fresh','scaleZero'),
  need(S=>S.hose.gauge!=='system'||S.fresh.valve<OPEN||S.line<.01,'Shut the valve on the new cylinder. Only what is in the hoses goes in at first.',[['freshValve',0]],'fresh','freshValve'),need(S=>S.knob.high>OPEN,'Open the red valve on the gauge set.',[['knob','high',1]],'gauges','highKnob'),need(S=>S.ball.liquid>OPEN,'Open the valve on the liquid tool.',[['ball','liquid',1]],'unit','coreValve2'),
  need((S,J)=>S.hose.gauge!=='system'||J.psig()>1||S.line>.01||S.fresh.valve>OPEN,'Crack the cylinder valve and let in a little.',[['freshValve',.1]],'fresh','freshValve'),need((S,J)=>S.hose.gauge!=='system'||J.psig()>1,'Let what is in the hoses run in. It brings the system up above 0 psig.',J=>J.until(r=>r.sys>=4,1,.02),'gauges','highGauge'),need(S=>S.hose.gauge!=='system'||S.fresh.valve<OPEN,'Stop there. Shut the cylinder valve.',[['freshValve',0]],'fresh','freshValve'),
  need(S=>S.hose.gauge!=='system','Take the micron gauge off. Full pressure can ruin it.',[['hose','gauge',null]],'fresh','micron'),need(S=>S.fresh.valve>OPEN||S.fresh.given-S.sys.lb<.03,'Some of the charge got away. Open the cylinder valve a little and put that much back.',[['freshValve',.1]],'fresh','freshValve'),need(S=>S.fresh.valve>OPEN,`Open the cylinder valve and watch the scale. Stop at ${oz(TARGET)}.`,[['freshValve',.6]],'fresh','freshValve'),
  need(()=>false,`Watch the scale. Shut the cylinder valve when ${oz(TARGET)} is in the system.`,J=>{J.until((r,S)=>S.sys.lb>=TARGET-.002,30,.002);J.act('freshValve',0)},'fresh','scaleRemote')]],
 ['empty',3,'Empty the hoses','The gauge set and both hoses are full of liquid. Shut the new cylinder and the liquid tool, bring the recovery machine back and pull that liquid into the recovery cylinder. Then purge the machine.',S=>!!S.did.empty&&S.line<.01&&!wet(S)&&!S.mac.on&&S.valve.vapor<OPEN&&S.valve.liquid<OPEN,
  J=>{A(J,['freshValve',0],['ball','liquid',0],['knob','high',0],['bring','recover'],['hose','out','vapor'],['valve','vapor',.12],['purge','out'],['hose','yellow','in'],['valve','vapor',1],['output',1],['input','recover'],['knob','high',1],['power',true]);J.until((r,S)=>S.line<.01,5);A(J,['input','purge']);J.run(.6);A(J,['power',false],['input','closed'],['output',0],['valve','vapor',0])},[
  need(S=>S.fresh.valve<OPEN,'Shut the valve on the new cylinder.',[['freshValve',0]],'fresh','freshValve'),need(S=>!S.tool.liquid||S.ball.liquid<OPEN,'Shut the valve on the liquid tool. That keeps the new charge in the system.',[['ball','liquid',0]],'unit','coreValve2'),need(S=>!S.tool.suction||S.ball.suction<OPEN,'Shut the valve on the suction tool too.',[['ball','suction',0]],'unit','coreValve'),
  ...[...OUT.recover,TANK,ZERO,SEND,...PURGE.slice(2),FEED,need(S=>S.valve[S.hose.out]>OPEN,'Open the valve on the cylinder.',(J,S)=>J.act('valve',S.hose.out,1),'cylinder','tankVapor'),need(S=>S.mac.output>OPEN,'Open the outlet valve on the machine.',[['output',1]],'machine','recOutput'),need(S=>S.mac.input==='recover','Turn the inlet valve on the machine to recover.',[['input','recover']],'machine','recInput'),
   need(S=>S.knob.high>OPEN,'Open the red valve on the gauge set, so the red hose empties too.',[['knob','high',1]],'gauges','highKnob'),need(S=>!S.mac.trip,'Press the red reset button on the machine.',[['reset']],'machine','recReset'),need(S=>S.mac.on,'Switch the machine on.',[['power',true]],'machine','recPower'),need(()=>false,'Watch the red gauge fall to 0 psig. The hoses are empty then.',J=>J.until((r,S)=>S.line<.01,5),'gauges','highGauge')].map(n=>({...n,ok:(S,J)=>S.line<.01||n.ok(S,J)})),
  ...CLEAR]],
 ['done',3,'Cores in, caps on, write it down','Shut the liquid tool valve and take the red hose off. Put both cores back, take the tools off, cap the ports and finish the record.',S=>!!S.did.caps&&!!S.did.finish,J=>A(J,['hose','red',null],['hose','yellow',null],['hose','gauge',null],['seat','suction'],['seat','liquid'],['tool','suction',false],['tool','liquid',false],['caps'],['finish']),[
  need(S=>S.fresh.valve<OPEN,'Shut the valve on the new cylinder.',[['freshValve',0]],'fresh','freshValve'),
  need(S=>!S.hose.red||S.ball.liquid<OPEN,'Shut the valve on the liquid tool.',[['ball','liquid',0]],'unit','coreValve2'),need(S=>!S.hose.red,'Take the red hose off the liquid tool.',[['hose','red',null]],'gauges','hoseRed'),need(S=>!S.hose.blue||S.ball.suction<OPEN,'Shut the valve on the suction tool.',[['ball','suction',0]],'unit','coreValve'),need(S=>!S.hose.blue,'Take the blue hose off the suction tool.',[['hose','blue',null]],'gauges','hoseBlue'),
  ...['suction','liquid'].flatMap(k=>[need(S=>S.core[k]||S.tool[k],`Thread the core tool back onto the ${k} port.`,[['tool',k]],'unit',SIDE[k].tool),need(S=>S.core[k],`Push the core back in on the ${k} side.`,[['seat',k]],'unit',SIDE[k].rod)]),...['suction','liquid'].map(k=>need(S=>!S.tool[k],`Take the core tool off the ${k} port.`,[['tool',k,false]],'unit',SIDE[k].tool)),
  need(S=>S.did.caps,'Cap both ports.',[['caps']],'unit','suctionValve','liquidValve'),need(S=>S.did.finish,'Finish the service record. It is at the truck.',[['finish']],'truck','toolBox')]]
].map(([id,part,name,say,done,go,needs])=>({id,part,name,say,done,go,needs}));
/** The work record, the way a tech keeps it. */
const record=J=>{const S=J.S,r=S.rec,k=[];const add=(a,b)=>k.push([a,b]);add('Unit','FL608-036, R-410A');if(r.recovered!==undefined){add('Recovered',`${oz(r.recovered)} into cylinder ${S.tank}`);add('Cylinder now',`${r1(S.cyl.lb)} lb inside, limit ${r1(J.limit().net)} lb`);add('Recovery level',`${r.level}, rule is 0 psig`)}else if(S.drier!=='old')add('Recovered','Not weighed');
 if(S.drier==='new')add('Repair','Compressor and liquid line drier changed');if(r.test!==undefined)add('Pressure test',`Dry nitrogen, ${Math.round(r.test)} psig, 15 minutes, bubble tested`);if(r.low)add('Vacuum',`${Math.round(r.low)} microns, then the pump was isolated`);if(r.stand)add('Standing test',`${um(r.stand.end)} microns after 10 minutes, ${r.stand.kind==='tight'?'tight and dry':r.stand.kind==='leak'?'leak':'wet'}`);if(S.fresh.given>.05)add('Charge',`${oz(S.fresh.given)} of new R-410A`);if(r.hoses)add('Out of the hoses',`${oz(r.hoses)} back into cylinder ${S.tank}`);if(S.vented>.01)add('Lost to the air',oz(S.vented));add('Time on the job',`${Math.round(S.t)} minutes of machine and test time`);return k};
const API={job,STEPS,WHY,CHARGES,TANKS,TARGET,PLATE,LINE,COVERS,PER,oz,psi,record};
if(typeof module!=='undefined')module.exports=API;else Object.assign(root.Bench=root.Bench||{},API);
})(typeof window!=='undefined'?window:globalThis);
