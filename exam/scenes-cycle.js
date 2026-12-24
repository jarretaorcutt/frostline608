/* Section 608 practice exam, part 2: the live split system, with every line and part of the loop in one place. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;   // Without 3D the page draws its own pictures.
const X=window.ExamScenes,Rig=window.Rig,T=THREE,key=X.key,n0=v=>Math.round(v),psig=v=>n0(v)+' psig',deg=v=>n0(v)+'°F';
const V3=(x,y,z)=>new T.Vector3(x,y,z),{psat,tsat}=Rig.cycle,P=Rig.prints;

/* ---------- loop: the live split system ---------- */
/* Each place on the machine: other names a question may use, the part to light, how to look at it, and what the readings there say. */
const OUT={at:[-4.55,1.75,0],yaw:30,pitch:15,dist:8.4},IN={at:[3,2.5,.2],yaw:-24,pitch:9,dist:11},LINES={at:[-.4,1.35,.6],yaw:-6,pitch:10,dist:9};
/* The two copper lines turn corners, so their labels point at a spot on the pipe and not at the middle of the part. */
const THIN=[-1.35,.5,.92],WIDE=[-1.35,.72,.72];
const PLACE={
 compressor:{also:'shell motor crankcase',part:'compressor',from:OUT,look:{yaw:-42,pitch:16,fill:.66},say:n=>[['suctionLine','In: cool vapor<b>'+psig(n.suction)+', '+deg(n.suctionT)+'</b>'],['dischargeLine','Out: hot vapor<b>'+psig(n.head)+', '+deg(n.discharge)+'</b>']]},
 dischargeline:{also:'discharge hotgas hotgasline dischargeport',part:'dischargeLine',from:OUT,look:{yaw:26,pitch:18,fill:.6},say:n=>[['dischargeLine','Hot vapor<b>'+psig(n.head)+', '+deg(n.discharge)+'</b>']]},
 condenser:{also:'coil condensercoil outdoorcoil outdoorunit condensingunit',part:'coil',from:OUT,look:{yaw:-38,pitch:14,fill:.8},say:n=>[['dischargeLine','Vapor in<b>'+deg(n.discharge)+'</b>'],[[-3.9,.62,1.06],'Liquid out<b>'+psig(n.head)+', '+deg(n.liquidT)+'</b>']]},
 liquidline:{also:'liquid lineliquid receiver sightglass',part:'lineLiquid',from:LINES,look:{at:[-1,1.1,.8],yaw:-10,pitch:12,dist:6.4},say:n=>[[THIN,'Warm liquid<b>'+psig(n.head)+', '+deg(n.liquidT)+'</b>']]},
 drier:{also:'filterdrier filterdryer dryer drierfilter',part:'drier',from:LINES,look:{yaw:-16,pitch:12,fill:.42},say:()=>[['drier','Filter drier<b>holds water, acid and dirt</b>']]},
 txv:{also:'metering meteringdevice expansionvalve valve orifice meter expansiondevice thermostaticexpansionvalve',part:'txv',from:IN,look:{yaw:-14,pitch:12,fill:.3},say:n=>[['txv','Pressure drops here<b>'+psig(n.head)+' to '+psig(n.suction)+'</b>']]},
 evaporator:{also:'evaporatorcoil indoorcoil acoil coilindoor indoorunit',part:'evaporator',from:IN,look:{yaw:-20,pitch:12,fill:.72},say:n=>[['evaporator','Boils at '+deg(n.evap)+'<b>'+psig(n.suction)+'</b>']]},
 suctionline:{also:'suction linesuction vaporline',part:'lineSuction',from:LINES,look:{at:[-.8,1.5,.6],yaw:-10,pitch:12,dist:7},say:n=>[[WIDE,'Cool vapor<b>'+psig(n.suction)+', '+deg(n.suctionT)+'</b>']]},
 bulb:{also:'sensingbulb txvbulb',part:'bulb',from:IN,look:{yaw:-14,pitch:10,fill:.3},say:n=>[['bulb','Sensing bulb<b>feels '+deg(n.suctionT)+'</b>']]},
 suctionvalve:{also:'servicevalve servicevalves vaporvalve schrader servicevalvesuction',part:'suctionValve',from:OUT,look:{yaw:44,pitch:14,fill:.26},say:n=>[['suctionValve','Suction service valve<b>'+psig(n.suction)+'</b>']]},
 liquidvalve:{also:'kingvalve liquidservicevalve',part:'liquidValve',from:OUT,look:{yaw:44,pitch:14,fill:.26},say:n=>[['liquidValve','Liquid service valve<b>'+psig(n.head)+'</b>']]},
 fan:{also:'condenserfan outdoorfan fanmotor',part:'fan',from:OUT,look:{yaw:24,pitch:32,fill:.7},air:true,say:n=>[['fan','Outdoor air in at '+deg(n.outdoor)]]},
 filter:{also:'airfilter returnfilter',part:'filter',from:IN,look:{yaw:-28,pitch:16,fill:.6},air:true,say:()=>[['filter','Air filter']]},
 blower:{also:'indoorfan blowerwheel evaporatorfan',part:'blower',from:IN,look:{yaw:-20,pitch:8,fill:.7},air:true,say:n=>[['blower','Air to the house<b>'+deg(n.supply)+'</b>']]},
 capacitor:{also:'runcapacitor dualcapacitor',part:'capacitor',from:OUT,look:{yaw:40,pitch:14,fill:.3},dry:true,say:()=>[['capacitor','Capacitor<b>can hold a charge with the power off</b>']]},
 contactor:{also:'electrical disconnect power',part:'contactor',from:OUT,look:{yaw:40,pitch:14,fill:.32},dry:true,say:()=>[['contactor','Contactor<b>240 volts</b>']]},
 drainpan:{also:'drain condensate',part:'drainPan',from:IN,look:{yaw:-24,pitch:20,fill:.6},dry:true,say:()=>[['drainPan','Drain pan']]},
 all:{also:'system whole split airconditioner',part:null,from:null,look:null,say:n=>[['compressor','Compressor'],['coil','Condenser'],['txv','Metering device'],['evaporator','Evaporator']]}
};
const ALSO=Object.fromEntries(Object.entries(PLACE).map(([k,p])=>[k,p.also]));
const ILL={leak:'liquidline',over:'condenser',filter:'filter',condenser:'condenser',drier:'drier',valves:'compressor',air:'condenser',bulb:'bulb'};
/* Where a fault shows itself, after a look at where it is. */
const SHOWS={leak:'evaporator',over:'condenser',filter:'evaporator',condenser:'condenser',drier:'evaporator',bulb:'evaporator'};
const placeOf=see=>PLACE[key(see.focus,ALSO,see.fault?ILL[see.fault]||'all':'all')];
const WALK=['compressor','dischargeline','fan','contactor','capacitor','condenser','liquidvalve','suctionvalve','liquidline','drier','txv','evaporator','bulb','drainpan','filter','blower','suctionline','all'];
/* Questions about a machine that is off, empty or still being put together. Running pressures would be wrong there, so it stands still and these labels go on it.
   look: a view of its own, near: a part to stand close to. xray: see through the pipes or not. bare: leave the condenser tubes out, so the shell behind them shows. foam: soap bubbles on this part. gun: the way the tip of the detector points at it. */
const STILL={
 'core-33':{say:[['compressor','POE oil in here<b>the label says so</b>']],look:{part:'compressor',yaw:-4,pitch:9,fill:1},bare:true,up:-150},
 'core-52':{say:[['distributor','Bubbles grow here<b>so this is the hole</b>']],look:{near:'distributor',yaw:-14,pitch:12,dist:2.3},foam:'distributor'},
 'core-73':{say:[['compressor','The label says POE<b>built for R-410A</b>']],look:{part:'compressor',yaw:-4,pitch:9,fill:1},bare:true,up:-150},
 'type1-07':{say:[[THIN,'Two copper lines<b>joined on the job</b>']]},
 'type2-06':{say:[['liquidValve','Nitrogen inside<b>soap on every joint</b>']],foam:'liquidValve'},
 'type2-09':{say:[['distributor','Deep in the coil<b>soap is hard to see here</b>']],gun:[-.8,-.12,-.5]},
 'type2-27':{say:[['liquidValve','Your hose goes here<b>liquid comes out first</b>']]},
 'type2-33':{say:[['coil','Condenser coil<b>a major repair</b>',{dx:-62,dy:70}],['compressor','Compressor<b>so is this one</b>']],xray:true},
 'type2-36':{say:[['suctionValve','Closed<b>it splits the system in two</b>']]}};
X.def('loop',{place:['yard',{inside:true}],title:'Split system',idle:'A three-ton split system, cooling a house on a 95°F day.',
 order:see=>WALK.indexOf(key(see.focus,ALSO,see.fault?ILL[see.fault]||'all':'all')),
 build(c){
  const s=Rig.Gear.split(),CALM={...Rig.cycle.BASE,meter:'txv',outdoor:95,indoor:75,wet:63};s.attach(c.rig);let clear=false,puff=null,foam=null,gun=null;const hide=()=>{for(const o of [puff,foam,gun])if(o)o.visible=false};
  const home={part:s.group,yaw:-14,pitch:12,fill:1.1};
  return{group:s.group,home,sys:s,
   enter(){s.set(CALM,0);s.xray(false,0);if(!clear){clear=true;setTimeout(()=>s.open(true,900),500)}},
   spot:see=>placeOf(see).part||[0,5.2,0],
   ask(see,q){c.watch?.();c.watch=null;hide();s.set({...CALM,...(see.ask||{}),on:!STILL[q?.id]},600);if(s.xrayed)s.xray(false,400);s.breeze(false);return placeOf(see).from||home},
   rest(){s.set(CALM,0);s.xray(true,900)},
   async tell(see,q,b){
    const p=placeOf(see),ill=see.fault&&Rig.cycle.FAULTS[see.fault],look=p.look?(p.look.at?p.look:{part:p.part,...p.look}):home;
    const off=STILL[q?.id];if((off?.xray??see.xray)!==false&&!p.dry)s.xray(true,700);if(see.air||p.air||see.fault==='filter'||see.fault==='condenser')s.breeze(true);
    const n=()=>s.shown||s.now,norm=Rig.cycle.run(CALM);
    // The four readings a tech would take, next to what they should be.
    const readings=()=>{const m=n(),row=(k,v,g,f)=>[k,f(v),'normal '+n0(g),Math.abs(v-g)>Math.max(4,g*.09)?'bad':''];b.panel([row('Suction',m.suction,norm.suction,psig),row('Head',m.head,norm.head,psig),row('Superheat',m.superheat,norm.superheat,deg),row('Subcooling',m.subcool,norm.subcool,deg)])};
    c.watch?.();c.watch=null;
    if(off){
     s.set({on:false},600);if(off.bare)for(const f of s.flows.condenser)f.visible=false;const v=off.look;await b.fly(v?.near?{at:c.rig.middle(v.near).toArray(),...v}:v||look);if(p.part)b.mark('want',[p.part]);
     if(off.foam){if(!foam)s.group.add(foam=Rig.puff({at:[0,0,0],n:46,rise:.03,wide:.13,size:.032,color:'#ffffff',alpha:1,life:1.5,bubble:true}));foam.position.copy(c.rig.middle(off.foam));foam.visible=true}
     if(off.gun){if(!gun)s.group.add(gun=Rig.Gear.gun());const way=V3(...off.gun).normalize();gun.quaternion.setFromUnitVectors(V3(0,1,0),way);gun.position.copy(c.rig.middle(off.say[0][0])).sub(V3(2.2,10.2,1.05).divideScalar(12).applyQuaternion(gun.quaternion)).addScaledVector(way,-.04);gun.visible=true}
     off.say.forEach(([w,h,c],i)=>b.tag(w,h,{dy:(off.up||-56)-i*8,top:true,...c}));return}
    if(ill||see.set){
     await b.fly(look);if(p.part)b.mark('bad',[p.part]);readings();c.watch=s.on('change',()=>{try{readings()}catch{c.watch?.()}});
     if(see.fault==='leak'){puff=puff||Rig.puff({at:[0,0,0],n:60,rise:.5,wide:.35,size:.05,color:'#dff3ff',alpha:.8,life:1.1});const at=c.rig.middle(p.part||'liquidValve');puff.position.copy(at);if(!puff.parent)s.group.add(puff);puff.visible=true;await b.wait(1100)}
     s.set({...(ill?ill.set:{}),...(see.set||{})},2600);await b.wait(900);const then=SHOWS[see.fault];if(then){const e=PLACE[then];await b.fly({part:e.part,...e.look});b.mark('want',[e.part]);for(const [w,h] of e.say(n()))b.tag(w,h,{top:true,dy:-44})}
     await b.wait(1700);readings();return}
    await b.fly(look);if(p.part)b.mark('want',[p.part]);
    const live=p.say(n()).map(([w,h],i)=>b.tag(w,h,{dy:-44-i*6,top:true}));
    c.watch=s.on('change',()=>{const now=p.say(n());live.forEach((t,i)=>now[i]&&t.set(now[i][1]))})}}},
 still(see,told,q){
  // A fault shows itself in one reading: the head pressure, or the superheat.
  const read=f=>{const base={...Rig.cycle.BASE,meter:'txv',outdoor:95,indoor:75,wet:63},ok=Rig.cycle.run(base),now=Rig.cycle.run({...base,...(Rig.cycle.FAULTS[f]?.set||{}),...(see.set||{})}),hot=Math.abs(now.head/ok.head-1)>.08&&now.superheat<ok.superheat+8,row=hot?['Head pressure',psig(now.head),psig(ok.head)]:['Superheat',deg(now.superheat),deg(ok.superheat)];return `<text x="324" y="166" font-size="16" fill="#a9c6d4">${row[0]}</text><text x="324" y="194" font-size="25" font-weight="700" fill="#ffc759">${row[1]}</text><text x="324" y="258" font-size="16" fill="#a9c6d4">normal ${row[2]}</text>`};
  const k=key(see.focus,ALSO,see.fault?ILL[see.fault]||'all':'all'),lit=told?{compressor:'c',dischargeline:'d',condenser:'o',fan:'o',contactor:'c',capacitor:'c',liquidline:'l',liquidvalve:'l',drier:'f',txv:'t',evaporator:'e',filter:'e',blower:'e',drainpan:'e',suctionline:'s',suctionvalve:'s',bulb:'s'}[k]:'',on=x=>lit===x?'stroke="#ffc759" stroke-width="7"':'',c=(a,b)=>told?a:b;
  return `<g fill="none" stroke-width="5" stroke-linejoin="round" font-family="Segoe UI,system-ui,sans-serif"><path d="M150 210V95H250" stroke="${c('#ff5a2b','#8fb3c6')}" ${on('d')}/><path d="M390 95H500V180" stroke="${c('#ff9a3d','#8fb3c6')}" ${on('l')}/><path d="M500 220V310H400" stroke="${c('#2f9dff','#8fb3c6')}"/><path d="M240 310H150V250" stroke="${c('#3fd0f5','#8fb3c6')}" ${on('s')}/>
  <rect x="250" y="60" width="140" height="70" rx="10" stroke="#cfe3ee" ${on('o')}/><rect x="240" y="275" width="160" height="70" rx="10" stroke="#cfe3ee" ${on('e')}/><circle cx="150" cy="230" r="32" stroke="#cfe3ee" fill="#0b161f" ${on('c')}/><path d="M484 186l32 28m0-28l-32 28" stroke="#cfe3ee" ${on('t')}/><rect x="486" y="120" width="28" height="36" rx="8" fill="#0b161f" stroke="#cfe3ee" ${on('f')}/></g>
  <g fill="#edf6fb" font-size="17" font-family="Segoe UI,system-ui,sans-serif" text-anchor="middle"><text x="320" y="101">Condenser</text><text x="320" y="316">Evaporator</text><text x="194" y="236" text-anchor="start">Compressor</text><text x="474" y="206" text-anchor="end">Metering</text>${told&&see.fault&&!STILL[q?.id]?read(see.fault):''}</g>`}});
})();
