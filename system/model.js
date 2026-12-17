/* Design the System: the math. Pure functions, so tests/system_model.js can check them without a page.
   Units are Btu per hour, cfm, gpm, kW and °F. Air is at sea level. Equipment curves are typical sample values. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sum=a=>a.reduce((x,y)=>x+y,0);
const line=(x,pts)=>{let i=1;while(i<pts.length-1&&x>pts[i][0])i++;const [a,b]=pts[i-1],[c,d]=pts[i];return b+(d-b)*(x-a)/(c-a)};   // straight lines, carried on past both ends
const TON=12000,KW=3412,HOT=95,COLD=10;

/* ---------- air ---------- */
// ASHRAE saturation pressure, psia, then humidity ratio and enthalpy from dry and wet bulb.
const pws=t=>{const T=t+459.67;return Math.exp(t<32?-1.0214165e4/T-4.8932428-5.3765794e-3*T+1.9202377e-7*T*T+3.5575832e-10*T**3-9.0344688e-14*T**4+4.1635019*Math.log(T):-1.0440397e4/T-1.1294650e1-2.7022355e-2*T+1.2890360e-5*T*T-2.4780681e-9*T**3+6.5459673*Math.log(T))};
const hum=(db,wb)=>{const p=pws(wb),ws=.621945*p/(14.696-p);return Math.max(0,((1093-.556*wb)*ws-.24*(db-wb))/(1093+.444*db-wb))};
const enth=(db,w)=>.24*db+w*(1061+.444*db);
const wet=t=>t<45?t-3:42+(t-45)*.68;           // The wet bulb that goes with each outdoor temperature here. 76°F on the 95°F day.
const ROOM={t:75,h:enth(75,.00925)};           // 75°F and half humidity
/** Hours in a year near each temperature, in a place with cold winters and hot summers. */
const YEAR=(()=>{const b=[];for(let t=COLD;t<=HOT;t+=5)b.push([t,Math.exp(-((t-57)**2)/(2*19**2))]);const s=sum(b.map(x=>x[1]));return b.map(([t,w])=>[t,w/s*8760])})();
const year=f=>sum(YEAR.map(([t,h])=>f(t)*h));
/** Water a tower boils off: heat from one ton plus the compressor, about 15,000 Btu, over 1,050 Btu per pound. */
const EVAP=15000/1050/8.33;
const pump=(gpm,ft)=>gpm*ft/3960/.65*.746,fan=(cfm,inches)=>cfm*inches/6356/.6*.746;

/* ---------- house: 2,000 square feet, one floor ---------- */
const SHELL={
 old:{name:'Old and drafty',walls:304,win:308,roof:105,floor:100,leak:330,sun:15400},
 code:{name:'Built to code',walls:117,win:140,roof:53,floor:60,leak:180,sun:9800},
 tight:{name:'Tight and insulated',walls:72,win:78,roof:41,floor:45,leak:60,sun:6200}};
const TRUNK={small:{name:'8 × 16 in',w:8,h:16,at:800},mid:{name:'10 × 20 in',w:10,h:20,at:1200},big:{name:'12 × 22 in',w:12,h:22,at:1600}};
const HEAT={   // share of the 47°F capacity, and COP, at 5, 17 and 47°F
 hp:{cap:[[5,.47],[17,.62],[47,1]],cop:[[5,1.9],[17,2.4],[47,3.6]]},
 cold:{cap:[[5,.8],[17,.9],[47,1]],cop:[[5,2.2],[17,2.7],[47,3.9]]}};
const PRICE={kwh:.15,therm:1.5};
function shell(k){const s=SHELL[k];return{...s,air:1.08*s.leak,ua:s.walls+s.win+s.roof+s.floor+1.08*s.leak}}
function houseLoad(k,T){
 const s=shell(k),sunny=clamp((T-20)/75,.3,1),inside=3300;
 if(T<65){const d=70-T,p=[['Walls',s.walls*d],['Windows',s.win*d],['Roof and floor',(s.roof+s.floor)*d],['Air leaks',s.air*d]];const q=sum(p.map(x=>x[1])),use=Math.max(q*.1,q-inside*clamp((T-20)/30,0,1.6));return{mode:'heat',parts:p,sens:use,total:use}}   // People and lights help on milder days, not on the design night
 const d=Math.max(0,T-75),damp=800+Math.max(0,4840*s.leak/7000*(hum(T,wet(T))*7000-65)*.35);   // Part of the leaked moisture condenses on the coil.
 const p=[['Walls',s.walls*d],['Windows and sun',s.win*d+s.sun*sunny],['Roof and floor',s.roof*(d+28*sunny)],['Air leaks',s.air*d],['People and cooking',inside]];
 return{mode:T>75?'cool':'mild',parts:p,sens:sum(p.map(x=>x[1])),total:sum(p.map(x=>x[1]))+damp}
}
/** Where the blower and the ducts agree. Every duct pushes back harder as more air goes through it. */
function airflow(tons,trunk,block=1){
 const want=400*tons,ref=TRUNK[trunk].at;let lo=0,hi=want*1.2;
 for(let i=0;i<40;i++){const q=(lo+hi)/2,sp=.5*block*(q/ref)**2;if(q>want*clamp(1-.5*(sp-.5),.2,1.12))hi=q;else lo=q}
 const q=(lo+hi)/2;return{want,q,sp:.5*block*(q/ref)**2,perTon:q/tons,vel:q/(TRUNK[trunk].w*TRUNK[trunk].h/144)}
}
const gas=d=>d.sys==='furnace'||d.sys==='dual',pumps=d=>d.sys!=='furnace';
function houseHeat(d,T,q=1){   // what the equipment can make at T
 const k=d.sys==='cold'?'cold':'hp',hp=pumps(d)?Math.max(0,d.tons*TON*line(T,HEAT[k].cap))*q:0,cop=Math.max(1.2,line(T,HEAT[k].cop));
 const fire=gas(d)?d.fire*1000*.95:0,strip=pumps(d)&&!gas(d)?10*KW:0;return{hp,cop,fire,strip}
}
function house(d,T){
 const L=houseLoad(d.shell,T),a=airflow(d.tons,d.duct),s=shell(d.shell),q=clamp(.6+.4*a.perTon/400,.6,1.03),o={T,load:L,air:a,mode:L.mode};
 if(L.mode==='heat'){
  const h=houseHeat(d,T,q),dual=d.sys==='dual';
  // The heat pump goes first. A dual-fuel system hands the whole job to the furnace when the pump falls behind.
  const main=dual&&h.hp<L.total?0:h.hp,back=Math.max(0,L.total-main),fire=gas(d)?Math.min(back,h.fire):0,strip=Math.min(back-fire,h.strip);
  o.cap=dual?(main||h.fire):main+h.fire+h.strip;o.main=Math.min(main,L.total);o.fire=fire;o.strip=strip;o.cop=h.cop;
  o.kw=o.main/h.cop/KW+strip/KW+fan(a.q,a.sp+.4)*Math.min(1,L.total/o.cap);o.therm=fire/.95/1e5;
  o.inside=T+(70-T)*Math.min(1,o.cap/L.total);o.rise=gas(d)&&fire?h.fire/(1.08*a.q):(main+h.strip*(strip>0))/(1.08*a.q);
  o.supply=o.inside+o.rise;o.run=60*Math.min(1,L.total/(dual||!pumps(d)?o.cap:Math.max(1,main)))
 }else{
  o.cap=d.tons*TON*(1-.006*(T-HOT))*q;const load=L.total,eer=clamp(11.5-.12*(T-HOT),6,17),eq=T+(L.sens-s.ua*Math.max(0,T-75))/s.ua+.01;
  o.kw=Math.min(load,o.cap)/eer/1000;o.therm=0;o.run=60*Math.min(1,load/o.cap);o.main=Math.min(load,o.cap);
  const full=Math.max(eq,T)+(T<75?75-T:0);o.inside=full-(full-75)*Math.min(1,o.cap/load);o.rise=-.75*o.cap/(1.08*a.q);o.supply=o.inside+o.rise;
 }
 o.cost=o.kw*PRICE.kwh+(o.therm||0)*PRICE.therm;
 // Rooms at the end of a starved duct drift first.
 const short=clamp(1-a.q/a.want,0,.6),off=(o.mode==='heat'?-1:1)*short*(o.mode==='mild'?6:26)*clamp(Math.abs(T-70)/30,.2,1.2);
 o.rooms=[.1,.35,.5,.75,1,1].map(k=>o.inside+off*k);
 return o
}
function houseBalance(d){if(!pumps(d))return null;const q=clamp(.6+.4*airflow(d.tons,d.duct).perTon/400,.6,1.03);let lo=-40,hi=65;for(let i=0;i<40;i++){const t=(lo+hi)/2;if(houseHeat(d,t,q).hp>houseLoad(d.shell,t).total)hi=t;else lo=t}return(lo+hi)/2}
function houseTest(d){
 const a=airflow(d.tons,d.duct),c=house(d,HOT),w=house(d,COLD),need=c.load.total,give=c.cap,r=give/need,hp=pumps(d),bp=houseBalance(d),out=[];
 const max=hp?Math.max(need*1.25,need+15000):need*1.25;
 out.push({id:'size',ok:r>=.9&&give<=max,name:'Cooling size',say:r<.9?`The house gains ${n0(need)} Btu per hour on the hottest day. This unit removes ${n0(give)}. The house keeps warming up.`:give>max?`This unit is ${n0(r*100)}% of what the house needs. It cools the air fast, shuts off before it dries the air, then starts again.`:`${n0(give)} Btu per hour for a ${n0(need)} load. It runs long, steady cycles.`,part:'outdoor'});
 const heat=hp&&!gas(d)?w.cap:gas(d)?d.fire*950:w.cap,hr=heat/w.load.total;
 out.push({id:'heat',ok:hr>=1,name:'Heat on the coldest night',say:hr>=1?`It can make ${n0(heat)} Btu per hour at ${COLD}°F. The house loses ${n0(w.load.total)}.`:`The house loses ${n0(w.load.total)} Btu per hour at ${COLD}°F and the equipment makes ${n0(heat)}. It settles at ${n0(w.inside)}°F inside.`,part:'furnace'});
 if(gas(d))out.push({id:'fire',ok:hr<=1.4,name:'Furnace size',say:hr<=1.4?`The furnace is ${n0(hr*100)}% of the heat loss. ACCA allows up to 140%.`:`The furnace is ${n0(hr*100)}% of the heat loss. ACCA’s limit is 140%.${d.fire===40?' Even the smallest furnace is too big for this house. Try a heat pump.':' It will blast hot air and shut off.'}`,part:'furnace'});
 if(hp)out.push({id:'balance',ok:bp<=30||gas(d),name:'Balance point',say:`The heat pump carries the house alone down to ${n0(bp)}°F. ${gas(d)?'Below that, the furnace takes over.':bp<=30?'Below that, backup heat fills in.':'Backup heat will run for much of the winter. Cut the heat loss, or pick a pump that holds its output in the cold.'}`,part:'outdoor'});
 out.push({id:'flow',ok:a.perTon>=350&&a.perTon<=450,name:'Air over the coil',say:`${n0(a.q)} cfm, or ${n0(a.perTon)} for each ton. ${a.perTon<350?'Too little warm air reaches the coil, so it can freeze.':a.perTon>450?'The air moves too fast to dry out.':'The target is near 400.'}`,part:'coil'});
 out.push({id:'static',ok:a.sp<=.55,name:'Duct pressure',say:`${n2(a.sp)} in. of water. ${a.sp<=.55?'The blower is rated near 0.50, so it can do its job.':'The blower is rated near 0.50. It is pushing through a straw.'}`,part:'trunk'});
 out.push({id:'noise',ok:a.vel<=900,name:'Speed in the main duct',say:`${n0(a.vel)} ft per minute. ${a.vel<=900?'Quiet enough for a home.':'Past about 900 you can hear it in the bedrooms.'}`,part:'trunk'});
 return out
}

/* ---------- school: 40,000 square feet, two floors, 24 classrooms ---------- */
const SCH={area:40000,rooms:23040,ua:4900,sun:225000,plug:164000,cfm:30000};
const TOWER={small:{name:'Small',app:12},mid:{name:'Standard',app:7},big:{name:'Large',app:4}};
const oaMin=d=>d.oa*d.kids+.12*SCH.rooms+.06*(SCH.area-SCH.rooms);
function schoolLoad(d,T){
 const oa=oaMin(d),sun=SCH.sun*clamp((T-20)/75,.3,1),kids=d.kids*250,sweat=d.kids*200,wall=SCH.ua*(T-75),w=hum(T,wet(T)),fresh=T>75?4.5*oa*Math.max(0,enth(T,w)-ROOM.h):1.08*oa*(T-75);
 const parts=[['Outdoor air',fresh],['Sun and walls',sun+wall],['Lights and computers',SCH.plug],['Students',kids+sweat]],room=sun+wall+SCH.plug+kids;
 return{oa,parts,room,net:room+fresh+(T>60?sweat:0)}
}
const per=(d,T)=>{   // kW for each ton, with the tower water temperature
 const tower=Math.max(65,wet(T)+TOWER[d.tower].app);
 if(d.plant==='water')return{kw:.58*(1-.015*(85-tower)),tower};
 return{kw:(d.plant==='air'?1.18:1.1)*clamp(1-.011*(HOT-T),.45,1.15),tower:null}};
function school(d,T){
 const L=schoolLoad(d,T),o={T,load:L,unit:d.size,n:d.n},flow=clamp(L.room/(SCH.cfm*1.08*20),.4,1),cfm=SCH.cfm*flow;
 let need=Math.max(0,L.net);o.heat=T<65?Math.max(0,-L.net):0;
 const out=d.econ&&T<70?1.08*cfm*Math.max(0,75-T)*(T<=58?1.4:1):0;         // Below about 58°F outdoor air alone can be the supply air.
 const free=d.econ&&L.room>0&&T<70&&need>0?Math.min(need,Math.max(0,out-1.08*L.oa*Math.max(0,75-T))):0;
 o.free=free/TON;o.tons=(need-free)/TON;if(o.tons<.5)o.tons=0;
 o.cap=d.n*d.size;o.short=Math.max(0,o.tons-o.cap);const did=Math.min(o.tons,o.cap);
 o.on=did?Math.min(d.n,Math.ceil(did/d.size-1e-6)):0;o.share=o.on?did/(o.on*d.size):0;o.cycling=o.on>0&&o.share<.25;
 const p=per(d,T);o.tower=p.tower;o.kwt=p.kw*(o.cycling?1.25:1);o.dt=d.dt;
 o.gpm=d.plant==='rtu'?0:did*24/d.dt;o.cgpm=d.plant==='water'?did*3:0;
 const full=o.cap?o.tons>o.cap:o.tons>0;
 o.cfm=cfm;o.oaNow=free?Math.min(cfm,L.oa+free/(1.08*Math.max(1,75-T))):L.oa;
 o.kwPlant=did*o.kwt;o.kwPump=pump(o.gpm,70)+pump(o.cgpm,45);o.kwTower=d.plant==='water'?did*.05:0;o.kwFan=fan(SCH.cfm,3.5)*flow**2.5;
 o.kw=o.kwPlant+o.kwPump+o.kwTower+o.kwFan;o.therm=o.heat/.85/1e5;o.water=d.plant==='water'?did*EVAP:0;
 o.inside=(T<65&&o.heat?70:75)+(full?clamp(o.short/Math.max(1,o.tons)*38,0,20):0);o.mode=o.heat>5000?'heat':o.tons?'cool':'mild';
 o.cost=o.kw*.13+o.therm*1.2;return o
}
function schoolTest(d){
 const h=school(d,HOT),m=school(d,66),need=h.tons,r=h.cap/need,left=(d.n-1)*d.size/need,rtu=d.plant==='rtu',o=[];
 const unit=rtu?'rooftop unit':'chiller';
 o.push({id:'cap',ok:r>=1&&r<=1.3,name:'Cooling on the hottest day',say:r<1?`The school needs ${n0(need)} tons and has ${n0(h.cap)}. The upstairs classrooms lose first.`:r>1.3?`${n0(h.cap)} tons for a ${n0(need)}-ton load. The district pays for equipment that rarely runs.`:`${n0(h.cap)} tons for a ${n0(need)}-ton load.`,part:'chiller'});
 o.push({id:'air',ok:d.oa>=10&&d.oa<=15,name:'Outdoor air for students',say:d.oa<10?`${d.oa} cfm for each student, plus the floor area share. ASHRAE 62.1 calls for 10 in a classroom. The air gets stale by second period.`:d.oa>15?`${d.oa} cfm for each student is well past the 10 that ASHRAE 62.1 calls for. You pay to heat and cool all of it.`:`${d.oa} cfm for each student, plus the floor area share. That meets ASHRAE 62.1’s classroom rate.`,part:'ahu'});
 o.push({id:'spare',ok:left>=.5,name:`One ${unit} down`,say:d.n===1?`There is one ${unit}. When it stops, school closes.`:`With one down you still have ${n0(Math.max(0,left)*100)}% of the hottest-day load. ${left>=.5?'Enough to stay open while you fix it.':'Not enough to stay open.'}`,part:'chiller'});
 const part=m.tons/d.size;
 o.push({id:'part',ok:!m.cycling,name:'A mild 66°F day',say:!m.tons?'Outdoor air does the work. The compressors stay off.':m.cycling?`The school needs ${n0(m.tons)} tons, and the smallest step is a ${d.size}-ton ${unit}. It starts and stops all day. Most cannot run steadily below about a quarter of full load.`:part>1?`It needs ${n0(m.tons)} tons, so ${m.on} of ${d.n} ${unit}s run and the rest stay off.`:`It needs ${n0(m.tons)} tons, so one ${d.size}-ton ${unit} runs at ${n0(part*100)}%.`,part:'chiller'});
 o.push({id:'econ',ok:d.econ,name:'Free cooling',say:d.econ?'When it is cool outside, the dampers open and the school cools itself.':'On a 55°F morning a full school still needs cooling. Without an economizer, compressors do it.',part:'ahu'});
 if(d.plant==='water'){const t=h.tower;o.push({id:'tower',ok:t<=85.5,name:'Tower on the hottest day',say:`It sends back ${n0(t)}°F water. ${t<=85.5?'Chillers are commonly rated with 85°F.':'Chillers are commonly rated with 85°F, so this one works harder and can trip on high pressure.'}`,part:'tower'})}
 if(!rtu)o.push({id:'pump',ok:d.dt>=12,name:'Chilled water pumping',say:`${n0(h.gpm)} gpm at a ${d.dt}°F difference. ${d.dt>=12?'Less water moves the same heat.':'A wider difference moves the same heat with less water and smaller pipe.'}`,part:'pumps'});
 else o.push({id:'zone',ok:d.n>=4,name:'Comfort in each wing',say:d.n>=4?`${d.n} units can each follow their own side of the building.`:'One unit covers too much. The sunny side and the shady side need different things at 9 a.m.',part:'chiller'});
 return o
}

/* ---------- data center: 100 racks ---------- */
const DC={racks:100,unit:150};
function data(d,T){
 const heat=d.it*1.06,o={T,it:d.it,heat,perRack:d.it/DC.racks},airKw=d.liquid?heat*.3:heat;
 o.airRack=o.perRack*(d.liquid?.3:1);o.liqTons=(heat-airKw)*KW/TON;o.tons=airKw*KW/TON;
 o.cfm=airKw*KW/(1.08*20)*(d.wrap?1.1:1.5);o.mix=d.wrap?2:6+Math.min(8,.5*o.airRack);
 o.need=Math.ceil(o.tons/DC.unit-1e-6);o.cap=d.n*DC.unit;const did=Math.min(o.tons,o.cap);
 const chw=d.supply-14,tower=wet(T)+7,dry=d.reject==='dry';o.chw=chw;o.tower=dry?null:Math.max(45,tower);
 const cold=dry?T+10:tower+3,ret=chw+14;                     // Outdoor water colder than the return can do part of the job.
 o.free=clamp((ret-cold)/(ret-chw),0,1);const mech=did*(1-o.free);
 const base=dry?1.18*clamp(1-.011*(HOT-T),.45,1.15):.58*(1-.015*(85-Math.max(65,tower)));o.kwt=Math.max(.15,base*(1-.018*(chw-44)));
 o.on=mech>1?Math.min(d.n,Math.ceil(did/DC.unit-1e-6)):0;
 o.kwChill=mech*o.kwt;o.gpm=did*24/14;o.kwPump=pump(o.gpm,70)+(dry?0:pump(did*3,45));o.kwFan=fan(o.cfm,1.6);o.kwOut=did*.05+(d.liquid?o.liqTons*.06:0);
 o.kwLoss=d.it*.06+d.it*.02;o.kwCool=o.kwChill+o.kwPump+o.kwFan+o.kwOut;o.kw=d.it+o.kwCool+o.kwLoss;o.pue=o.kw/d.it;
 o.water=dry?0:did*EVAP;o.short=Math.max(0,o.tons-o.cap);
 o.inlet=d.supply+o.mix+(o.short?clamp(o.short/o.tons*70,4,40):0)+(o.airRack>30?(o.airRack-30)*.6:0);o.hot=o.inlet+(d.wrap?22:16);
 o.mode=o.free>=1?'mild':'cool';o.cost=o.kw*.09;return o
}
function dataTest(d){
 const h=data(d,HOT),m=data(d,55),ok=h.cap>=h.tons,spare=d.n-h.need,o=[];
 o.push({id:'cap',ok,name:'Cooling capacity',say:`The servers and losses make ${n0(h.heat)} kW of heat. The part that needs chillers is ${n0(h.tons)} tons, and you have ${n0(h.cap)}. ${ok?'':'The hall heats up until servers shut down.'}`.trim(),part:'chiller'});
 o.push({id:'spare',ok:spare>=1,name:'A chiller fails at 2 a.m.',say:spare>=1?`You need ${h.need} and have ${d.n}. The spare picks up the load. Operators call this N+${spare}.`:ok?`You need all ${h.need}. Lose one and the hall overheats. Operators call this N, with nothing to spare.`:'There is already too little cooling with everything running.',part:'chiller'});
 const inn=h.inlet;
 o.push({id:'inlet',ok:inn>=64.4&&inn<=80.6,name:'Air at the server inlet',say:`${n0(inn)}°F. ASHRAE recommends 64.4 to 80.6°F. ${inn>80.6?'These servers are breathing warm air.':inn<64.4?'This is colder than it needs to be, and you are paying for it.':''}`.trim(),part:'racks'});
 o.push({id:'rack',ok:h.airRack<=30,name:'Heat in each rack',say:h.airRack<=30?`Air carries ${n0(h.airRack)} kW from each rack${d.liquid?', and liquid takes the rest':''}. Air can handle that.`:`Air would have to carry ${n0(h.airRack)} kW from each rack. Published limits start around 30. Bring liquid to the chips.`,part:'racks'});
 o.push({id:'wrap',ok:d.wrap,name:'Hot air and cold air',say:d.wrap?`Doors and panels keep them apart, so fans move ${n0(h.cfm)} cfm.`:`Hot exhaust loops back to the server inlets. Fans move ${n0(h.cfm)} cfm to make up for it.`,part:'aisle'});
 o.push({id:'pue',ok:m.pue<=1.25,name:'Power beyond the servers, at 55°F',say:`Each 1.00 kW of computing takes ${n2(m.pue)} kW from the grid. That ratio is called PUE. ${m.pue<=1.25?'':m.free<.5?'Warmer supply air would let the outdoors do more of the cooling.':'Look at the fans and the mixing.'}`.trim(),part:'ups'});
 return o
}
const n0=v=>Math.round(v).toLocaleString('en-US'),n2=v=>v.toFixed(2);

const START={
 house:{shell:'code',sys:'furnace',tons:5,fire:100,duct:'small'},
 school:{plant:'water',n:1,size:180,kids:600,oa:5,econ:false,tower:'small',dt:10},
 data:{it:1000,liquid:false,wrap:false,supply:60,n:3,reject:'tower'}};
const RUN={house,school,data},TEST={house:houseTest,school:schoolTest,data:dataTest};
/** A whole year: energy, fuel, water and money. School plants run about 50 hours a week. */
function annual(k,d){
 const on=k==='school'?.3:1,f=RUN[k],g=x=>year(t=>f(d,t)[x]||0)*on;
 return{kwh:g('kw'),therm:g('therm'),water:g('water'),cost:g('cost')}
}
/** Lines for the chart: what the building needs, and what the equipment can do. */
function curve(k,d){
 const T=[];for(let t=0;t<=105;t+=2.5)T.push(t);
 if(k==='house')return{unit:'Btu/h',need:T.map(t=>[t,houseLoad(d.shell,t).mode==='mild'?null:houseLoad(d.shell,t).total]),give:T.map(t=>{const m=houseLoad(d.shell,t).mode;if(m==='mild')return[t,null];return[t,m==='heat'&&pumps(d)?houseHeat(d,t,clamp(.6+.4*airflow(d.tons,d.duct).perTon/400,.6,1.03)).hp:house(d,t).cap]})};
 if(k==='school')return{unit:'tons',need:T.map(t=>[t,school(d,t).tons]),steps:Array.from({length:d.n},(_,i)=>(i+1)*d.size)};
 const x=data(d,95);return{unit:'tons',need:T.map(t=>[t,x.tons*(1-data(d,t).free)]),steps:Array.from({length:d.n},(_,i)=>(i+1)*DC.unit),flat:x.tons}
}
const api={TON,KW,HOT,COLD,SHELL,TRUNK,TOWER,DC,SCH,START,RUN,TEST,wet,hum,enth,airflow,houseLoad,houseHeat,houseBalance,schoolLoad,oaMin,annual,curve,gas,pumps,EVAP,clamp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SystemModel=api;
})(typeof window!=='undefined'?window:globalThis);
