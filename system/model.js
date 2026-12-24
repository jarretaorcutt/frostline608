/* Design the System: the math. Pure functions, so tests/system_model.js can check them without a page.
   Units are Btu per hour, cfm, gpm, kW and °F. Air is at sea level. Equipment curves are typical sample values. */
(function(root){
'use strict';
const PL=typeof module!=='undefined'&&module.exports?require('./places.js'):root.SystemPlaces;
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

/* ---------- places: climate, elevation, grid ----------
   The house and school keep YEAR above. The data center reads a climate, one per metro in places.js, plus 'chicago':
   the place every design had before climates existed (95/10°F design days, sea level, 1,308 kWh per kW, 34 in of rain on the hall).
   Old links without a climate key load as 'chicago' and give today's numbers. New designs start in Reno. */
const LEGACY={id:'chicago',name:'Chicago',state:'IL',elevFt:0,hotDb:HOT,hotMcwb:76,coldDb:COLD,pvKwhPerKw:1308,rainIn:37.86,rainHallIn:34,egridLb:1397.3,legacy:true};
/** Hours in a year near each temperature: a bell curve over the bins from the cold design day to the hot one (5°F apart).
    Chicago is the original (centre 57, spread 19). Elsewhere the centre is halfway between the design days and the spread is a fifth of their gap
    (a simplification: the 99.6% cold day sits about 2.65 spreads below the middle, and we put the 1% hot day the same distance above, where a true bell would put it at 2.33). */
const yearFor=C=>{const lo=C.coldDb,hi=C.hotDb,n=Math.max(1,Math.round((hi-lo)/5)),st=(hi-lo)/n,mu=C.legacy?57:(hi+lo)/2,sg=C.legacy?19:(hi-lo)/5.3,b=[];
 for(let i=0;i<=n;i++){const t=lo+i*st;b.push([t,Math.exp(-((t-mu)**2)/(2*sg**2))])}const q=sum(b.map(x=>x[1]));return b.map(([t,w])=>[t,w/q*8760])};
const CLIM={};
for(const m of [...PL.PLACES,LEGACY]){
 const mc=m.hotMcwb==null?Math.round(wet(m.hotDb)):m.hotMcwb,k=m.legacy?1:mc/wet(m.hotDb),Y=yearFor(m);
 CLIM[m.id]={...m,hot:m.hotDb,cold:m.coldDb,pv:m.pvKwhPerKw,mcwb:mc,mcwbAssumed:!!m.mcwbAssumed,
  dens:1-.033*m.elevFt/1000,derate:1-.031*m.elevFt/1000,           // air density ratio (c# rule 1); air-cooled capacity (c# rule 4)
  wet:T=>Math.min(T-1,k*wet(T)),                                    // today's wet bulb rule, scaled to hit this place's coincident wet bulb on its hot day
  // ASSUMPTION: river water follows the weekly air temperature on a flatter line, 60°F at 65°F air and 80°F at 95°F and up, down to 40°F
  // at 35°F air and below. Rivers lag and damp the air's swings, and a moving river stays liquid, so it bottoms out a little above freezing in winter.
  river:T=>clamp(60+(T-65)*20/30,40,80),
  YEAR:Y,deg:sum(Y.map(([t,h])=>Math.max(0,65-t)*h)),
  rainGal:(m.rainHallIn||m.rainIn)*196*96*.623*.9,rainGar:m.rainIn*2000*.623*.9}}
CLIM.chicago.wet=wet;
for(const m of PL.PLACES){const k=m.id.replace(/-[a-z]{2}$/,'');if(!CLIM[k])CLIM[k]=CLIM[m.id]}   // short names: 'reno', 'phoenix', 'denver'. 'chicago' stays the original place; the metro is 'chicago-il'.
const CLIMATES=[...PL.PLACES.filter(m=>m.id!=='chicago-il').map(m=>CLIM[m.id]),CLIM.chicago].sort((a,b)=>a.name.localeCompare(b.name));
const DEFAULT_CLIMATE='reno';
const climate=id=>CLIM[id]||CLIM[DEFAULT_CLIMATE];
const climOf=d=>climate(d&&d.climate!==undefined?d.climate:'chicago');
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
const DC={racks:100,unit:150};          // the hall's chillers: 150 tons each
const BLOCKT=150*3412/12000;             // the module's dry coolers are 150 kW each, which is 43 tons, not 150 tons
const unitT=d=>d.scale==='block'?BLOCKT:DC.unit;
// What the neighbors feel. A saved design that lacks one of these gets the default.
const DEF={site:'town',quiet:false,wall:false,grid:'local',solar:0,store:0,backup:'diesel2',reuse:'none',rain:false,scale:'hall',circuit:'120-15',houseShell:'code',offsite:{},rise:5};
const SITE={town:150,edge:600,far:2000};          // feet to the nearest home
const GRID={clean:242,avg:767,coal:1397};         // overrides. The default is 'local': the place's own eGRID rate (see gridLb)
const gridLb=(d,C)=>d.grid==='local'?C.egridLb:GRID[d.grid];
         // lb CO2 per MWh (EPA eGRID: 242.1, 767.2, 1,397.3)
const SRC={dry:[70,62],adia:[70,62],tower:[60,52],ground:[45,45],river:[45,45]};   // dBA at 10 m, standard and quiet. Air-cooled chiller 70 (noise#4: 66.5 to 72.5 at 10 m). Spray changes the water, not the fans, and on a hot day they run flat out, so spray = dry. Tower 60 at 10 m is about 56 at 15 m, inside the 50 to 62 dBA that CTI-certified Marley NC cells of 150 to 500 tons list at 15 m on the loud side (SPX NC sound table, 2026). Ground: pumps only, our assumption
const BLOCKSRC=[58,50];   // the module's dry coolers, with or without spray: dBA at 10 m (noise#3, Airedale 46 to 60 at 10 m), quiet fans 8 dB less (noise#22)
const GEN={dba:75,m:7,kw:2000,hours:100};         // enclosed set, 75 dBA at 7 m (noise#11); sets of 2 MW are our assumption; test hours cap per 40 CFR 60.4211(f)
// ASSUMPTION: air-cooled machines (dry coolers, air-cooled chillers) lose about 1% of capacity for each °F of air above 95°F, a typical slope in maker
// derating tables; spray lowers the air the coil sees, so a spray cooler is derated at the sprayed air temperature.
const hotDerate=t=>clamp(1-.01*Math.max(0,t-95),.5,1);
const LATENT_COLD=.75,SPRAYT=75,SPRAYEFF=.8,AIRRISE=20;   // tower: share of heat leaving as vapor in 30°F air; spray starts at 75°F dry bulb, wets the air .8 of the way to wet bulb; air warms 20°F through the coil
const COC=4,SUN=1308,BATT=334,BORE=300;    // cycles of concentration; kWh per kW of solar a year (Chicago-like); $ per kWh of battery (2024); ft of bore per ton
const RAINGAL=196*96*34*.623*.9;                  // gal a year: roof 196 x 96 ft, 34 in of rain, .623 gal per ft2 per inch, 90% caught
const NOX={diesel2:[6.4,.20],diesel4:[.67,.03]};  // g per kWh, NOx and PM, for sets this big (40 CFR 1039, over 560 kW): Tier 2, which counts NOx and unburned fuel together, and Tier 4 final
const HOMES=500,HOMEMWH=17.9;                     // homes on the heating main, MWh of heat each a year
const LIMIT={dbaLot:55,dbaHome:45,wue:.4,pue:1.2,hourly:.9,erf:.1};   // Loudoun County at the lot line next to homes; Eden, WI at a home, day and night, with every generator at full load; Climate Neutral Data Centre Pact; Germany, law in force December 2026; power#2; Germany, law in force December 2026
// What the picked place asks for itself, as read in December 2026. It is shown beside the page's own limits, which stay the same everywhere so designs can be compared.
const TOWN={'reno-nv':'Reno’s own code says 49 at night and 65 by day at a home’s lot line. The city paused new data center applications in June 2026.','phoenix-az':'Phoenix’s own code says 55 by day and 45 at night at the nearest home lot.'};
const VEGAS=(d,C)=>C.id==='las-vegas-nv'&&(d.reject==='tower'||d.reject==='adia')?' As of December 2026 the Las Vegas water district does not serve new buildings cooled this way, other than single-family homes.':'';
/* ---------- power from somewhere else ----------
   d.offsite is {source id: MW} for sources far away, plus the on-site solar (d.solar) and battery (d.store). Energy delivered = MW x 8,760 x capacity factor x .95 lost on the way.
   Firm sources (geothermal, nuclear, hydro; gas for comparison) cover their share of the load in every hour. Solar and wind need the battery. */
const SRCS=Object.fromEntries(PL.SOURCES.map(x=>[x.id,x]));
const ACRE=SRCS.solar.acres;   // acres per MW of solar on site: the one land figure, from places.js and its source
const OFFSITE=['solar_far','wind','geo','nuclear','smr','hydro','gas'],CLEANFIRM=['geo','nuclear','smr','hydro'],WIRE=.95;
const midPrice=a=>a?(a[0]+a[1])/2:null;
/** What the supply does for one design: kwh is the site's yearly use, onKwh the on-site solar. */
function mix(d,C,kwh,onKwh){
 const mw=d.offsite||{},del={},supplyMwh={solar:onKwh/1000},miss=[];let acres=0,gal=0,cost=0,all=0;
 for(const id of OFFSITE){const m=mw[id]||0,x=SRCS[id];del[id]=m*8760*x.cf*WIRE*1000;supplyMwh[id]=del[id]/1000;all+=supplyMwh[id];acres+=m*(x.acres||0);gal+=supplyMwh[id]*(x.gal||0);
  if(m>0){const p=midPrice(x.price);if(p==null)miss.push(id);else cost+=supplyMwh[id]*p}}
 const fcK=sum(CLEANFIRM.map(i=>del[i])),fC=Math.min(1,fcK/kwh),gF=fcK?sum(CLEANFIRM.map(i=>del[i]*SRCS[i].g))/fcK:0,rem=1-fC;
 const sK=onKwh+del.solar_far,wK=del.wind,vK=sK+wK,gV=vK?(sK*SRCS.solar.g+wK*SRCS.wind.g)/vK:0;
 const rs=rem>1e-9?sK/kwh/rem:0,rw=rem>1e-9?wK/kwh/rem:0;
 // Solar alone covers up to half the hours with the sun up (a small field covers .3 of its share). Wind covers about half its share, never more than .65 of the hours (ASSUMPTION). The battery covers the rest at .85 round trip (power#12).
 const day=Math.min(.5,.3*rs),wd=Math.min(.65,.5*rw),direct=1-(1-day)*(1-wd),surplus=Math.max(0,rs+rw-direct),varH=Math.min(1,direct+Math.min(d.store/24*.85,surplus*.85));   // the battery can only give back .85 of the solar and wind energy left over after the hours they cover directly, so the hourly match can never pass the yearly energy
 const annual=Math.min(1,fC+vK/kwh),hourly=fC+rem*varH,gasServed=Math.min(del.gas/kwh,Math.max(0,1-hourly)),grid=Math.max(0,1-hourly-gasServed);
 const tons=(fC*gF+rem*varH*gV+gasServed*SRCS.gas.g)*kwh/1e6+grid*kwh*gridLb(d,C)*.4536/1e6;
 // The share of a year's hours each source covers, for the bar in the power menu. They add to 1.
 const used=Math.min(direct,varH),sw=day+wd?day/(day+wd):0,hours={firm:Object.fromEntries(CLEANFIRM.map(i=>[i,fcK?fC*del[i]/fcK:0])),solar:rem*used*sw,wind:rem*used*(1-sw),battery:rem*(varH-used),gas:gasServed,grid};
 return{hours,annualMatch:annual,hourlyMatch:hourly,tco2:tons,gridShare:grid,firmShare:Math.min(1,(fcK+del.gas)/kwh),supplyMwh,offsiteAcres:acres,offsiteWaterGal:gal,supplyCost:cost,supplyCostMissing:miss,supplyCostPerMwh:all?cost/all:0,
  pvNeedKw:kwh/C.pv,roofNeedFt2:kwh/C.pv*PVFT2}
}

/* ---------- scales: a hall, a module beside the school, a rack in a garage ----------
   SCALE[k] is read by the controls, so it says everything a scale changes:
    label, blurb   words for the scale button
    it             computing load slider {min,max,step,def} in kW (changing scale sets it to def)
    reject, reuse, backup, site   the values each pick control may show at this scale (first one is the fallback)
    siteFt         feet to the nearest home (garage: the neighbor's window)
    solar          {min,max,step,unit}; hall and block are MW, garage is roof kW
    offsite        most MW of each far-away source (none at the garage)
    store          battery hours that may be picked
    hide           control ids not shown at this scale (hidden, never deleted): n, supply, liquid, wrap, rain, site, wall, circuit
    lim            what fill() clamps to: {it:[lo,hi],solar:[lo,hi]}. For the hall this is wider than the slider, so an old link or a small test hall still runs.
   Controls not named here (grid, quiet, store, rain) show at every scale unless listed in hide.
   garage-only fields: circuit (see CIRCUIT) and houseShell (the house the heat goes to, default 'code'). */
const SCALE={
 hall:{label:'A hall',blurb:'100 racks in their own building',it:{min:500,max:5000,step:250,def:1000},reject:['tower','dry','adia','ground','river'],reuse:['none','school','district'],backup:['diesel2','diesel4','batt'],site:['town','edge','far'],siteFt:SITE,offsite:{solar_far:120,wind:120,geo:60,nuclear:60,smr:60,hydro:60,gas:60},solar:{min:0,max:60,step:2,unit:'MW'},store:[0,4,8,12],hide:['circuit'],lim:{it:[1,5000],solar:[0,100]}},
 block:{label:'A module next to the school',blurb:'One container module, like a 400 kW pool-heating unit',it:{min:50,max:500,step:25,def:150},reject:['dry','adia','river'],reuse:['none','school'],backup:['diesel2','diesel4','batt'],site:['town','edge','far'],siteFt:{town:50,edge:150,far:300},offsite:{solar_far:2,wind:2,geo:2,nuclear:2,smr:2,hydro:2,gas:2},solar:{min:0,max:2,step:.1,unit:'MW'},store:[0,4,8,12],hide:['n','rain','circuit'],lim:{it:[50,500],solar:[0,2]}},
 garage:{label:'A rack in a garage',blurb:'Servers in the house’s garage',it:{min:1,max:10,step:.5,def:3},reject:['split','evap'],reuse:['none','house'],backup:['none','batt'],site:['town'],siteFt:{town:30},solar:{min:0,max:20,step:.5,unit:'kW'},store:[0,4,8,12],hide:['n','supply','liquid','wrap','site','wall','offsite','rise'],lim:{it:[1,10],solar:[0,20]}}};
const CIRCUIT={'120-15':[120,15],'240-20':[240,20],'240-30':[240,30],'240-50':[240,50]};   // volts, breaker amps. Continuous load is 80% of the breaker (NEC 210.20, garage#18-21): 1,440 / 3,840 / 5,760 / 9,600 W
const circuitW=c=>.8*CIRCUIT[c][0]*CIRCUIT[c][1];
const SPLIT={dba3:[47,41],cop:[3.5,6]};          // mini-split outdoor unit, dBA at 3 ft full load and quiet mode (garage#22); COP 3.5 at 95°F rising to 6 at 60°F and below
const EVAPDBA=50;                                // dBA at 3 ft for a small evaporative cooler. ASSUMPTION: no source found
const SRVDBA=[35,72],WALLDB=20;                  // rack server idle and full load (garage#12-13); closed garage wall, low end (noise#26)
const ROOF=900,PVFT2=6.25*10.764,RAINGAR=2000*37.86*.623*.9;   // ft2 of sunny roof on the house (ASSUMPTION: half of 2,000 ft2, less setbacks); ft2 of roof per kW of panels (garage#28); gal a year off a 2,000 ft2 roof, 37.86 in, 90% caught (water#18-20, garage#25)
const GLIM={circuit:1,sound:45,roof:ROOF,share:.25};
const span=(v,[a,b])=>clamp(+v,a,b),oneOf=(v,l)=>l.includes(v)?v:l[0];
/** Fill in what an old design lacks and pull every value into the scale's range. Safe to call twice. */
function fill(d){
 const s=SCALE[d&&d.scale]?d.scale:'hall',S=SCALE[s],o={...DEF,...d,scale:s};
 o.it=Number.isFinite(+o.it)&&d&&d.it!==undefined?span(o.it,S.lim.it):S.it.def;
 o.solar=Number.isFinite(+o.solar)?span(o.solar,S.lim.solar):0;
 o.reject=oneOf(o.reject,S.reject);o.reuse=oneOf(o.reuse,S.reuse);o.backup=oneOf(o.backup,S.backup);o.site=oneOf(o.site,S.site);o.store=Number.isFinite(+o.store)?clamp(+o.store,0,12):0;
 o.climate=CLIM[d&&d.climate]?d.climate:d&&d.climate!==undefined?DEFAULT_CLIMATE:'chicago';   // no climate key: an old link, so Chicago and its numbers
 if(!(d&&(GRID[d.grid]||d.grid==='local')))o.grid=d&&d.climate!==undefined?'local':'coal';
 o.offsite={};for(const id of OFFSITE){const v=+(d&&d.offsite&&d.offsite[id]),m=(S.offsite||{})[id];if(v>0&&m)o.offsite[id]=Math.min(v,m)}
 o.rise=Number.isFinite(+o.rise)?clamp(+o.rise,2,20):5;
 o.circuit=CIRCUIT[o.circuit]?o.circuit:'120-15';o.houseShell=SHELL[o.houseShell]?o.houseShell:'code';
 if(s==='block')o.n=Math.ceil(o.it/150)+1;      // one dry cooler per 150 kW, and a spare
 return o}
const siteFt=d=>SCALE[d.scale||'hall'].siteFt[d.site];
const dist=(l,ft,ref=32.8)=>l-20*Math.log10(ft/ref);   // 6 dB less for each doubling of distance
const addDb=(a,b)=>10*Math.log10(10**(a/10)+10**(b/10));   // two sounds at once
// The school next door, as the model above has it: 600 students, outdoor air at 10 cfm each.
const NEXT={plant:'water',n:2,size:60,kids:600,oa:10,econ:true,tower:'mid',dt:14};
/** kW of heat the neighbor can take at this outdoor temperature. */
const taker=(k,T,C)=>k==='school'?school(NEXT,T).heat/KW:k==='district'?HOMES*HOMEMWH*1000*Math.max(0,65-T)/C.deg:0;   // C.deg: degree-hours below 65°F in this climate's year, to spread the heating main's yearly load over the weather
function dataRun(d,T,rain){
 const C=climOf(d),rv=d.reject==='river'?C.river(T):null,heat=d.it*1.06,o={T,it:d.it,heat,perRack:d.it/DC.racks},airKw=d.liquid?heat*.3:heat,R=d.reject,air=R==='dry'||R==='adia',gnd=R==='ground';
 o.airRack=o.perRack*(d.liquid?.3:1);o.liqTons=(heat-airKw)*KW/TON;o.tons=airKw*KW/TON;
 o.cfm=airKw*KW/(1.08*20)*(d.wrap?1.1:1.5)/C.dens;o.mix=d.wrap?2:6+Math.min(8,.5*o.airRack);
 const UT=unitT(d);o.need=Math.ceil(o.tons/UT-1e-6);o.cap=d.n*UT*(air?C.derate*hotDerate(R==='adia'&&T>=SPRAYT?T-SPRAYEFF*(T-C.wet(T)):T):1);
 o.offer=d.it*(d.liquid?.7:.3);o.reuse=Math.min(o.offer,taker(d.reuse,T,C));          // heat on offer, and what the neighbor takes (heat-small#8, #15)
 const did=Math.max(0,Math.min(o.tons,o.cap)-o.reuse*KW/TON);o.did=did;            // reused heat never reaches the cooling plant
 const chw=d.supply-14,tower=gnd?60:C.wet(T)+7,sink=rv===null?tower:rv;o.chw=chw;o.tower=air||gnd||rv!==null?null:Math.max(45,tower);
 const cold=air?T+(R==='adia'?8:10):sink+3,ret=chw+14;   // river water does the job like a tower's, with a 3°F heat exchanger approach
                     // Outdoor water colder than the return can do part of the job.
 o.free=clamp((ret-cold)/(ret-chw),0,1);const mech=did*(1-o.free);
 const base=air?1.18*clamp(1-.011*(HOT-T),.45,1.15)*(R==='adia'?.92:1):.58*(1-.015*(85-Math.max(65,sink)))*(gnd?.85:1);o.kwt=Math.max(.15,base*(1-.018*(chw-44)));
 o.on=mech>1?Math.min(d.n,Math.ceil(did/UT-1e-6)):0;
 o.kwChill=mech*o.kwt;o.gpm=did*24/14;
 // River: it all goes back to the river, so the heat is the load plus the compressors. Flow = Btu/h / (500 x the rise the design allows). Nothing evaporates.
 o.riverGpm=rv===null?0:(did*TON+o.kwChill*KW)/(500*d.rise);o.riverT=rv;o.discharge=rv===null?null:rv+d.rise;
 o.kwPump=pump(o.gpm,70)+(air?0:rv!==null?pump(o.riverGpm,60):pump(did*3,gnd?70:45));o.kwFan=fan(o.cfm,1.6);o.kwOut=did*.05+(d.liquid?o.liqTons*.06:0);
 o.kwLoss=d.it*.06+d.it*.02;o.kwCool=o.kwChill+o.kwPump+o.kwFan+o.kwOut;o.kw=d.it+o.kwCool+o.kwLoss;o.pue=o.kw/d.it;
 // Water follows the heat the plant rejects: the load plus the compressors' heat, less what a neighbor takes. Liquid cooling only skips the compressors on 70% of it; the heat still leaves by the same tower.
 const liqRej=Math.max(0,o.liqTons-Math.max(0,o.reuse*KW/TON-o.tons)),rejBtu=(did+liqRej)*TON+o.kwChill*KW;o.rejBtu=rejBtu;
 // Tower: the share leaving as vapor falls from 100% to LATENT_COLD as the air cools toward freezing (ASSUMPTION), then makeup = evaporation x COC/(COC-1) (water#13, #17). Evaporation is 1,050 Btu a pound (water#15).
 // Spray: it runs only above SPRAYT dry bulb, and it cools the air at the coil by SPRAYEFF of the gap to wet bulb. Air through a dry cooler warms about AIRRISE°F, so heat evaporated / heat rejected = that cooling / AIRRISE (ASSUMPTION: effectiveness .8, 20°F air rise).
 const evapGph=b=>b/1050/8.33,lat=clamp(LATENT_COLD+(1-LATENT_COLD)*(T-30)/40,LATENT_COLD,1),spray=T>=SPRAYT?clamp(SPRAYEFF*(T-C.wet(T))/AIRRISE,0,1):0;
 o.water=(R==='tower'?evapGph(rejBtu)*lat*COC/(COC-1):R==='adia'?evapGph(rejBtu)*spray:0)*(1-rain);o.short=Math.max(0,o.tons-o.cap);
 o.inlet=d.supply+o.mix+(o.short?clamp(o.short/o.tons*70,4,40):0)+(o.airRack>30?(o.airRack-30)*.6:0);o.hot=o.inlet+(d.wrap?22:16);
 const ft=siteFt(d),lv=(d.scale==='block'&&air?BLOCKSRC:SRC[R])[d.quiet?1:0]+10*Math.log10(d.scale==='block'?Math.ceil(d.it/150):Math.max(1,d.n))-(d.wall?10:0);   // sound: one unit's level, plus 10 log n for n units (standard acoustics), less the wall (noise#26)
 o.dbaHome=dist(lv,ft);o.dbaLot=dist(lv,ft/2);o.hum=(R==='dry'||R==='adia')&&!d.quiet;           // a tone near 63 Hz that dBA discounts by 26 dB (noise#31-32)
 o.mode=o.free>=1?'mild':'cool';o.cost=o.kw*.09;return o
}
const memo=new Map;
/* ---------- a rack in a garage: heat is the rack's power, all of it ---------- */
const garageCop=T=>clamp(SPLIT.cop[0]+(95-T)*(SPLIT.cop[1]-SPLIT.cop[0])/35,SPLIT.cop[0],SPLIT.cop[1]);
/** Sound at the neighbor's window and at the lot line: the outdoor unit plus the servers behind a closed garage wall. */
function garageSound(d){
 const split=d.reject==='split',l3=split?SPLIT.dba3[d.quiet?1:0]:EVAPDBA,frac=clamp((d.it/10-.1)/.9,0,1),srv=SRVDBA[0]+(SRVDBA[1]-SRVDBA[0])*frac-WALLDB;
 return{plant:dist(l3,30,3),servers:srv,home:addDb(dist(l3,30,3),srv),lot:addDb(dist(l3,15,3),srv)}   // 6 dB per doubling, 20 log10(30/3) = 20 dB
}
function garageRun(d,T,rain){
 const split=d.reject==='split',L=houseLoad(d.houseShell,T),reuse=d.reuse==='house'&&L.mode==='heat'?Math.min(d.it,L.total/KW):0;   // the rack's heat goes into the house when the house is heating
 const rej=d.it-reuse,cop=garageCop(T),cool=split?rej/cop:rej*.05,s=garageSound(d);
 const o={T,it:d.it,heat:d.it,perRack:d.it,airRack:d.it,liqTons:0,reuse,offer:d.it,rej,cop,kwCool:cool,kwChill:cool,kwPump:0,kwFan:0,kwOut:0,kwLoss:d.it*.02};
 o.tons=rej*KW/TON;o.cap=Math.max(o.tons,d.it*KW/TON);o.need=1;o.did=o.tons;o.short=0;o.on=cool>0?1:0;o.free=0;o.kwt=o.tons?cool/o.tons:0;o.cfm=d.it*KW/(1.08*20)*1.1;o.mix=2;o.gpm=0;
 o.chw=0;o.tower=null;o.inlet=75;o.hot=91;o.kw=d.it+cool+o.kwLoss;o.pue=o.kw/d.it;
 o.water=(split||T<70?0:rej*1.61/3.785)*(1-rain);o.dbaHome=s.home;o.dbaLot=s.lot;o.neighborDba=s.home;o.hum=false;o.mode=reuse>0?'heat':T<60?'mild':'cool';o.cost=o.kw*PRICE.kwh;return o}
function garageYearly(d){
 const key=JSON.stringify(d);let e=memo.get(key);if(e)return e;
 const C=climOf(d);let kwh=0,gal=0,re=0,need=0;for(const [t,h] of C.YEAR){const o=garageRun(d,t,0),L=houseLoad(d.houseShell,t);kwh+=o.kw*h;gal+=o.water*h;re+=o.reuse*h;if(L.mode==='heat')need+=L.total/KW*h}
 const hot=garageRun(d,C.hot,0),it=d.it*8760,split=d.reject==='split',cold=Math.max(0,houseLoad(d.houseShell,C.cold).total/KW);
 const rainGal=!split&&d.rain?Math.min(C.rainGar,gal):0,liters=(gal-rainGal)*3.785,pue=kwh/it,rainShare=!split&&d.rain&&gal?Math.min(1,C.rainGar/gal):0;
 const sunKwh=d.solar*C.pv,M=mix(d,C,kwh,sunKwh),hourly=M.hourlyMatch,avg=kwh/8760,erf=re/kwh,s=garageSound(d);
 e={shortHot:false,kwhYear:kwh,pueYear:pue,rainGal,rainShare,galYear:gal-rainGal,households:(gal-rainGal)/365/300,wue:liters/it,waterSource:liters/it+pue*4.52*M.gridShare,
  ...M,solarKwh:sunKwh,acres:0,battCost:avg*d.store*BATT,backupCost:d.backup==='batt'?avg*4*BATT:0,
  boreFt:0,reuseKwh:re,erf,ere:(1-erf)*pue,cop:1,hpKwh:0,genSets:0,genDba:0,noxKg:0,pmKg:0,
  circuitW:circuitW(d.circuit),loadW:hot.kw*1000,roofFt2:d.solar*PVFT2,roofFits:d.solar*PVFT2<=ROOF,roofMax:ROOF,rainShare,
  houseShare:d.reuse==='house'&&need?re/need:0,houseShareCold:d.reuse==='house'&&cold?Math.min(d.it,cold)/cold:0,neighborDba:s.home,coldF:C.cold};
 if(memo.size>400)memo.clear();memo.set(key,e);return e}
/** Yearly totals for one design. Run once and kept, because every hour of the year runs the plant. */
function yearly(d){
 if(d.scale==='garage')return garageYearly(d);
 const key=JSON.stringify(d);let e=memo.get(key);if(e)return e;
 const C=climOf(d);let kwh=0,gal=0,re=0;for(const [t,h] of C.YEAR){const o=dataRun(d,t,0);kwh+=o.kw*h;gal+=o.water*h;re+=o.reuse*h}
 const hot=dataRun(d,C.hot,0),it=d.it*8760,R=d.reject,e0={};
 const rainGal=R==='tower'&&d.rain?Math.min(C.rainGal,gal):0,liters=(gal-rainGal)*3.785,pue=kwh/it;
 const sunKwh=d.solar*1000*C.pv,M=mix(d,C,kwh,sunKwh),avg=kwh/8760,wue=liters/it;   // mix(): a big field covers every daylight hour, a small one part of them; .85 battery round trip (power#12)
 const sets=Math.ceil(hot.kw/GEN.kw),batt=d.backup==='batt',ng=NOX[d.backup]||[0,0];
 const erf=re/kwh,Th=(150-32)*5/9+273.15,Tc=((d.liquid?113:90)-32)*5/9+273.15;
 Object.assign(e0,{shortHot:hot.short>0,kwhYear:kwh,pueYear:pue,rainGal,rainShare:gal?rainGal/gal:0,galYear:gal-rainGal,households:(gal-rainGal)/365/300,wue,waterSource:wue+pue*4.52*M.gridShare+M.offsiteWaterGal*3.785/it,
  ...M,solarKwh:sunKwh,acres:d.solar*ACRE,battCost:avg*d.store*BATT,backupCost:batt?avg*4*BATT:0,
  boreFt:R==='ground'?BORE*hot.did:0,reuseKwh:re,erf,ere:(1-erf)*pue,cop:Math.min(6,.45*Th/(Th-Tc)),hpKwh:re/Math.min(6,.45*Th/(Th-Tc)),   // The heat pump's electricity belongs to whoever buys the heat, so it stays out of PUE but is shown.
 
  genSets:batt?0:sets,genDba:batt?0:dist(GEN.dba+10*Math.log10(sets)-(d.wall?10:0),siteFt(d),GEN.m*3.281),noxKg:hot.kw*GEN.hours*ng[0]/1000,pmKg:hot.kw*GEN.hours*ng[1]/1000});
 if(memo.size>400)memo.clear();memo.set(key,e0);return e0
}
function data(d,T){d=fill(d);const e=yearly(d),o=Object.assign(d.scale==='garage'?garageRun(d,T,e.rainShare):dataRun(d,T,e.rainShare),e);o.dbaAll=o.genSets?addDb(o.dbaHome,o.genDba):o.dbaHome;return o}   // dbaAll: the cooling and every generator together, at the home
function dataTest(d){
 const h=data(d,climOf(d).hot),m=data(d,55),ok=h.cap>=h.tons,spare=d.n-h.need,o=[];
 o.push({id:'cap',ok,name:'Cooling capacity',say:`The servers and losses make ${n0(h.heat)} kW of heat. The part that needs chillers is ${n0(h.tons)} tons, and you have ${n0(h.cap)}. ${ok?'':'The hall heats up until servers shut down.'}`.trim(),part:'chiller'});
 o.push({id:'spare',ok:spare>=1,name:'A chiller fails at 2 a.m.',say:spare>=1?`You need ${h.need} and have ${d.n}. The spare picks up the load. Operators call this N+${spare}.`:ok?`You need all ${h.need}. Lose one and the hall overheats. Operators call this N, with nothing to spare.`:'There is already too little cooling with everything running.',part:'chiller'});
 const inn=h.inlet;
 o.push({id:'inlet',ok:inn>=64.4&&inn<=80.6,name:'Air at the server inlet',say:`${n0(inn)}°F. ASHRAE recommends 64.4 to 80.6°F. ${inn>80.6?'These servers are breathing warm air.':inn<64.4?'This is colder than it needs to be, and you are paying for it.':''}`.trim(),part:'racks'});
 o.push({id:'rack',ok:h.airRack<=30,name:'Heat in each rack',say:h.airRack<=30?`Air carries ${n0(h.airRack)} kW from each rack${d.liquid?', and liquid takes the rest':''}. Air can handle that.`:`Air would have to carry ${n0(h.airRack)} kW from each rack. Published limits start around 30. Bring liquid to the chips.`,part:'racks'});
 o.push({id:'wrap',ok:d.wrap,name:'Hot air and cold air',say:d.wrap?`Doors and panels keep them apart, so fans move ${n0(h.cfm)} cfm.`:`Hot exhaust loops back to the server inlets. Fans move ${n0(h.cfm)} cfm to make up for it.`,part:'aisle'});
 // Too little cooling makes the plant look efficient: it leaves heat in the hall instead of paying to move it. Then the ratio means nothing.
 o.push({id:'pue',ok:ok&&m.pue<=1.25,name:'Power beyond the servers, on a 55°F day',say:ok?`Each 1.00 kW of computing takes ${n2(m.pue)} kW from the grid. That ratio is called PUE. ${m.pue<=1.25?'':m.free<.5?'Warmer supply air would let the outdoors do more of the cooling.':'Look at the fans and the mixing.'}`.trim():`Cooling capacity is short, so this number is not meaningful. The plant shows ${n2(m.pue)} only because it leaves heat in the hall instead of moving it. Add cooling first.`,part:ok?'ups':'chiller'});
 return o
}
/** "Would you live next to it?" Thresholds and sources are in LIMIT above. */
function dataNeighbor(d){
 d=fill(d);const C=climOf(d),h=data(d,C.hot),o=[],ft=siteFt(d),R=d.reject,pc=v=>n0(v*100);
 const add=(id,ok,name,say,part)=>o.push({id,ok,name,say:say.trim(),part});
 const SHORT='Cooling capacity is short on the hottest day, so this number is not meaningful: heat the plant cannot move stays in the hall and costs no power or water here. Fix the capacity first. ';
 add('sound',h.dbaLot<=LIMIT.dbaLot,'Sound at the lot line',`${n0(h.dbaLot)} dBA at the fence. Loudoun County, Virginia allows ${LIMIT.dbaLot} next to homes, day and night. ${TOWN[C.id]?TOWN[C.id]+' ':''}${h.dbaLot<=LIMIT.dbaLot?'':'Add quiet fans, build a wall, or move the site back.'}`,'chiller');
 // Eden's rule counts every generator at full load, at all times, so the generators can fail this check on their own.
 const over=v=>v>LIMIT.dbaHome,db=v=>over(v)&&v<LIMIT.dbaHome+.5?n1(v):n0(v);   // 45.3 must not read as a passing 45
 add('night',!over(h.dbaAll),'Sound at the nearest home',`The cooling makes ${db(h.dbaHome)} dBA at a home ${n0(ft)} ft away${d.quiet?'':', all night'}. ${h.genSets?`With the generators running it is ${db(h.dbaAll)}.`:'There are no generators to hear.'} The town of Eden, Wisconsin allows ${LIMIT.dbaHome}, day and night, with every generator at full load. ${!over(h.dbaAll)?'This passes.':over(h.dbaHome)?'This fails, day and night.':'The generators fail it, day and night. Batteries'+(d.wall?'':', a wall')+' or more distance can fix that.'}`,over(h.dbaAll)&&!over(h.dbaHome)?'gen':'chiller');
 add('hum',!h.hum,'Low hum indoors',!h.hum?(R==='dry'||R==='adia'?'Quiet fans keep the low hum down.':'Nothing here hums at low pitch.'):'Air-cooled fans hum near 63 Hz. The dBA scale discounts that pitch by 26 dB, so a site can pass the sound test and still be heard indoors. Eden adds 5 dB to the reading for a clear tone.','chiller');
 add('water',h.wue<=LIMIT.wue&&!h.shortHot,'Water',`${h.shortHot?SHORT:''}${n2(h.wue)} L of water for each kWh of computing, averaged over a year in ${C.name}. ${R==='tower'?'A tower boils water off to carry away the servers’ own heat, so it uses nearly the same in any climate: about 2.1 to 2.4 L/kWh in published simulations. Halls that lean on outdoor air and warmer water use less, about 0.7 to 1.4 in other studies. Liquid cooling skips the compressors’ heat and saves only a few percent, because the heat still leaves through the tower.':R==='adia'?'Spray runs only when the outdoor air is above 75°F, and it works best in dry air, so this number swings with the place: almost nothing in Seattle, much more in Phoenix.':R==='dry'||R==='ground'?'No water evaporates on site.':'Nothing evaporates, but the river carries the heat away.'}${VEGAS(d,C)} The Climate Neutral Data Centre Pact’s base is ${LIMIT.wue} where water is scarce, and this town is treated as scarce.${h.households>=1?` That is the daily use of ${n0(h.households)} households at 300 gal each.`:''}${d.rain&&R==='tower'?` Rain off the roof covers ${pc(h.rainShare)}%. No data center is known to run on harvested rain, so this is arithmetic.`:''} The power plant behind the grid adds ${n2(h.waterSource-h.wue)} L.`,'tower');
 add('pue',h.pueYear<=LIMIT.pue&&!h.shortHot,'Power beyond the servers, averaged over a year',`${h.shortHot?SHORT:''}${n2(h.pueYear)} kW from the grid for each kW of computing, averaged over all 8,760 hours here. The hottest day is worse and a cold day is better. Under the law in force in December 2026, Germany asks ${LIMIT.pue} of sites that open from July 2026. A change its parliament passed that month eases this for sites under 10 MW.`,'ups');
 const green=h.hourlyMatch>=LIMIT.hourly||d.grid==='clean';
 const far=Object.keys(d.offsite).length>0;
 add('clean',green,'Clean power, hour by hour',`${pc(h.hourlyMatch)}% of the hours run on ${far?'clean power you buy, your own solar':'your own solar'} and battery. The yearly total says ${pc(h.annualMatch)}% (the yearly count adds up energy, so it is always the higher one).${(d.offsite||{}).solar_far?` Far-away solar is counted at a ${n0(SRCS.solar_far.cf*100)}% capacity factor, a sunnier site than ${C.name} (${n0(C.pv)} kWh a year from each kW on a fixed roof).`:''} ${h.firmShare>0?`Firm sources (geothermal, nuclear, hydro, gas) run all night: ${pc(h.firmShare)}% of the load. `:''}${h.hourlyMatch>=LIMIT.hourly?'Almost every hour is covered.':d.grid==='clean'?'The rest comes from a clean grid, still '+GRID.clean+' lb of CO2 per MWh.':'The gap is nights and winter, when solar and wind make little. Firm power or bigger batteries close it.'} ${n0(h.tco2)} ${Math.round(h.tco2)===1?"ton":"tons"} of CO2 a year.`,'ups');
 add('heat',h.erf>=LIMIT.erf,'Heat sent to a neighbor',`${pc(h.erf)}% of the energy is reused. Under the law in force in December 2026, Germany asks ${pc(LIMIT.erf)}% of sites that open from July 2026, 15% from July 2027 and 20% from July 2028. ${d.reuse==='none'?'The heat goes up the stack.':`The heat pump lifts it to 150°F at a COP of ${n2(h.cop)}.`}`,d.reuse!=='none'?'heatmain':'chiller');
 add('backup',d.backup!=='diesel2','Backup engines',d.backup==='batt'?`Batteries only. No exhaust, no test noise.`:`${n0(h.noxKg)} kg of NOx and ${n0(h.pmKg)} kg of soot a year from 100 test hours, the usual federal cap. A real outage has no cap and adds more. ${d.backup==='diesel2'?'Tier 2 engines are the dirty kind. Tier 4 cuts NOx by 90%, and Virginia has asked for it, or the equal, at new data centers since July 2026.':'Tier 4 cuts NOx by 90%, and each test day still makes noise.'}`,'ups');
 add('land',true,'Land for solar',`${n0(h.acres)} acres of solar on site. The data center sits on 4.3. ${h.acres>4.3?'The field goes somewhere else.':''}${h.offsiteAcres>0?` The power you buy needs ${n0(h.offsiteAcres)} acres far away.`:''}`,'solar');
 if(R==='ground')add('ground',d.reuse!=='none','Ground loop balance',`${d.reuse!=='none'?'Sending heat away keeps the ground from warming year after year.':'The ground has nowhere to send the heat. It warms every year until the loop stops working.'} Not free: it takes about ${n0(h.boreFt)} ft of drilled hole, ${n0(h.boreFt/400)} holes about 400 ft deep spaced 10 to 20 ft apart, which is a field of roughly ${n1(h.boreFt/400*15*15/43560)} acres. These are closed loops, so nothing is pumped out and no water right is needed. A real design pumping aquifer water instead would need a state water right and would have to keep the warm and cool wells from short-circuiting.`,'wells');
 if(R==='river'){const lim=Math.min(h.riverT+5,90);add('river',h.discharge<=lim+1e-9,'Warm water back to the river',`The river runs ${n0(h.riverT)}°F on the hottest day and goes back ${n0(h.discharge)}°F, ${n0(d.rise)}°F warmer. States cap the warming at about 5°F, and 90°F at most, because warm water harms fish (Clean Water Act 316(a)). The limit here is ${n0(lim)}°F. It takes ${n0(h.riverGpm)} gpm and uses almost none. Not free: you need a discharge permit, an intake screen to keep fish out (Clean Water Act 316(b)), and a plan for droughts, when low flow and warm water can force the plant to cut back.`,'river')}
 return o
}
const n0=v=>Math.round(v).toLocaleString('en-US'),n1=v=>v.toFixed(1),n2=v=>v.toFixed(2);

const START={
 house:{shell:'code',sys:'furnace',tons:5,fire:100,duct:'small'},
 school:{plant:'water',n:1,size:180,kids:600,oa:5,econ:false,tower:'small',dt:10},
 data:{it:1000,liquid:false,wrap:false,supply:58,n:3,reject:'tower',...DEF,climate:'reno'}};
/** "Would your neighbor notice?" for a rack in a garage. Limits are in GLIM. */
function garageNeighbor(d){
 d=fill(d);const C=climOf(d),h=data(d,C.hot),o=[],pc=v=>n0(v*100),W=n0(h.circuitW),evap=d.reject==='evap',add=(id,ok,name,say,part)=>o.push({id,ok,name,say:say.trim(),part});
 add('circuit',h.loadW<=h.circuitW,'The electric circuit',`The rack and its cooling draw ${n0(h.loadW)} W on a hot day. This circuit carries ${W} W for hours at a time, which is 80% of its breaker. ${h.loadW<=h.circuitW?'':d.circuit==='120-15'?'An electrician runs a dedicated circuit; above 1,440 W a normal outlet trips.':'Pick a bigger circuit or a smaller rack.'}`,'power');
 add('sound',h.neighborDba<=GLIM.sound,'Sound at the neighbor’s window',`${n0(h.neighborDba)} dBA at a window 30 ft away at night. Eden, Wisconsin allows ${GLIM.sound} from a full data center. We use the same number here. ${evap?'The cooler’s level is our assumption.':d.quiet?'Quiet mode slows the outdoor unit.':'The outdoor unit runs at full speed.'}`,'outdoor');
 add('roof',h.roofFits,'Solar on your own roof',`${n0(h.roofFt2)} ft2 of panels for ${d.solar} kW. The sunny side of the roof has ${ROOF} ft2 (our assumption). ${h.roofFits?'It fits.':'It does not fit.'}`,'solar');
 const green=h.hourlyMatch>=LIMIT.hourly||d.grid==='clean';
 add('clean',green,'Clean power, hour by hour',`${pc(h.hourlyMatch)}% of the hours run on your own roof and battery. The goal is ${pc(LIMIT.hourly)}%. ${d.grid==='clean'?'The rest comes from a clean grid.':h.hourlyMatch>=LIMIT.hourly?'Almost every hour is covered.':'Nights and winter are the gap.'} ${n0(h.tco2)} ${Math.round(h.tco2)===1?"ton":"tons"} of CO2 a year.`,'solar');
 add('water',!evap||h.rainShare>=1,'Water',evap?`The cooler uses ${n0(h.galYear+h.rainGal)} gal a year. The roof drains ${n0(C.rainGar)} gal and the barrel covers ${pc(h.rainShare)}% of it. ${h.rainShare>=1?'The cooler needs no tap water.':d.rain?'Some comes from the tap.':'Turn on rain catching to cover it.'} The goal is 100%.`:'The mini-split uses no water. It moves heat with refrigerant, so the limit of 100% rain cover does not apply.','outdoor');
 add('heat',d.reuse==='house'&&h.houseShare>=GLIM.share,'Heat for the house',d.reuse==='house'?`The rack covers ${pc(h.houseShare)}% of the house’s heating over a year, and ${pc(h.houseShareCold)}% on a ${n0(C.cold)}°F night. The goal is ${pc(GLIM.share)}% a year.`:`The heat goes outside. The goal is ${pc(GLIM.share)}% of the house’s heating over a year.`,'pipe');
 return o}
const KEYS=['house','school','data'],GROUP={house:'main',school:'main',data:'main'},ON={school:.3},CURVE={},RANGES={};   // RANGES[k]: {control id:[values to sweep]}, used by tests/system_park.js
const RUN={house,school,data},TEST={house:houseTest,school:schoolTest,data:dataTest},TEST2={data:d=>fill(d).scale==='garage'?garageNeighbor(d):dataNeighbor(d)};
/** A building file in system/park/ plugs in here. group: 'park' unless told otherwise. */
function register(k,{start,run,test,test2,on,curve,group='park',ranges}){
 if(!KEYS.includes(k))KEYS.push(k);
 START[k]=start;RUN[k]=run;TEST[k]=test;
 if(test2)TEST2[k]=test2;if(on!==undefined)ON[k]=on;if(curve)CURVE[k]=curve;if(ranges)RANGES[k]=ranges;GROUP[k]=group
}
/** A whole year: energy, fuel, water and money. School plants run about 50 hours a week. */
function annual(k,d){
 const on=ON[k]??1,f=RUN[k],Y=k==='data'?climOf(fill(d)).YEAR:d&&d.climate?climate(d.climate).YEAR:YEAR,g=x=>sum(Y.map(([t,h])=>(f(d,t)[x]||0)*h))*on;
 const r={kwh:g('kw'),therm:g('therm'),water:g('water'),cost:g('cost')};
 if(k==='data'){const e=yearly(fill(d));r.tco2=e.tco2;r.reusedMwh=e.reuseKwh/1000}   // tons of CO2 and MWh of heat sent away, a year
 return r
}
/** Lines for the chart: what the building needs, and what the equipment can do. */
function curve(k,d){
 if(CURVE[k])return CURVE[k](d);
 const T=[];for(let t=0;t<=105;t+=2.5)T.push(t);
 if(k==='house')return{unit:'Thousand Btu/h',need:T.map(t=>[t,houseLoad(d.shell,t).mode==='mild'?null:houseLoad(d.shell,t).total]),give:T.map(t=>{const m=houseLoad(d.shell,t).mode;if(m==='mild')return[t,null];return[t,m==='heat'&&pumps(d)?houseHeat(d,t,clamp(.6+.4*airflow(d.tons,d.duct).perTon/400,.6,1.03)).hp:house(d,t).cap]})};
 if(k==='school')return{unit:'tons',need:T.map(t=>[t,school(d,t).tons]),steps:Array.from({length:d.n},(_,i)=>(i+1)*d.size)};
 if(fill(d).scale==='garage'){   // rack scale: kW of heat to move, against one heat pump sized with a quarter to spare
  const f=fill(d),cap=Math.ceil(f.it*1.25*2)/2;return{unit:'kW',need:T.map(t=>[t,data(f,t).rej]),steps:[cap],stepName:'mini-split (sized with a quarter to spare)'}}
 const x=data(d,climOf(fill(d)).hot);return{unit:'tons',need:T.map(t=>[t,x.tons*(1-data(d,t).free)]),steps:Array.from({length:fill(d).n},(_,i)=>(i+1)*unitT(fill(d))),flat:x.tons}
}
const api={register,KEYS,GROUP,ON,CURVE,RANGES,sum,line,fan,pump,PRICE,YEAR,year,n0,n2,PLACES:PL.PLACES,SOURCES:PL.SOURCES,CLIM,CLIMATES,climate,climOf,gridLb,mix,OFFSITE,CLEANFIRM,yearFor,DEFAULT_CLIMATE,SCALE,CIRCUIT,GLIM,ROOF,RAINGAR,PVFT2,circuitW,garageCop,siteFt,fill,TON,KW,HOT,COLD,SHELL,TRUNK,TOWER,DC,SCH,START,RUN,TEST,TEST2,DEF,SITE,GRID,SRC,GEN,COC,SUN,ACRE,BATT,BORE,RAINGAL,NOX,HOMES,HOMEMWH,LIMIT,wet,hum,enth,airflow,houseLoad,houseHeat,houseBalance,schoolLoad,oaMin,annual,curve,gas,pumps,EVAP,clamp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SystemModel=api;
})(typeof window!=='undefined'?window:globalThis);
