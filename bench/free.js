/* The bench, part 7: "I'll do it". The whole job with nobody holding your hand. Tap a thing and its valves and switches come up as real buttons and sliders.
   You can also turn the valves and drag the hoses in the picture. The clock runs about thirty times real speed. A mistake stops the clock and says what it cost. */
(function(){
'use strict';
const Rig=window.Rig,B=window.Bench,{STEPS,CHARGES,oz}=B,um=v=>Math.round(v).toLocaleString('en-US');
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.innerHTML=x;return e},btn=(c,x,f)=>{const b=h('button',c,x);b.type='button';b.onclick=f;return b};
const psig=v=>v<-.5?`${Math.round(-v)} in Hg`:`${Math.max(0,Math.round(v))} psig`;

/* ---------- every control, by place ----------
   on: a switch or valve with two words for its two states. slide: a valve you can set part way. pick: one of several. go: something you do once. */
const on=(label,part,get,act,words=['Shut','Open'],when)=>({t:'on',label,part,get,act,words,when}),slide=(label,part,get,act,show,when)=>({t:'slide',label,part,get,act,show,when}),pick=(label,get,act,opts,when)=>({t:'pick',label,get,act,opts,when}),go=(label,acts,when,part,note)=>({t:'go',label,acts,when,part,note});
const open=v=>v<.03?'Shut':v>.95?'Wide open':`${Math.round(v*100)}% open`;
const PLACES={
 truck:{name:'Truck',eye:'safe',parts:['toolBox','gloves','glasses'],controls:[
  go('Put on glasses and gloves',[['wear','glasses'],['wear','gloves']],S=>!S.wear.gloves||!S.wear.glasses,['gloves','glasses']),
  pick('What is out on the slab',S=>S.out,v=>['bring',v],()=>[['recover','Recovery machine'],['nitrogen','Nitrogen'],['evacuate','Vacuum pump'],['charge','New refrigerant']]),
  go('Finish the record',[['finish']],S=>S.fresh.given>.1&&!S.did.finish)]},
 unit:{name:'Unit and ports',eye:'ports',parts:['panel','coreBody','coreBody2','coreRod','coreRod2','coreTip','coreTip2','suctionValve','liquidValve','lineSuction','lineLiquid','flareNuts','nutUnit','nutHouse','drier','drierNew','cabinet'],controls:[
  go('Read the data plate',[['plate']],null,['panel'],'R-410A. Factory charge 6 lb 8 oz for 15 feet of line. Design pressure 450 psig high side, 250 low side. This line set is 25 feet of 3/8 inch liquid line, and every foot past 15 takes 0.6 oz.'),
  on('Core tool, suction port','coreBody',S=>S.tool.suction,v=>['tool','suction',v],['Off','On']),on('Core tool, liquid port','coreBody2',S=>S.tool.liquid,v=>['tool','liquid',v],['Off','On']),
  on('Suction core','coreRod',S=>!S.core.suction,v=>[v?'pull':'seat','suction'],['In place','Pulled'],S=>S.tool.suction),on('Liquid core','coreRod2',S=>!S.core.liquid,v=>[v?'pull':'seat','liquid'],['In place','Pulled'],S=>S.tool.liquid),
  on('Suction tool valve','coreValve',S=>S.ball.suction>.05,v=>['ball','suction',v?1:0],['Shut','Open'],S=>S.tool.suction),on('Liquid tool valve','coreValve2',S=>S.ball.liquid>.05,v=>['ball','liquid',v?1:0],['Shut','Open'],S=>S.tool.liquid),
  go('Open the liquid line at the drier',[['open']],S=>S.drier==='old',['flareNuts','nutUnit','nutHouse']),go('Fit the new drier, arrow toward the house',[['drier','right']],S=>S.drier==='open'),go('Fit the new drier, arrow toward the unit',[['drier','backward']],S=>S.drier==='open'),
  go('Take the micron gauge off',[['hose','gauge',null]],S=>S.hose.gauge==='system',['micron']),
  go('Soap the joints you touched',[['soap']],(S,J)=>S.drier==='new'&&J.read().sys>40&&S.sys.lb<.1,['flareNuts','nutUnit','nutHouse','drierNew']),
  pick('Charge to weigh in',S=>S.did.target?String(B.TARGET):'',v=>['target',+v],()=>CHARGES.map(c=>[String(c[0]),oz(c[0])]),S=>!!S.did.plate),
  go('Cap the ports',[['caps']],S=>S.fresh.given>.1&&S.core.suction&&S.core.liquid&&!S.tool.suction&&!S.tool.liquid&&!S.did.caps)]},
 gauges:{name:'Gauge set',eye:'gauges',parts:['lowGauge','highGauge','lowKnob','highKnob','hoseBlue','hoseRed','hoseYellow','gripBlue','gripRed','gripYellow'],hoses:['blue','red','yellow'],controls:[
  slide('Blue valve','lowKnob',S=>S.knob.low,v=>['knob','low',v],open),slide('Red valve','highKnob',S=>S.knob.high,v=>['knob','high',v],open),
  pick('Blue hose',S=>S.hose.blue||'',v=>['hose','blue',v||null],()=>[['','Off'],['suction','Suction port'],['liquid','Liquid port']]),pick('Red hose',S=>S.hose.red||'',v=>['hose','red',v||null],()=>[['','Off'],['suction','Suction port'],['liquid','Liquid port']]),
  pick('Yellow hose',S=>S.hose.yellow||'',v=>['hose','yellow',v||null],S=>[['','Off'],...({recover:[['in','Machine inlet']],nitrogen:[['n2','Nitrogen'],['ox','Oxygen']],charge:[['fresh','New cylinder']]}[S.out]||[])]),
  go('Purge the yellow hose',[['purge','feed']],S=>S.hose.yellow==='in'&&S.air.feed),go('Purge the hoses at the liquid tool',[['purge','fresh']],S=>S.hose.yellow==='fresh'&&S.air.fresh)]},
 machine:{name:'Recovery machine',eye:'machine',only:'recover',parts:['recPanel','recShell','recInput','recOutput','recPower','recReset','recLow','recHigh','hoseOut','gripOut'],hoses:['out','yellow'],controls:[
  pick('Inlet valve',S=>S.mac.input,v=>['input',v],()=>[['closed','Shut'],['recover','Recover'],['purge','Purge']]),on('Outlet valve','recOutput',S=>S.mac.output>.05,v=>['output',v?1:0]),on('Power','recPower',S=>S.mac.on,v=>['power',v],['Off','On']),
  go('Press the reset button',[['reset']],S=>S.mac.trip,['recReset']),pick('Gray hose',S=>S.hose.out||'',v=>['hose','out',v||null],()=>[['','Off'],['vapor','Vapor valve'],['liquid','Liquid valve']]),go('Purge the gray hose',[['purge','out']],S=>S.hose.out&&S.air.out)]},
 cylinder:{name:'Cylinder and scale',eye:'tank',only:'recover',parts:['tankBody','tankVapor','tankLiquid','tankTag','scalePad','scaleRemote','scaleZero'],controls:[
  pick('Cylinder',S=>S.tank||'',v=>['tank',v],()=>[['A','A: R-410A, 12.4 lb in it'],['B','B: R-410A, 37.4 lb in it'],['C','C: R-22, 8.2 lb in it']],S=>!S.mac.t0&&!S.hose.out),
  go('Zero the scale',[['zero']],S=>!!S.tank&&!S.mac.t0,['scaleZero']),on('Vapor valve','tankVapor',S=>S.valve.vapor>.05,v=>['valve','vapor',v?1:0],undefined,S=>!!S.tank),on('Liquid valve','tankLiquid',S=>S.valve.liquid>.05,v=>['valve','liquid',v?1:0],undefined,S=>!!S.tank),
  go('Write down the weight',[['weigh']],S=>S.drier==='old'&&!!S.did.zero&&S.mac.t0!==undefined&&!S.mac.on)]},
 nitrogen:{name:'Nitrogen',eye:'n2',only:'nitrogen',parts:['n2Body','n2Valve','n2Reg','n2Screw','n2Relief','n2Bleed','oxBody','oxReg','oxValve','oxScrew'],hoses:['yellow'],controls:[
  on('Tank valve','n2Valve',S=>S.n2.valve>.05,v=>['n2valve',v?1:0]),slide('Regulator','n2Screw',S=>S.n2.screw,v=>['screw',v],v=>v<.004?'Backed out':`${Math.round(v*400)} psig`),
  on('Bleed valve at the regulator','n2Bleed',S=>S.n2.loose,v=>['loose',v],['Shut','Open'],S=>S.hose.yellow==='n2')]},
 pump:{name:'Vacuum pump',eye:'vac',only:'evacuate',parts:['pumpBody','pumpSwitch','pumpSight','pumpBallast','pumpValve','pumpIntake','micron','hoseVac','gripVac'],hoses:['vac'],controls:[
  pick('1/2 inch hose',S=>S.hose.vac||'',v=>['hose','vac',v||null],()=>[['','Off'],['pump','On the suction core tool']]),pick('Micron gauge',S=>S.hose.gauge||'',v=>['hose','gauge',v||null],()=>[['','Off'],['system','On the core tool'],['pump','On the pump']]),
  on('Pump','pumpSwitch',S=>S.pump.on,v=>['pump',v],['Off','On']),on('Valve at the pump','pumpValve',S=>S.pump.valve>.05,v=>['pumpValve',v?1:0]),on('Gas ballast','pumpBallast',S=>S.pump.ballast>.05,v=>['ballast',v?1:0]),on('Suction tool valve','coreValve',S=>S.ball.suction>.05,v=>['ball','suction',v?1:0]),
  go('Change the pump oil',[['oil']],S=>S.pump.oil!=='clear'&&!S.pump.on,['pumpSight']),go('Time the standing test',[['hold']],(S,J)=>!S.pump.on&&S.ball.suction<.05&&J.read().microns<5000)]},
 fresh:{name:'New refrigerant',eye:'charge',only:'charge',parts:['freshBody','freshValve','scalePad','scaleRemote','scaleZero','micron'],hoses:['yellow'],controls:[
  on('Cylinder','freshBody',S=>S.fresh.out,v=>['fresh',v],['On the slab','On the scale']),on('Cylinder stands','',S=>S.fresh.flip,v=>['flip',v],['Upright','Upside down'],S=>S.fresh.out),go('Zero the scale',[['zero']],S=>S.fresh.out&&!S.fresh.given,['scaleZero']),
  slide('Cylinder valve','freshValve',S=>S.fresh.valve,v=>['freshValve',v],open,S=>S.fresh.out),go('Take the micron gauge off',[['hose','gauge',null]],S=>!!S.hose.gauge,['micron'])]}};
const GOALS=['Recover the refrigerant to the level the rule asks for, and know the weight.','Change the filter drier and hold 250 psig of nitrogen.','Pull a vacuum that holds under 500 microns for ten minutes.','Weigh in the right charge and write the record.'];

B.free=host=>{
 host.classList.add('on','free');host.textContent='';const stage=h('div','play-stage');host.append(stage);
 const rig=Rig.open(stage,{look:'studio',label:'3D view of the job. Arrow keys turn it, plus and minus zoom, Home resets. Every valve and hose also has a button beside the picture.',wheel:'focus'});
 if(!rig){host.classList.remove('on','free');host.classList.add('off');host.innerHTML='<p class="play-none">Your browser cannot show the 3D bench. The whole job is written out below.</p>';return null}
 const J=B.job();J.careful=true;const Y=B.yard(rig,J),S=J.S,hands=Rig.hands(rig);Y.choice=false;
 /* The record: what went wrong at each step, which steps it has, and the job itself as it stands, so it can wait and go on here or on another computer. */
 const R=window.Record,old=R?.open('bench','bench-job'),was=old?.data,back=!!was?.place?.job&&was.items.length>0&&J.unpack(was.place.job),log=back?old:R?.begin({kind:'bench',ref:'bench-job',title:'The job, start to finish',of:STEPS.length});
 const trouble=back?Object.fromEntries(Object.entries(was.place.trouble||{}).filter(([k,n])=>STEPS.some(s=>s.id===k)&&Number.isInteger(n))):{},fault=id=>{trouble[id]=(trouble[id]||0)+1},kept=new Set(back?was.items.map(i=>i.id.slice(10)):[]);let went=back;
 /** A step nobody did because the refrigerant was already in the air. It is over, and it does not count as done. */
 const skipped=s=>!!S.did['no_'+s.id],count=(done=STEPS.map(s=>s.done(S,J)))=>STEPS.filter((s,i)=>done[i]&&!skipped(s)).length;
 const keep=()=>{if(kept.size&&!host.classList.contains('over'))log?.place({step:count(),of:STEPS.length,trouble,helped,job:J.pack()})};addEventListener('pagehide',keep);
 const top=h('div','play-top','<p class="play-name">The job, start to finish</p>'),bar=h('ol','play-bar'),card=h('div','play-card'),head=h('div','play-head'),body=h('div','play-body'),foot=h('div','play-foot'),tools=h('div','play-tools'),reads=h('dl','play-reads'),live=h('p','play-live'),spots=h('div','places');
 bar.setAttribute('aria-label','Progress');live.setAttribute('aria-live','polite');spots.setAttribute('role','group');spots.setAttribute('aria-label','Go to');top.append(bar);card.append(head,body,foot);host.append(top,spots,tools,reads,card,live);
 let at=null,rows=[],held=[],speed=!back,stopped=false,helped=back?Math.round(+was.place.helped)||0:0,asked=null,timer=null,last=0,ch=null;
 const say=t=>{live.textContent='';setTimeout(()=>live.textContent=t.replace(/<[^>]+>/g,' '),60)};
 /* ---------- doing things ---------- */
 /** Both gas cylinders stand there until one is chosen. Said before anything is moved, so the second one is built by the time a hose can go to it. */
 const offer=()=>{Y.choice=S.out==='nitrogen'&&!S.n2.gas};
 function act(list,quiet){let bad='',note='';for(const m of list){const r=J.act(...m);if(r.ok===false){bad=r.say;break}note=r.note||note}offer();if(!quiet)Y.arrange(500);else Y.paint();paint();keep();if(!stopped)tellNote(bad||note,bad);return!bad}
 /** The line under the controls. */
 function tellNote(t,no){const n=body.querySelector('.note');if(n){n.textContent=t;n.className=no?'note no':'note'}if(t)say(t)}
 function rowFor(c){
  const el=h('div','ctl');let set=()=>{};
  if(c.t==='on'){const b=btn('sw','',()=>act([c.act(!c.get(S))]));el.append(h('span','',c.label),b);set=()=>{const v=!!c.get(S);b.textContent=c.words[v?1:0];b.setAttribute('aria-pressed',v);b.setAttribute('aria-label',`${c.label}: ${c.words[v?1:0]}`)}}
  else if(c.t==='slide'){const l=h('label','range'),o=h('output'),r=h('input');r.type='range';r.min=0;r.max=1;r.step=.005;l.append(h('span','',c.label),o,r);el.append(l);r.oninput=()=>{act([c.act(+r.value)],true);c.turn?.set(+r.value,true)};set=()=>{const v=c.get(S);if(document.activeElement!==r||Math.abs(r.value-v)>.01)r.value=v;o.textContent=c.show(v);r.setAttribute('aria-valuetext',o.textContent);c.turn?.set(v,true)}}
  else if(c.t==='pick'){const l=h('label','sel'),s=h('select');l.append(h('span','',c.label),s);el.append(l);let had='';s.onchange=()=>{if(!act([c.act(s.value)]))s.value=c.get(S)};set=()=>{const o=c.opts(S),k=JSON.stringify(o);if(k!==had){had=k;s.textContent='';if(!o.some(x=>x[0]===c.get(S)))s.append(new Option('Choose',c.get(S)));for(const [v,t] of o)s.append(new Option(t,v))}if(s.value!==c.get(S))s.value=c.get(S)}}
  else{const b=btn('do',c.label,()=>{if(act(typeof c.acts==='function'?c.acts(S):c.acts)&&c.note)tellNote(c.note)});el.append(b)}
  return{c,el,set(){const show=!c.when||!!c.when(S,J);el.hidden=!show;if(show)set()}}}
 const ended=()=>host.classList.contains('over');
 /** On a phone a new place starts at the top, with the picture and its controls in sight. */
 const top0=()=>{if(!wide.matches)host.scrollIntoView({block:'start',behavior:rig.calm?'auto':'smooth'})};
 /** Go to a place: its controls come up, the camera goes there, and its valves and hoses can be moved by hand. */
 function visit(k,fly=true){
  if(ended()){rig.fly(Y.eye[PLACES[k]?.eye]||Y.eye.all,900);return}   // the record stays up, only the camera goes there
  at=k;for(const x of held)x.off();held=[];rows=[];ch=null;const p=PLACES[k];head.innerHTML='';body.innerHTML='';
  if(!p){head.append(h('p','where','Work order'),h('h2','','Dead compressor, 3&nbsp;ton condensing unit'));body.append(h('div','say',`<p>The compressor is shorted to ground. The crew lead will swap it while the system is open. The power is off and locked out. The rest is yours.</p><ol class="goals">${GOALS.map(g=>`<li>${g}</li>`).join('')}</ol><p>Tap a thing to work on it, or choose a place at the top. Press Hint any time.</p>`),h('p','note'));if(went){const w=h('div','went',`<p>You left this job with ${count()} of ${STEPS.length} steps done${S.t>=1?`, ${Math.floor(S.t)} minutes in`:''}. Everything stands the way you left it. The clock is stopped.</p>`);w.append(btn('','Run the clock and go on',()=>{went=false;if(!speed)hold.click();visit(null,false)}),btn('','Start the job again',()=>{log?.end({left:true});B.page.open('job')}));body.prepend(w)}if(fly)rig.fly(Y.eye.all,900);foots();paint();return}
  head.append(h('p','where','Work on it'),h('h2','',p.name));const list=h('div','ctls');for(const c of p.controls){c.turn=null;const r=rowFor(c);rows.push(r);list.append(r.el)}const n=h('p','note');n.setAttribute('aria-live','polite');body.append(list,n);
  if(k==='pump'){ch=B.chart({title:'Micron gauge',log:true,min:100,max:1e6,span:20,target:500,h:150});body.append(ch.el);ch.set(S.trace||[])}
  foots();paint();if(fly)rig.fly(Y.eye[p.eye],900);wire()}
 function wire(){
  for(const x of held)x.off();held=[];const p=PLACES[at];if(!p)return;
  for(const r of rows){const c=r.c;if(c.t==='slide'&&!r.el.hidden&&rig.part(c.part))held.push(c.turn=hands.turn(c.part,{axis:c.part==='n2Screw'?'z':c.part==='freshValve'?'y':'x',turns:2,value:c.get(S),on:v=>act([c.act(v)],true),grip:false}))}
  for(const k of p.hoses||[]){const hose=Y.hose(k);if(!hose||!hose.line.visible)continue;const land=Y.land(k);if(!Object.keys(land).length)continue;
   held.push(hands.carry(hose.grip,{spots:land,home:Y.rest(k),grip:{blue:'Blue',red:'Red',yellow:'Yellow',out:'Gray',vac:'1/2 inch'}[k],move:Y.follow(k),drop:s=>{if(!act([['hose',k,s]])){Y.arrange(500)}rewire()},miss:()=>{if(S.hose[k])act([['hose',k,null]]);else Y.arrange(300);rewire()}}))}}
 let again=0;const rewire=()=>{clearTimeout(again);again=setTimeout(()=>{if(!stopped)wire()},700)};
 rig.on('pick',n=>{if(!n||stopped)return;for(const r of rows){const c=r.c,ps=[].concat(c.part||[]);if(!r.el.hidden&&ps.includes(n)&&(c.t==='on'||c.t==='go')){r.el.querySelector('button').click();return}}
  const k=Object.keys(PLACES).find(k=>(!PLACES[k].only||PLACES[k].only===S.out)&&PLACES[k].parts.includes(n));if(k&&k!==at&&!ended()){visit(k);top0()}else if(Rig.PARTS[n]){const [a,b]=Rig.PARTS[n],t=rig.tag(n,`<b>${a}</b><em>${b}</em>`,{cls:'tip',dy:-26});t.top=true;say(`${a}. ${b}`);setTimeout(()=>t.remove(),6000)}});
 /* ---------- hints ---------- */
 /* The first press says what is next and where. The second one goes there. */
 function hint(){const s=J.next();if(!s)return;const n=J.todo(s)||{say:s.say,at,parts:[]},far=n.at&&n.at!==at;if(far&&asked===n){visit(n.at);top0()}tellNote(far&&asked!==n?`${n.say} It is under ${PLACES[n.at].name}.`:n.say);asked=n;if(n.at===at){rig.mark('want',n.parts);setTimeout(()=>rig.mark('want',[]),5000)}}
 function doIt(){const s=J.next();if(!s)return;helped++;fault(s.id);J.careful=false;J.help(s);J.careful=true;J.halt=false;asked=null;offer();keep();const k=s.needs.at(-1).at;Y.arrange(800).then(()=>{if(ended())return;if(PLACES[k]&&(!PLACES[k].only||PLACES[k].only===S.out)&&k!==at)visit(k);else rewire()});paint();tellDone(s.name)}
 const tellDone=t=>tellNote(`Done: ${t}.`);
 function foots(){foot.textContent='';foot.append(btn('back',at?'Work order':'Look around',()=>visit(null)),btn('hint','Hint',hint),btn('onward','Do this step for me',doIt))}
 /* ---------- when something goes wrong ---------- */
 J.on(e=>{if(!J.careful)return;stopped=true;const on=J.next()?.id;if(on)fault(on);const old=[...body.childNodes],oh=[...head.childNodes];head.textContent='';head.append(h('p','where',e.kind==='bad'?'That cost you':'Caught in time'),h('h2','',e.title));for(const x of old)x.remove();const b=h('div','cost '+e.kind,`<p>${e.text}</p>`);body.append(b);foot.textContent='';const g=btn('onward','Back to work',()=>{stopped=false;J.halt=false;head.replaceChildren(...oh);body.replaceChildren(...old);foots();paint();rewire();head.querySelector('h2')?.focus?.()});foot.append(g);say(`${e.title}. ${e.text}`);if(e.id==='vent'||e.id==='pulled')Y.puff('g','mid',1.6);if(e.id==='early'||e.id==='coreOut'||e.id==='n2out')Y.puff('g','mid',2.4);if(e.id==='pop')Y.pop();if(e.id==='trip')rig.mark('bad',['recReset']);setTimeout(()=>rig.mark('bad',[]),4000);g.focus()});
 /* ---------- readings and the clock ---------- */
 const READ={low:['Blue gauge',()=>psig(Y.now.low),'low'],high:['Red gauge',()=>psig(Math.max(0,Y.now.high)),'high'],lb:['Scale',()=>S.out==='charge'&&S.did.tare?oz(S.fresh.given):S.out==='recover'&&S.drier==='new'?oz(Y.now.scale):S.scale.on?`${(Math.abs(Y.now.scale)<.03?0:Y.now.scale).toFixed(1)} lb`:'Off',''],um:['Micron gauge',()=>!S.hose.gauge?'Off':Y.now.gauge>20000?'Above range':um(Y.now.gauge>9999?Math.round(Y.now.gauge/100)*100:Y.now.gauge),''],full:['Cylinder full',()=>`${Math.round(Y.now.fill*100)}%`,''],clock:['On the job',()=>`${Math.floor(S.t)} min`,'']},cells={};
 for(const k in READ){const d=h('div',READ[k][2],`<dt>${READ[k][0]}</dt><dd><b></b></dd>`);cells[k]=d;reads.append(d)}
 function paint(){
  if(!Y.now)return;for(const k in READ){const show=k==='um'?S.out==='evacuate':k==='full'?S.out==='recover'&&!!S.tank:k==='lb'?S.out==='recover'||S.out==='charge':true;cells[k].hidden=!show;if(show){const b=cells[k].querySelector('b'),t=READ[k][1]();if(b.textContent!==t)b.textContent=t}}
  let more=false;for(const r of rows)r.set();const done=STEPS.map(s=>s.done(S,J)),n=count(done);STEPS.forEach((s,i)=>{if(done[i]&&!kept.has(s.id)){kept.add(s.id);log?.answer({id:'bench-job/'+s.id,ok:!trouble[s.id]&&!skipped(s),tries:1+(trouble[s.id]||0)});more=true}});if(more)keep();if(bar.children.length!==STEPS.length)bar.replaceChildren(...STEPS.map(()=>h('li','','<i></i>')));done.forEach((d,i)=>bar.children[i].firstChild.className=!d?'':skipped(STEPS[i])?'no':'yes');bar.setAttribute('aria-label',`${n} of ${STEPS.length} steps done`);
  places();if(!J.next()&&!host.classList.contains('over')){log?.end({place:{job:undefined}});over();R?.after?.(body,{kind:'bench',ref:'bench-job'})}}
 let shown='';function places(){const list=[[null,'Work order'],...Object.entries(PLACES).filter(([,p])=>!p.only||p.only===S.out).map(([k,p])=>[k,p.name])],k=JSON.stringify([list,at]);if(k===shown)return;shown=k;spots.replaceChildren(...list.map(([k,n])=>{const b=btn('',n,()=>{visit(k);top0()});if(k===at)b.setAttribute('aria-current','true');return b}))}
 function tick(){const t=performance.now(),dt=Math.min(.4,(t-last)/1000);last=t;if(stopped||!speed||document.hidden||host.classList.contains('over'))return;const busy=S.rate>.01||S.mac.on||S.pump.on||(S.n2.valve>.05||S.n2.loose)&&S.hose.yellow==='n2'||S.mac.ran&&S.drier==='old'&&!S.did.waited||S.did.pressed&&!S.did.sat||S.test&&!S.test.over||S.fresh.valve>.05;run(dt/60*(busy?S.fresh.valve>.05?S.hose.gauge?5:14:30:4))}
 function run(min){J.run(min);if(S.out==='evacuate'&&S.hose.gauge){const l=S.trace||(S.trace=[]),m=J.read().gauge;S.traceT??=S.t;if(!l.length||S.t-S.traceT-l.at(-1).t>.15){l.push({t:S.t-S.traceT,m});ch?.set(l)}}Y.paint();paint()}
 timer=setInterval(tick,120);last=performance.now();
 const skip=btn('ahead','Skip 5 min',()=>{if(!stopped)for(let i=0;i<20&&!J.halt;i++)run(.25)}),hold=btn('hold',speed?'Stop the clock':'Run the clock',()=>{speed=!speed;hold.textContent=speed?'Stop the clock':'Run the clock';hold.setAttribute('aria-pressed',!speed)});hold.setAttribute('aria-pressed',!speed);tools.append(hold,skip,btn('','See it all',()=>rig.fly(Y.eye.all,800)));
 /* ---------- the end ---------- */
 function over(){host.classList.add('over');clearInterval(timer);const bad=S.events.filter(e=>e.kind==='bad'),near=S.events.filter(e=>e.kind==='stop');at=null;places();for(const x of held)x.off();held=[];rows=[];head.replaceChildren(h('p','where','Job finished'),h('h2','',S.did.ventAll?'It runs, but the refrigerant went into the air.':bad.length?'It runs. Read what it cost.':'Clean job.'));
  const lost=STEPS.filter(skipped).length;
  body.innerHTML=`${S.did.ventAll?`<p>You opened this unit before the refrigerant was out. Letting it go on purpose breaks the Clean Air Act. ${lost} recovery ${lost===1?'step was':'steps were'} never done, and ${lost===1?'it does':'they do'} not count. Do the job again and take the refrigerant out first.</p>`:''}<p class="tallyPlay"><b>${bad.length}</b> ${bad.length===1?'mistake':'mistakes'}, <b>${near.length}</b> caught in time, <b>${helped}</b> ${helped===1?'step':'steps'} done for you</p>${bad.length?`<ul class="costs">${bad.map(e=>`<li><b>${e.title}.</b> ${e.text}</li>`).join('')}</ul>`:''}<p class="play-do">Service record</p><table class="record">${B.record(J).map(([a,b])=>`<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table>`;foot.replaceChildren(btn('onward','Do it again',()=>B.page.open('job')));rig.fly(Y.eye.all,1200);head.querySelector('h2').tabIndex=-1;head.querySelector('h2').focus({preventScroll:true})}
 const wide=matchMedia('(min-width:900px)'),layout=()=>rig.pad(wide.matches?{left:card.offsetWidth+36,right:16,top:60,bottom:86}:{left:0,right:0,top:20,bottom:0});wide.addEventListener('change',layout);new ResizeObserver(layout).observe(host);layout();
 if(back)Y.arrange(0);rig.jump(Y.eye.all);visit(null,false);
 return{rig,J,Y,act,visit,run,hint,doIt,free:true,get at(){return at},stop(){keep();removeEventListener('pagehide',keep);clearInterval(timer);host.classList.remove('free','over')}}};
B.PLACES=PLACES;
})();
