/* Frostline lessons: calculators and questions. No network, no account. progress.js, loaded first, keeps the score. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const f=(n,d=0)=>{const s=Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});return(n<0&&/[1-9]/.test(s)?'−':'')+s};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const C={hot:'#ff8f78',warm:'#ffc759',feed:'#cdeefa',cool:'#55eafa',good:'#68edb0',line:'#35556a',dim:'#b9cedb'};

/* ---------- the math, kept apart from the page so tests can call it ---------- */
const M={
 // 1 lb of water at sea level, starting as 0°F ice
 water(q){const s=[[16,0,32,'Ice','sensible'],[144,32,32,'Ice and water','latent'],[180,32,212,'Water','sensible'],[970,212,212,'Water and steam','latent'],[1e9,212,0,'Steam','sensible']];let a=0;
  for(const [w,t0,t1,state,kind] of s){if(q<=a+w||w>1e8)return{t:w>1e8?212+(q-a)/.45:t0+(t1-t0)*(q-a)/w,state,kind,part:(q-a)/w};a+=w}},
 cfm:(btu,dt)=>btu/(1.08*dt),
 velocity:(cfm,w,h)=>cfm/(w*h/144),
 stop:(wc,sg,tare)=>.8*wc*sg+tare,
 // ASHRAE saturation pressure over ice or liquid water, psia
 pws(t){const T=t+459.67;return Math.exp(t<32?-1.0214165e4/T-4.8932428-5.3765794e-3*T+1.9202377e-7*T*T+3.5575832e-10*T**3-9.0344688e-14*T**4+4.1635019*Math.log(T):-1.0440397e4/T-1.1294650e1-2.7022355e-2*T+1.2890360e-5*T*T-2.4780681e-9*T**3+6.5459673*Math.log(T))},
 w(pw){return .621945*pw/(14.696-pw)},
 solve(g,lo,hi){for(let i=0;i<50;i++){const m=(lo+hi)/2;if(g(m)>0)hi=m;else lo=m}return(lo+hi)/2},
 air(db,rh){const pw=rh/100*M.pws(db),w=M.w(pw),dew=M.solve(t=>M.pws(t)-pw,-60,db+.01);
  const wb=M.solve(t=>((1093-.556*t)*M.w(M.pws(t))-.24*(db-t))/(1093+.444*db-t)-w,-40,db+.01);return{w,gr:w*7000,dew,wb,h:.24*db+w*(1061+.444*db)}},
 gas:(therm,afue)=>therm*10/(afue/100),
 electric:(kwh,cop)=>kwh*293/cop,
 tons:(gpm,a,b)=>gpm*(a-b)/24,
 ratio:(suction,head)=>(head+14.7)/(suction+14.7),
 // Field estimate for a fixed metering device: return wet bulb, outdoor dry bulb
 target:(wb,db)=>(3*wb-80-db)/2,
 farads:(amps,volts)=>amps*1e6/(2*Math.PI*60*volts),
 // Air through a wet pad follows its wet bulb line
 pad(db,rh,eff){const a=M.air(db,rh),t=db-eff/100*(db-a.wb),w=((1093-.556*a.wb)*M.w(M.pws(a.wb))-.24*(t-a.wb))/(1093+.444*t-a.wb),pw=14.696*w/(.621945+w);return{wb:a.wb,t,rh:Math.min(100,pw/M.pws(t)*100)}},
 gpm:(btu,dt)=>btu/(500*dt),
 // Gallons an hour a heater can warm. A gallon of water weighs 8.33 lb.
 recover:(btu,rise)=>btu/(8.33*rise),
 defrost:(box,coil)=>coil>=32?['Not needed',20,22]:box>=35?['Off-cycle, fans on',16,16]:['Hot gas or electric',18,22],
 // Boiling point from a suction gauge: straight lines between the chart's 2°F steps
 boil(r,p){const a=VAPOR[r],k=a.findIndex(x=>x>=p),i=clamp(k<0?a.length-1:k,1,a.length-1);return 32+2*(i-1+(p-a[i-1])/(a[i]-a[i-1]))},
 // UL 60335-2-40 Annex GG, a ducted system with a leak sensor and blower. share is the part of the burning limit the manual allows, thin is its altitude factor.
 // The air counts up to 2.2 m (7.2 ft). part: how close a full leak, mixed in, comes to the burning limit.
 room(r,lb,sqft,share=.5,thin=1){const burn=BURN[r]*.062428,high=2.2*3.28084;
  return{part:lb*thin/(burn*sqft*high),most:share*burn*sqft*high/thin,least:lb*thin/(share*burn*high),mix:30*lb*.453592/BURN[r]*.588578*thin,free:6*BURN[r]*2.20462}},
 // 29 CFR 1910.252(c)(2): mechanical ventilation if any one of these is true
 vent(L,W,H,n,blocked){const each=L*W*H/n,why=[];if(each<10000)why.push('there is less than 10,000 cubic feet for each person');if(H<16)why.push('the ceiling is under 16 ft');if(blocked)why.push('partitions block cross ventilation');return{each,why,cfm:why.length?2000*n:0}}
};

/* ---------- form builder ---------- */
let uid=0;
function field(x,v,change){
 const d=document.createElement('div'),id='f'+(++uid);d.className='field';
 if(x.check){d.innerHTML=`<label class="tick" for="${id}"><input type="checkbox" id="${id}"${v[x.k]?' checked':''}>${x.label}${x.note?`<i>${x.note}</i>`:''}</label>`;$('input',d).onchange=e=>{v[x.k]=e.target.checked;change()};return d}
 if(x.options){d.innerHTML=`<label for="${id}">${x.label}</label><select id="${id}">${x.options.map(([a,b])=>`<option value="${a}"${String(a)===String(v[x.k])?' selected':''}>${b}</option>`).join('')}</select>`;$('select',d).onchange=e=>{v[x.k]=e.target.value;change()};return d}
 const show=()=>(x.pre||'')+f(v[x.k],x.dp||0)+(x.unit||'');
 d.innerHTML=`<label for="${id}">${x.label}<output>${show()}</output></label><input type="range" id="${id}" min="${x.min}" max="${x.max}" step="${x.step||1}" value="${v[x.k]}" aria-valuetext="${show()}">`;
 const r=$('input',d);r.oninput=()=>{v[x.k]=+r.value;$('output',d).textContent=show();r.setAttribute('aria-valuetext',show());change()};return d}
const read=a=>a.map(([k,n,u,c])=>`<div><dt>${k}</dt><dd class="${c||''}">${n}${u?`<small>${u}</small>`:''}</dd></div>`).join('');
function build(el,t){
 const v=Object.fromEntries(t.fields.map(x=>[x.k,x.val]));
 el.innerHTML=`<h3>${t.title}</h3><p class="hint">${t.hint}</p><div class="work${t.stack?' stack':''}"><div class="fields${t.stack?' across':''}"></div><div class="view"></div></div><dl></dl><p class="tell" aria-live="polite"></p>`;
 const draw=()=>{const r=t.run(v);$('.view',el).innerHTML=r.view||'';$('dl',el).innerHTML=read(r.read);if($('.tell',el).innerHTML!==r.say)$('.tell',el).innerHTML=r.say||''};
 t.fields.forEach(x=>$('.fields',el).append(field(x,v,draw)));draw()}
const svg=(w,h,s,label)=>`<svg viewBox="0 0 ${w} ${h}" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${s}</svg>`;
const txt=(x,y,s,o='')=>`<text x="${x}" y="${y}" ${o}>${s}</text>`;
const bar=(x,y,w,h,c,o='')=>`<rect x="${x}" y="${y}" width="${Math.max(0,w).toFixed(1)}" height="${h}" rx="3" fill="${c}" ${o}/>`;
const bars=(rows,max,u,dp=0,w=480)=>{const H=38,L=128,R=86;return svg(w,rows.length*H,rows.map(([n,v,c],i)=>txt(0,i*H+21,n)+bar(L,i*H+6,w-L-R,22,'#122c3e')+bar(L,i*H+6,Math.max(2,(w-L-R)*clamp(v/max,0,1)),22,c)+txt(w-R+9,i*H+22,u(v,dp),'class="n"')).join(''))};

// A ruler from lo to hi. spans: [from,to,color]. marks: [value,label,color,label height]
const ruler=(lo,hi,spans,marks,h=116)=>{const X=n=>20+(clamp(n,lo,hi)-lo)/(hi-lo)*420,Y=52;return svg(460,h,bar(20,Y,420,10,'#1d3a4d')+spans.map(([a,b,c])=>bar(Math.min(X(a),X(b)),Y,Math.abs(X(b)-X(a)),10,c)).join('')+marks.map(([n,s,c,y])=>`<path d="M${X(n)} ${y<Y?y+6:Y+10}V${y<Y?Y:y-15}" stroke="${c}" stroke-width="2"/><circle cx="${X(n)}" cy="${Y+5}" r="8" fill="${c}"/>`+txt(clamp(X(n),s.length*4.1,460-s.length*4.1),y,s,'text-anchor="middle"')).join(''))};
const inch=n=>{const w=Math.floor(n),e=Math.round((n-w)*8);return(e===8?w+1:w||(e?'':0))+(e%8?['','⅛','¼','⅜','½','⅝','¾','⅞'][e]:'')};

/* ---------- reference values ---------- */
const PT=[[107,35],[118,40],[130,45],[143,50],[296,95],[318,100],[341,105],[365,110],[391,115],[418,120]];
const low=PT.slice(0,4),high=PT.slice(4),sat=Object.fromEntries(PT);
const GAS=[['R-404A',3922,'A1','A blend used in grocery and walk-in refrigeration.'],['R-410A',2088,'A1','The standard home air conditioning refrigerant for about twenty years.'],['R-22',1810,'A1','An ozone-depleting HCFC. The U.S. ended new production and import in 2020.'],['R-134a',1430,'A1','Older car air conditioning and many chillers.'],['R-32',675,'A2L','Used alone, and as part of other blends.'],['R-454B',465,'A2L','One of the main replacements for R-410A in new equipment.'],['R-290',3.3,'A3','Propane. Used in small sealed equipment with strict charge limits.'],['R-1234yf',1,'A2L','Newer car air conditioning.'],['R-744',1,'A1','Carbon dioxide. Low warming, very high pressure.']];
const SG={'R-410A':1.06,'R-22':1.19,'R-134a':1.21,'R-404A':1.05,'R-32':.96};
// Vapor column, psig every 2°F from 32 to 60°F (Daikin and Goodman chart, April 2024)
const VAPOR={'R-410A':[101.1,105.2,109.5,113.9,118.4,123,127.7,132.6,137.5,142.6,147.9,153.2,158.7,164.4,170.1],'R-32':[103.2,107.5,111.8,116.3,121,125.7,130.5,135.5,140.6,145.8,151.2,156.7,162.4,168.1,174],'R-454B':[91.8,95.6,99.5,103.6,107.7,112,116.3,120.8,125.4,130.1,134.9,139.8,144.9,150.1,155.4]};
// Least that can burn when mixed with air, kg per cubic meter (ASHRAE 34)
const BURN={'R-454B':.296,'R-32':.306};

const TOOLS={
heat:{title:'Heat one pound of ice until it is steam',hint:'It starts at 0°F. Add heat and watch when the thermometer stops moving.',stack:true,
 fields:[{k:'q',label:'Heat added',min:0,max:1350,step:2,val:90,unit:' Btu'}],
 run({q}){const r=M.water(q),X=x=>52+x*.38,Y=t=>214-t*.6,P=[[0,0],[16,32],[160,32],[340,212],[1310,212],[1350,300.9]];
  const seg=(a,b,c)=>`<path d="M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
  return{view:svg(580,252,`${[32,212].map(t=>`<path d="M52 ${Y(t)}H565" stroke="${C.line}" stroke-dasharray="3 5"/>`+txt(44,Y(t)+4,t+'°F','text-anchor="end"')).join('')}${seg(P[0],P[1],C.hot)}${seg(P[1],P[2],C.cool)}${seg(P[2],P[3],C.hot)}${seg(P[3],P[4],C.cool)}${seg(P[4],P[5],C.hot)}
   ${txt(X(88),Y(32)+22,'melting','text-anchor="middle"')}${txt(X(262),Y(122)+20,'warming')}${txt(X(825),Y(212)-12,'boiling takes 970 Btu','text-anchor="middle"')}<circle cx="${X(q)}" cy="${Y(r.t)}" r="8" fill="#fff" stroke="${C.warm}" stroke-width="4"/>${txt(52,246,'Btu added')}`),
   read:[['Temperature',f(r.t)+'°F'],['What you have',r.state,'','text'],['This heat is',r.kind==='latent'?'Latent, it changes the state':'Sensible, it changes the temperature','','text']],
   say:r.kind==='latent'?`The thermometer is stuck at ${f(r.t)}°F. All of the heat is going into ${r.t<100?'melting':'boiling'}, and that step is ${Math.round(r.part*100)}% done.`:`Each Btu you add now shows up on the thermometer.`}}},

superheat:{title:'Superheat and subcooling, R-410A',hint:'Pick a pressure from the chart. Then set the temperature your clamp reads on the pipe.',
 fields:[{k:'ps',label:'Suction pressure',options:low.map(([p,t])=>[p,`${p} psig, saturated at ${t}°F`]),val:118},{k:'ts',label:'Suction line',min:30,max:80,val:52,unit:'°F'},{k:'pl',label:'Liquid pressure',options:high.map(([p,t])=>[p,`${p} psig, saturated at ${t}°F`]),val:318},{k:'tl',label:'Liquid line',min:75,max:125,val:92,unit:'°F'}],
 run(v){const a=sat[v.ps],b=sat[v.pl],sh=v.ts-a,sc=b-v.tl;
  const rule=(y,lo,hi,s,l,c,name)=>{const X=t=>14+(t-lo)/(hi-lo)*432,x1=X(Math.min(s,l)),x2=X(Math.max(s,l)),ok=c===C.cool?l>=s:s>=l;return txt(14,y-34,name,'style="fill:#fff;font-weight:600"')+bar(14,y,432,8,'#1d3a4d')+bar(x1,y,x2-x1,8,ok?c:C.hot)+`<path d="M${X(s)} ${y-10}v28" stroke="#fff" stroke-width="3"/><circle cx="${X(l)}" cy="${y+4}" r="8" fill="${ok?c:C.hot}"/>`+txt(clamp(X(s),50,400),y-15,'saturation '+s+'°','text-anchor="middle"')+txt(clamp(X(l),30,425),y+34,'pipe '+l+'°','text-anchor="middle"')};
  const say=sh<0?'The suction line cannot be colder than saturation at the same spot. Check the clamp, the pressure port and the chart before anything else.':sc<0?'A liquid line warmer than saturation would be flashing to vapor. Check the clamp and the pressure, then look for a problem.':sh===0?'No superheat means liquid may still be in the suction line. That can damage the compressor.':`The vapor is ${sh}°F warmer than its boiling point, and the liquid is ${sc}°F cooler than its condensing point. Now look up the target for this unit and today’s conditions.`;
  return{view:svg(460,212,rule(58,30,80,a,v.ts,C.cool,'Low side')+rule(164,75,125,b,v.tl,C.warm,'High side')),read:[['Superheat',`${v.ts} − ${a} = ${f(sh)}`,'°F',sh<0?'bad':''],['Subcooling',`${b} − ${v.tl} = ${f(sc)}`,'°F',sc<0?'bad':'']],say}}},

gwp:{title:'How big is one leak?',hint:'New home and light commercial air conditioners and heat pumps have to stay under the dashed line, 700.',
 fields:[{k:'r',label:'Refrigerant',options:GAS.map(g=>[g[0],`${g[0]}, warming number ${f(g[1],g[1]%1?1:0)}`]),val:'R-410A'},{k:'lb',label:'Refrigerant that gets out',min:.5,max:60,step:.5,val:8,dp:1,unit:' lb'}],
 run({r,lb}){const g=GAS.find(x=>x[0]===r),eq=lb*g[1],X=n=>84+n/4000*300;
  return{view:svg(460,GAS.length*25+26,GAS.map((x,i)=>txt(0,i*25+31,x[0],x===g?'style="fill:#fff;font-weight:700"':'')+bar(84,i*25+18,Math.max(2,X(x[1])-84),16,x===g?C.warm:'#2f5166')+txt(X(x[1])+9,i*25+31,f(x[1],x[1]%1?1:0),'class="n"'+(x===g?'':' style="fill:#b9cedb"'))).join('')+`<path d="M${X(700)} 14V${GAS.length*25+16}" stroke="${C.cool}" stroke-width="2" stroke-dasharray="4 4"/>`+txt(X(700),9,'700','text-anchor="middle" class="n" style="fill:#55eafa"')),
   read:[['Same warming as',f(eq),'lb of carbon dioxide'],['In metric tons',f(eq/2204.62,eq<220?2:1)],['Safety class',g[2]]],
   say:`${g[3]} ${g[1]>=700?'Its warming number is 700 or more, too high for new home and light commercial cooling.':'Its warming number is under 700.'} ${{A1:'Class A1: lower toxicity, no flame spread.',A2L:'Class A2L: lower toxicity, burns slowly. Use rated tools and ventilate.',A3:'Class A3: lower toxicity, burns easily.'}[g[2]]}`}}},

cylinder:{title:'Where do I stop filling?',hint:'WC and TW are stamped on the collar. Set them, then fill the cylinder.',
 fields:[{k:'r',label:'Refrigerant and specific gravity near 77°F',options:Object.entries(SG).map(([k,s])=>[k,`${k}, ${s.toFixed(2)}`]),val:'R-410A'},{k:'wc',label:'Water capacity, WC',min:20,max:125,step:.1,val:47.7,dp:1,unit:' lb'},{k:'tw',label:'Tare weight, TW',min:10,max:60,step:.1,val:27.5,dp:1,unit:' lb'},{k:'s',label:'Scale reads now',min:10,max:170,step:.5,val:50,dp:1,unit:' lb'}],
 run({r,wc,tw,s}){const stop=M.stop(wc,SG[r],tw),net=s-tw,part=net/(wc*SG[r]),left=stop-s,over=left<0,H=150,y=p=>190-H*clamp(p,0,1);
  return{view:svg(300,214,`<defs><clipPath id="cy${uid}"><path d="M86 62Q86 36 112 36H188Q214 36 214 62V172Q214 194 190 194H110Q86 194 86 172Z"/></clipPath></defs><path d="M134 36V16H166V36M122 14H178" stroke="#8ba3b2" stroke-width="7" fill="none" stroke-linecap="round"/><g clip-path="url(#cy${uid})"><path d="M80 30H220V200H80Z" fill="#173246"/><path d="M80 ${y(part)}H220V200H80Z" fill="${over?C.hot:C.cool}" opacity=".85"/></g><path d="M86 62Q86 36 112 36H188Q214 36 214 62V172Q214 194 190 194H110Q86 194 86 172Z" fill="none" stroke="#8ba3b2" stroke-width="4"/><path d="M74 ${y(.8)}H226" stroke="${C.warm}" stroke-width="3" stroke-dasharray="6 5"/>${txt(234,y(.8)+5,'80%','class="n"')}${net>0?txt(150,186,f(clamp(part,0,9)*100)+'%','text-anchor="middle" class="n" style="fill:#04141d;font-size:17px"'):''}`),
   read:[['Stop when the scale reads',f(stop,1),'lb'],['Most refrigerant it can hold',f(stop-tw,1),'lb'],[over?'Over the limit by':'Room left',f(Math.abs(left),1),'lb',over?'bad':'']],
   say:net<0?'The scale reads less than the empty cylinder. Check the tare weight.':over?'Stop. The cylinder is past 80%. If it warms up, the liquid has nowhere to go.':`0.80 × ${f(wc,1)} × ${SG[r].toFixed(2)} + ${f(tw,1)} = ${f(stop,1)} lb on the scale.`}}},

scale:{title:'Same gauge, two scales',hint:'Set what the gauge and the clamp read. See what happens if you use the R-410A scale on an A2L.',
 fields:[{k:'r',label:'Refrigerant in the unit',options:['R-454B','R-32','R-410A'].map(x=>[x,x]),val:'R-454B'},{k:'p',label:'Suction pressure',min:105,max:155,val:118,unit:' psig'},{k:'t',label:'Suction line',min:35,max:80,val:55,unit:'°F'}],
 run({r,p,t}){const s=Math.round(M.boil(r,p)),o=Math.round(M.boil('R-410A',p)),same=r==='R-410A',d=s-o,X=n=>14+(n-30)/50*432,end=same?104:176;
  const row=(y,n,b,c)=>txt(14,y-30,n+' scale','style="fill:#fff;font-weight:600"')+txt(446,y-30,t<b?'check the readings':`${t-b}°F of superheat`,'text-anchor="end" class="n"')+txt(clamp(X(b),44,400),y-10,`boils at ${b}°`,'text-anchor="middle"')+bar(14,y,432,10,'#1d3a4d')+bar(Math.min(X(b),X(t)),y,Math.abs(X(t)-X(b)),10,t<b?C.hot:c)+`<path d="M${X(b)} ${y-6}v22" stroke="#fff" stroke-width="3"/>`;
  return{view:svg(460,end+6,row(54,r,s,C.cool)+(same?'':row(126,'R-410A',o,'#7f97a6'))+`<path d="M${X(t)} 50V${end-18}" stroke="${C.warm}" stroke-width="2" stroke-dasharray="4 4"/>`+txt(clamp(X(t),62,398),end,`suction line ${t}°`,'text-anchor="middle"')),
   read:[['It boils at',f(s),'°F'],['Real superheat',f(t-s),'°F',t<s?'bad':'good'],...(same?[]:[['The R-410A scale would say',f(t-o),'°F',d>1?'bad':'']])],
   say:t<s?'The suction line cannot be colder than the boiling point at the same spot. Check the clamp, the port and the chart before anything else.':same?'This is the scale you already know. Now switch to R-454B and leave the pressure alone.':d>1?`Read the old scale and superheat looks ${d}°F higher than it is. A charge that is right would look low, and you might add refrigerant the unit does not need.`:'The two scales are close here, within a degree or two. It is still the wrong scale, so set the gauge for the refrigerant on the label.'}}},

room:{title:'Does this charge fit this space?',hint:'A teaching version of the published formula for ducted systems with a leak sensor and a blower. The table in the manual for your unit always wins.',stack:true,
 fields:[{k:'r',label:'Refrigerant',options:Object.keys(BURN).map(x=>[x,x]),val:'R-454B'},{k:'lb',label:'Total charge, with line set',min:2,max:30,step:.5,val:8,dp:1,unit:' lb'},{k:'a',label:'Floor area it serves',min:50,max:2000,step:10,val:400,unit:' sq ft'},{k:'share',label:'Most the manual allows',options:[[.5,'Half the burning limit'],[.25,'A quarter of it']],val:.5},{k:'thin',label:'Elevation of the job',options:[[1,'Up to 1,970 ft'],[1.05,'3,280 ft'],[1.1,'4,590 ft'],[1.12,'5,250 ft'],[1.18,'6,560 ft'],[1.25,'7,870 ft'],[1.4,'10,500 ft']],val:1}],
 run({r,lb,a,share,thin}){share=+share;const R=M.room(r,lb,a,share,+thin),n=Math.round(R.part*100),free=lb<=R.free,ok=free||lb<=R.most,c=ok?C.good:n<100?C.warm:C.hot;
  // Ten pixels to the foot: a square room seen from the side, with a person for size. One dot is 1% of the level that can burn.
  const W=Math.sqrt(a)*10,L=230-W/2,X=p=>20+clamp(p,0,125)/125*420,px=L+W-22;
  const dots=Array.from({length:Math.min(n,170)},(_,i)=>`<circle cx="${(L+6+i*.754878%1*(W-12)).toFixed(1)}" cy="${(16+i*.56984%1*60).toFixed(1)}" r="2.3"/>`).join('');
  return{view:svg(460,158,`<rect x="${L}" y="10" width="${W}" height="72" rx="3" fill="#122c3e" stroke="#8ba3b2" stroke-width="2"/><g fill="#4d6b7d"><circle cx="${px}" cy="30" r="5"/><rect x="${px-6}" y="37" width="12" height="44" rx="5"/></g><g fill="${c}">${dots}</g>`
   +bar(20,118,420,12,'#1d3a4d')+bar(20,118,X(share*100)-20,12,'#2d6b57')+bar(X(100),118,X(125)-X(100),12,'#7a3a33')+`<path d="M${X(n)} 114l-7-11h14z" fill="${c}"/>`+txt(X(share*100),150,`limit ${share*100}%`,'text-anchor="middle"')+txt(X(100)+4,150,'can burn','text-anchor="middle"'),
   `The air would reach ${n}% of the level that can burn. The limit is ${share*100}%.`),
   read:[['If all of it leaked and mixed in',f(n)+'%','of the level that can burn',ok?'good':'bad'],['Most this space can take',f(R.most,1),'lb'],['Floor area this charge needs',free?'No limit':f(R.least),free?'':'sq ft'],['Blower has to move',f(R.mix),'cfm or more']],
   say:free?`At ${f(R.free,1)} lb or less of ${r}, the standard sets no room size. You still ventilate and keep flames away while you work.`:ok?`It fits. ${f(lb,1)} lb needs ${f(R.least)} sq ft and the ducts serve ${f(a)}. The blower has to come on to mix the leak, so the sensor has to work.`:`It does not fit. ${f(lb,1)} lb needs ${f(R.least)} sq ft and the ducts serve ${f(a)}. Stop and call the designer. ${n>=100?'A full leak could reach a level that burns.':'A full leak would use up the safety margin.'}`}}},

airflow:{title:'From a load to a duct',hint:'Set the load and the duct. Then change the fan speed and see what it costs.',
 fields:[{k:'q',label:'Sensible load',min:6000,max:96000,step:1000,val:24000,unit:' Btu/h'},{k:'dt',label:'Supply and room difference',min:10,max:60,val:20,unit:'°F'},{k:'w',label:'Duct width',min:6,max:40,val:18,unit:' in'},{k:'h',label:'Duct height',min:6,max:24,val:10,unit:' in'},{k:'s',label:'Change the fan speed',min:-30,max:30,step:5,val:0,unit:'%'}],
 run({q,dt,w,h,s}){const k=1+s/100,c=M.cfm(q,dt),vel=M.velocity(c*k,w,h);
  return{view:bars([['Airflow',k*100,C.cool],['Pressure',k*k*100,C.warm],['Fan power',k**3*100,C.hot]],230,n=>f(n)+'%'),
   read:[['Airflow the load needs',f(c),'cfm'],['Speed in this duct',f(vel),'ft per min',vel>900?'bad':''],['Fan power',(s>0?'+':'')+f((k**3-1)*100)+'%','',s>0?'bad':s<0?'good':'']],
   say:`${f(q)} ÷ (1.08 × ${dt}) = ${f(c)} cfm. ${vel>900?'That is fast for a main duct in a home, so expect noise. Try a bigger duct.':'That is a reasonable speed for a main duct in a home.'}${s>0?' A faster fan moves more air, and the power climbs much faster than the airflow.':s<0?' A slower fan saves a lot of power, as long as the coil still gets the air it needs.':''}`}}},

psych:{title:'Find the dew point',hint:'Set the air, then the temperature of a pipe, duct or window in the same room. Sea level.',
 fields:[{k:'db',label:'Air temperature, dry bulb',min:40,max:105,val:75,unit:'°F'},{k:'rh',label:'Relative humidity',min:5,max:100,val:50,unit:'%'},{k:'s',label:'Surface temperature',min:30,max:90,val:45,unit:'°F'}],
 run({db,rh,s}){const a=M.air(db,rh),X=t=>36+(t-30)*5.1,Y=w=>232-w*7000*1.22,ws=t=>M.w(M.pws(t)),top=.0262;
  const curve=r=>{let d='';for(let t=30;t<=110;t+=2){const w=M.w(r*M.pws(t));if(w>top+.0012)break;d+=(d?'L':'M')+X(t).toFixed(1)+' '+Y(w).toFixed(1)}return d};
  const wet=s<a.dew;
  return{view:svg(480,262,`<path d="M36 232H444M444 232V8" stroke="${C.line}" stroke-width="2"/>${[.2,.4,.6,.8].map(r=>`<path d="${curve(r)}" fill="none" stroke="#31556b" stroke-width="1.3"/>`).join('')}<path d="${curve(1)}" fill="none" stroke="${C.cool}" stroke-width="3"/>${[40,60,80,100].map(t=>txt(X(t),250,t+'°','text-anchor="middle"')).join('')}${txt(56,26,'Higher means more water')}${txt(56,44,'100% humidity','style="fill:#55eafa"')}
   ${a.w<top?`<path d="M${X(db)} ${Y(a.w)}H${X(Math.max(30,a.dew))}V232" fill="none" stroke="${C.warm}" stroke-width="2" stroke-dasharray="5 4"/>${a.dew>31?`<circle cx="${X(a.dew)}" cy="${Y(a.w)}" r="5" fill="${C.warm}"/>`:''}<circle cx="${X(db)}" cy="${Y(a.w)}" r="8" fill="#fff" stroke="${C.warm}" stroke-width="4"/>`:txt(438,Y(top)+4,'off this chart','text-anchor="end"')}<path d="M${X(s)} 232v-14" stroke="${wet?C.hot:C.good}" stroke-width="5"/>`),
   read:[['Dew point',f(a.dew)+'°F'],['Wet bulb',f(a.wb)+'°F'],['Water',f(a.gr),'grains per lb'],['Total heat',f(a.h,1),'Btu per lb'],['The surface',wet?'Drips':'Stays dry','',wet?'bad':'good']],
   say:wet?`The surface is ${s}°F, colder than the ${f(a.dew)}°F dew point, so water${s<=32?' or frost':''} forms on it. ${s<a.dew-5?'A cooling coil does this on purpose. A cold pipe in a ceiling needs insulation.':'Only a little warmer and it would stay dry.'}`:`The surface is warmer than the ${f(a.dew)}°F dew point, so no water forms.`}}},

transformer:{title:'Is the transformer big enough?',hint:'Check everything that can run at the same time. These are sample values. Read the rating on each real part.',
 fields:[{k:'r',label:'Transformer',options:[[40,'40 VA'],[50,'50 VA'],[75,'75 VA']],val:40},...[['t','Thermostat',3,1],['b','Control board and fan relay',6,1],['c','Contactor coil',9,1],['v','Reversing valve',8,0],['g','Gas valve',12,0],['d','Two zone dampers',20,0],['h','Humidifier valve',12,0]].map(([k,n,va,on])=>({k,label:n,check:true,note:va+' VA',val:!!on,va}))],
 run(v){const sum=TOOLS.transformer.fields.reduce((n,x)=>n+(x.check&&v[x.k]?x.va:0),0),r=+v.r,over=sum>r;
  return{view:svg(460,92,bar(0,34,460,26,'#122c3e')+bar(0,34,460*clamp(sum/90,0,1),26,over?C.hot:C.cool)+`<path d="M${460*r/90} 22V72" stroke="#fff" stroke-width="3"/>`+txt(460*r/90,15,r+' VA limit','text-anchor="middle"')+txt(0,86,'0')+txt(460,86,'90 VA','text-anchor="end"')),
   read:[['Load',sum,'VA',over?'bad':''],['Current at 24 V',f(sum/24,2),'A'],['Most this one can supply',f(r/24,2),'A']],
   say:over?`Over by ${sum-r} VA. The voltage sags, contactors chatter and the transformer overheats. Use a larger transformer or a separate one.`:`${r-sum} VA to spare.`}}},

fuel:{title:'Gas or heat pump?',hint:'Use the prices from a real bill. The result is the cost of one million Btu of heat in the house.',
 fields:[{k:'g',label:'Gas price',min:.5,max:4,step:.05,val:1.5,dp:2,pre:'$',unit:' per therm'},{k:'a',label:'Furnace efficiency',min:78,max:98,val:95,unit:'%'},{k:'e',label:'Electricity price',min:.06,max:.45,step:.005,val:.15,dp:3,pre:'$',unit:' per kWh'},{k:'c',label:'Heat pump COP',min:1,max:5,step:.1,val:3,dp:1}],
 run({g,a,e,c}){const x=M.gas(g,a),y=M.electric(e,c),even=e*293/x;
  return{view:bars([['Gas furnace',x,C.warm],['Heat pump',y,C.cool],['Electric strips',M.electric(e,1),C.hot]],Math.max(x,M.electric(e,1)),n=>'$'+f(n,2)),
   read:[['Gas','$'+f(x,2)],['Heat pump','$'+f(y,2)],['They tie at a COP of',f(even,1)]],
   say:`At these prices the ${Math.abs(x-y)<.25?'two cost about the same':x<y?'furnace costs less to run':'heat pump costs less to run'}. COP falls as it gets colder outside, so check it at the temperature you actually have.`}}},

load:{title:'Where does the heat go?',hint:'A simple winter estimate for walls, windows and leaks.',
 fields:[{k:'wa',label:'Outside wall area',min:100,max:2000,step:20,val:900,unit:' sq ft'},{k:'r',label:'Wall insulation',min:4,max:40,val:15,pre:'R-'},{k:'wi',label:'Window area',min:0,max:400,step:5,val:120,unit:' sq ft'},{k:'u',label:'Window U-value',min:.15,max:1.2,step:.01,val:.3,dp:2},{k:'l',label:'Air leaks',min:0,max:300,step:5,val:60,unit:' cfm'},{k:'dt',label:'Inside minus outside',min:10,max:90,val:50,unit:'°F'}],
 run({wa,r,wi,u,l,dt}){const a=wa/r*dt,b=wi*u*dt,c=1.08*l*dt,t=a+b+c,rows=[['Walls',a,C.cool],['Windows',b,C.warm],['Air leaks',c,C.hot]],big=[...rows].sort((x,y)=>y[1]-x[1])[0];
  return{view:bars(rows,Math.max(a,b,c,1),n=>f(n)),read:[['Total',f(t),'Btu per hour'],['Biggest loss',`${big[0]}, ${f(big[1]/t*100)}%`,'','text']],
   say:'Fix the biggest bar first. A full calculation also counts the roof, the floor, the ducts and the sun.'}}},

chiller:{title:'Read a chiller from its water',hint:'Four thermometers and a flow meter tell you most of the story.',
 fields:[{k:'g',label:'Chilled water flow',min:50,max:1200,step:10,val:480,unit:' gpm'},{k:'a',label:'Water coming back',min:44,max:64,val:54,unit:'°F'},{k:'b',label:'Water leaving the chiller',min:38,max:52,val:44,unit:'°F'},{k:'i',label:'Water into the tower',min:75,max:110,val:95,unit:'°F'},{k:'o',label:'Water out of the tower',min:60,max:100,val:85,unit:'°F'},{k:'w',label:'Outdoor wet bulb',min:45,max:84,val:78,unit:'°F'}],
 run({g,a,b,i,o,w}){const t=M.tons(g,a,b),ap=o-w,ra=i-o,bad=ap<=0||ra<=0||t<=0;
  const X=n=>14+(n-40)/75*430;
  return{view:svg(460,150,bar(14,70,430,8,'#1d3a4d')+(ra>0?bar(X(o),70,X(i)-X(o),8,C.hot):'')+(ap>0?bar(X(w),70,X(o)-X(w),8,C.warm):'')+[[w,'wet bulb',36,'#fff'],[o,'tower out',112,C.warm],[i,'tower in',36,C.hot]].map(([n,s,y,c])=>`<circle cx="${X(n)}" cy="74" r="7" fill="${c}"/>`+txt(clamp(X(n),34,420),y,s+' '+n+'°','text-anchor="middle"')).join('')),
   read:[['Cooling',f(t),'tons',t<=0?'bad':''],['Tower range',f(ra)+'°F','',ra<=0?'bad':''],['Tower approach',f(ap)+'°F','',ap<=0?'bad':'']],
   say:t<=0?'The water is not getting colder in the chiller. Check the readings, then the machine.':ap<=0?'A tower cannot cool water to the wet bulb or below it. One of these readings is wrong.':ra<=0?'The tower is not cooling the water. Check the fans and the thermometers.':`${f(g)} × ${a-b} ÷ 24 = ${f(t)} tons. The tower gets within ${ap}°F of the wet bulb.${ap>10?' That is a wide approach. Look at the fill, the fans and the spray.':''}`}}},

vent:{title:'OSHA’s air test for brazing',hint:'Any one problem is enough to require mechanical ventilation. 29 CFR 1910.252(c)(2).',
 fields:[{k:'l',label:'Room length',min:15,max:150,val:60,unit:' ft'},{k:'w',label:'Room width',min:15,max:150,val:40,unit:' ft'},{k:'h',label:'Ceiling height',min:8,max:30,val:16,unit:' ft'},{k:'n',label:'People brazing at once',min:1,max:12,val:4},{k:'b',label:'Partitions block cross ventilation',check:true,val:false},{k:'d',label:'Every bench has its own hood',check:true,val:false}],
 run({l,w,h,n,b,d}){const r=M.vent(l,w,h,n,b),need=r.why.length>0,ok=!need||d;
  return{view:bars([['Cu ft each',r.each,r.each<1e4?C.hot:C.good],['Ceiling, ft',h*1e4/16,h<16?C.hot:C.good]],2e4,(x,_)=>'').replace('</svg>',`<path d="M261 0V76" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/>${txt(403,22,f(r.each),'class="n"')}${txt(403,60,h,'class="n"')}</svg>`),
   read:[['Mechanical ventilation',need?'Required':'Not required','',need?'bad':'good'],...(need?[['Room exhaust needed',d?'0':f(r.cfm),'cfm']]:[])],
   say:need?`It is required because ${r.why.join(' and ').replace(/ and (?=.* and )/g,', ')}. ${d?'Local hoods can meet the rule if they pull 100 ft per minute at the work.':`That is 2,000 cfm for each of ${n} ${n===1?'person':'people'}, or a hood at each bench.`}`:`Each person has ${f(r.each)} cubic feet, the ceiling is at least 16 ft and air can cross the room. General ventilation is enough.`}}},

ratio:{title:'How many times over?',hint:'The top bar is the suction pressure. Count how many times it fits in the pressure going out. Both are absolute.',
 fields:[{k:'a',label:'Suction pressure',min:0,max:160,step:2,val:118,unit:' psig'},{k:'b',label:'Head pressure',min:180,max:450,step:2,val:318,unit:' psig'},{k:'two',label:'Split the work between two stages',check:true,val:false}],
 run({a,b,two}){const p=a+14.7,q=b+14.7,r=M.ratio(a,b),s=Math.sqrt(r),mid=p*s,X=n=>n/465*440,H=two?58:68;
  const row=(y,n,by,name,c,d)=>{let o='';for(let k=0;k*by<n-.5;k++)o+=bar(10+X(k*by),y,Math.max(1.5,X(Math.min(by,n-k*by))-2),22,k%2?d:c);return txt(10,y-8,name)+o};
  return{view:svg(460,H*(two?3:2)+6,row(24,p,p,`In: ${f(p,1)} psia`,C.cool,C.cool)+(two?row(24+H,mid,p,`Between stages: ${f(mid,1)} psia`,C.warm,'#d9a03c'):'')+row(24+H*(two?2:1),q,two?mid:p,`Out: ${f(q,1)} psia`,C.hot,'#c9604c')),
   read:[['Compression ratio',f(r,1)+' to 1','',!two&&r>10?'bad':''],...(two?[['Each stage',f(s,1)+' to 1','','good']]:[])],
   say:two?`Each compressor does ${f(s,1)} to 1. The vapor is cooled between them, so the second one does not start hot.`:`(${f(b)} + 14.7) ÷ (${f(a)} + 14.7) = ${f(r,1)}. ${r<4?'This is easy work. Air conditioners usually run down here.':r<=10?'This is harder work. Each turn moves less vapor, and the discharge runs hotter.':'This is a lot to ask of one stage. The discharge can get hot enough to ruin the oil, so designers usually split the job.'}`}}},

target:{title:'Does the superheat match the weather?',hint:'For a fixed orifice or capillary tube. Set the two air temperatures, then the superheat you measured.',
 fields:[{k:'wb',label:'Return air, wet bulb',min:54,max:76,val:67,unit:'°F'},{k:'db',label:'Outdoor air, dry bulb',min:65,max:110,val:95,unit:'°F'},{k:'sh',label:'Superheat you measured',min:0,max:45,val:28,unit:'°F'}],
 run({wb,db,sh}){const t=M.target(wb,db),d=sh-t,none=t<=6,ok=Math.abs(d)<=5;
  return{view:none?ruler(0,50,[],[[sh,`measured ${f(sh)}°`,C.cool,92]]):ruler(0,50,[[t-5,t+5,C.good],...(ok?[]:[[d>0?t+5:t-5,sh,C.hot]])],[[t,`target ${f(t)}°`,C.good,26],[sh,`measured ${f(sh)}°`,ok?C.good:C.hot,92]]),
   read:none?[['Target superheat','Too low to use','','text'],['You measured',f(sh)+'°F']]:[['Target superheat',f(t)+'°F'],['You measured',f(sh)+'°F'],['Difference',(d>.5?'+':'')+f(d)+'°F','',ok?'good':'bad']],
   say:none?'The target is 6°F or less here. Do not charge by superheat, because liquid could reach the compressor. Weigh the charge in, or come back when the weather is different.':ok?'Within 5°F of the target. Leave the charge alone.':d>0?'The evaporator is short of refrigerant. A low charge does this. So does a blocked line. Find out which before you add any.':'Too much liquid is getting through the coil. Check the filter, the coil and the blower, then look for an overcharge.'}}},

capacitor:{title:'Is the run capacitor still good?',hint:'Enter two live readings taken by a trained person, then what the label says.',
 fields:[{k:'a',label:'Amps in the start winding wire',min:.5,max:15,step:.1,val:5,dp:1,unit:' A'},{k:'v',label:'Volts across the capacitor',min:200,max:480,step:2,val:370,unit:' V'},{k:'c',label:'Label rating',min:5,max:80,step:2.5,val:40,dp:1,unit:' µF'},{k:'t',label:'Label tolerance',options:[[5,'± 5%'],[6,'± 6%'],[10,'± 10%']],val:6}],
 run({a,v,c,t}){const u=M.farads(a,v),p=(u/c-1)*100,ok=Math.abs(p)<=+t,lo=c*(1-t/100),hi=c*(1+t/100);
  return{view:ruler(c*.6,c*1.4,[[lo,hi,C.good]],[[c,`label ${f(c,1)} µF`,'#fff',26],[u,`working ${f(u,1)} µF`,ok?C.good:C.hot,92]]),
   read:[['Working value',f(u,1),'µF',ok?'good':'bad'],['Label allows',`${f(lo,1)} to ${f(hi,1)}`,'µF'],['Off by',(p>.05?'+':'')+f(p,1)+'%','',ok?'good':'bad']],
   say:`${f(a,1)} × 2,652 ÷ ${f(v)} = ${f(u,1)} µF. ${ok?'It is inside its tolerance. Look somewhere else.':p<0?'It is weak. The motor runs hotter and may not start. Replace it, and match the label rating.':'It reads above its label. Check the meter first, then check that someone installed the right part.'}`}}},

filter:{title:'Is the filter big enough?',hint:'Set the airflow and the filter, then the pressure drop you measured. The dashed line is the limit: 300 ft per minute for a quiet home, and the pressure on the label.',
 fields:[{k:'c',label:'Airflow',min:400,max:2400,step:50,val:1200,unit:' cfm'},{k:'s',label:'Filter size',options:['14x20','16x20','16x25','20x20','20x25','24x24'].map(x=>[x,x.replace('x',' × ')+' in']),val:'20x25'},{k:'n',label:'Filters side by side',min:1,max:3,val:1},{k:'p',label:'Pressure drop now',min:.05,max:1.2,step:.05,val:.3,dp:2,unit:' in'},{k:'m',label:'Change it at',min:.3,max:1,step:.05,val:.5,dp:2,unit:' in'}],
 run({c,s,n,p,m}){let k=0;const [w,h]=s.split('x').map(Number),area=w*h/144*n,v=M.velocity(c,w,h*n),old=p>=m-1e-9,fast=v>300;
  return{view:bars([['Air speed',v/3,fast?C.warm:C.good],['Pressure drop',p/m*100,old?C.hot:C.cool]],200,()=>k++?f(p,2)+' in':f(v)+' fpm').replace('</svg>',`<path d="M261 0V76" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/></svg>`),
   read:[['Filter area',f(area,2),'sq ft'],['Air speed through it',f(v),'ft per min'],['This filter',old?'Change it':'Still good','',old?'bad':'good']],
   say:`${f(c)} ÷ ${f(area,2)} = ${f(v)} ft per minute. ${v>500?'That is too fast for a home system. Add filter area before you raise the rating.':fast?'Many home systems aim for 300 or less. More filter area would make it quieter and easier on the fan.':'That is slow enough for a quiet home system, with room for a higher rating.'}`}}},

hydronic:{title:'Size the flow, then slow the pump',hint:'Set the heat the zone needs. Then change the pump speed and see what it costs.',
 fields:[{k:'q',label:'Heat needed',min:10000,max:400000,step:5000,val:100000,unit:' Btu/h'},{k:'d',label:'Temperature drop around the loop',min:5,max:40,val:20,unit:'°F'},{k:'s',label:'Pump speed',min:40,max:110,step:5,val:100,unit:'%'}],
 run({q,d,s}){const g=M.gpm(q,d),k=s/100;
  return{view:bars([['Flow',k*100,C.cool],['Head',k*k*100,C.warm],['Pump power',k**3*100,C.hot]],135,n=>f(n)+'%'),
   read:[['Flow the zone needs',f(g,1),'gal per min'],['Flow at this speed',f(g*k,1),'gal per min'],['Drop at this speed',f(d/k)+'°F']],
   say:`${f(q)} ÷ (500 × ${d}) = ${f(g,1)} gallons per minute at full speed. ${s<100?`At ${s}% speed the pump uses about ${f(k**3*100)}% of the power. To carry the same heat, the water has to cool ${f(d/k)}°F.`:s>100?`Running ${s-100}% faster takes about ${f((k**3-1)*100)}% more power.`:'Slow the pump down and watch the power.'}`}}},

heater:{title:'How fast can it catch up?',hint:'Pick a heater. Then set how cold the street water is and how hot you want it.',
 fields:[{k:'h',label:'Heater',options:[['gas','Gas burner, 36,000 Btu per hour'],['electric','One electric element, 4.5 kW'],['pump','Heat pump, 4,200 Btu per hour']],val:'gas'},{k:'c',label:'Cold water',min:35,max:80,val:50,unit:'°F'},{k:'t',label:'Hot water',min:105,max:140,val:120,unit:'°F'}],
 run({h,c,t}){const [btu,per]={gas:[27300,.758],electric:[15350,1],pump:[4200,3.88]}[h],rise=t-c,g=M.recover(btu,rise),need=40*8.33*rise,hrs=need/btu,H=Math.floor(hrs+1/120),m=Math.round((hrs-H)*60);
  return{view:bars([['Heat into the water',need/1000,C.hot],[h==='gas'?'Gas it burns':'Electricity it uses',need/per/1000,h==='pump'?C.good:C.warm]],52,n=>f(n,1)+'k'),
   read:[['Hot water each hour',f(g,1),'gallons'],['Time for 40 gallons',H?`${H} h ${Math.max(0,m)} min`:`${m} min`],['Heat into the water',f(need),'Btu']],
   say:`${f(btu)} ÷ (8.33 × ${rise}) = ${f(g,1)} gallons an hour. ${h==='gas'?'About a quarter of the gas heat goes up the vent.':h==='electric'?'All of the electricity turns into heat in the water.':'It is slow, but most of the heat is free. It came out of the room air.'}`}}},

swamp:{title:'How cool can a wet pad get the air?',hint:'Set the outdoor air and the pad. Sea level.',
 fields:[{k:'db',label:'Outdoor temperature',min:75,max:115,val:100,unit:'°F'},{k:'rh',label:'Outdoor humidity',min:3,max:80,val:15,unit:'%'},{k:'e',label:'Pad effectiveness',min:40,max:95,step:5,val:85,unit:'%'}],
 run({db,rh,e}){const p=M.pad(db,rh,e),t=Math.round(p.t),good=t<=72,poor=t>78;
  return{view:ruler(45,115,[[p.t,db,poor?C.hot:C.cool]],[[p.wb,`wet bulb ${f(p.wb)}°`,'#fff',92],[p.t,`air out ${t}°`,poor?C.hot:C.cool,26],[db,`outdoors ${db}°`,C.warm,112]],120),
   read:[['Air out',t+'°F','',poor?'bad':good?'good':''],['Cooler than outdoors by',f(db-p.t)+'°F'],['Humidity of that air',f(p.rh)+'%']],
   say:good?'That will cool a house, as long as the damp air has a way out.':poor?'That is about as warm as the room you want to cool. This climate needs a system that removes moisture.':'That helps, but it will not feel like air conditioning. Expect it to fall behind in the afternoon.'}}},

walkin:{title:'Size the walk-in',hint:'Start with the heat for a whole day. Then pick the box and the coil.',
 fields:[{k:'q',label:'Heat in 24 hours',min:20000,max:400000,step:4000,val:160000,unit:' Btu'},{k:'b',label:'Box temperature',min:-20,max:50,val:35,unit:'°F'},{k:'d',label:'Coil colder than box by',min:6,max:22,val:10,unit:'°F'},{k:'h',label:'Hours it can run',min:14,max:24,val:16}],
 run({q,b,d,h}){const c=b-d,[how,lo,hi]=M.defrost(b,c),cap=q/h,wet=d<=9?'90%':d<=12?'80 to 85%':d<=16?'65 to 80%':'50 to 65%',over=h>hi;
  return{view:ruler(-45,55,[[c,b,C.cool]],[[c,`coil ${f(c)}°`,C.cool,26],[b,`box ${f(b)}°`,C.warm,92]]),
   read:[['Compressor size',f(cap),'Btu per hour'],['At a coil temperature of',f(c)+'°F'],['Box humidity, about',wet],['Defrost',how,'','text']],
   say:`${f(q)} ÷ ${h} = ${f(cap)} Btu per hour. ${over?`That leaves too little time to defrost. Plan on ${lo===hi?lo:lo+' to '+hi} hours for this one.`:how==='Not needed'?'The coil stays above freezing, so it cannot frost.':how[0]==='O'?'The compressor rests, the fans keep running, and box air melts the frost.':'The box is too cold to melt frost on its own, so the coil needs heat.'}`}}},

tube:{title:'Will this bend work by hand?',hint:'Pick the tube by its outside diameter, then set the radius you have room for. The dashed line is the tightest safe bend by hand.',
 fields:[{k:'o',label:'Outside diameter',options:[.25,.375,.5,.625,.75,.875,1.125,1.375,1.625].map(n=>[n,inch(n)+' in']),val:.875},{k:'r',label:'Bend radius you have room for',min:1,max:10,step:.25,val:4,dp:2,unit:' in'}],
 run({o,r}){o=+o;const m=5*o,ok=r>=m,S=180/Math.max(m*1.35,r+o/2),c1=ok?'#e0925c':C.hot,arc=(R,c,w,x='')=>`<path d="M20 ${200-R*S}A${R*S} ${R*S} 0 0 1 ${20+R*S} 200" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
  return{view:svg(460,212,arc(r,c1,Math.max(4,o*S).toFixed(1))+arc(m,'#fff',2,'stroke-dasharray="6 5"')+`<circle cx="20" cy="200" r="4" fill="${C.cool}"/><path d="M240 72H272" stroke="#fff" stroke-width="2" stroke-dasharray="6 5"/><path d="M240 104H272" stroke="${c1}" stroke-width="10"/><circle cx="256" cy="136" r="4" fill="${C.cool}"/>`+txt(284,77,`tightest by hand, ${inch(m)} in`)+txt(284,109,`your bend, ${inch(r)} in`)+txt(284,141,'center of the bend')),
   read:[['Tightest radius by hand',inch(m)+' in','',ok?'text':'text bad'],['A plumber calls this tube',inch(o-.125)+' in','','text'],['Overlap if you swage it',inch(o)+' in','','text']],
   say:ok?`5 × ${inch(o)} = ${inch(m)} in, and you have ${inch(r)} in. Go slowly and keep the tube round.`:`5 × ${inch(o)} = ${inch(m)} in, and you only have ${inch(r)} in. By hand the tube will flatten or kink. Use an elbow, or a lever bender made for this size.`}}}
};

/* ---------- custom pieces ---------- */
const STOPS=[
 ['Compressor','part','Squeezes the cool vapor. Pressure and temperature both jump.','118 psig in, 318 psig out','52°F in, about 150°F out','Vapor',C.hot],
 ['Discharge line','pipe','The hottest pipe in the system. Do not grab it.','318 psig','About 150°F','Hot vapor',C.hot],
 ['Condenser','part','Outdoor air takes the heat. The vapor cools to 100°F, then turns to liquid at that temperature.','318 psig','150°F down to 92°F','Vapor, then liquid',C.warm],
 ['Liquid line','pipe','Warm to the touch. This is where you measure subcooling.','318 psig','92°F, so 8°F of subcooling','Warm liquid',C.warm],
 ['Metering device','part','A small opening. Pressure drops fast and some of the liquid flashes to vapor, which chills the rest.','318 psig in, 118 psig out','92°F down to 40°F','Liquid, then a mix',C.feed],
 ['Feed line','pipe','A cold mix, ready to boil.','118 psig','40°F','Cold liquid and vapor',C.feed],
 ['Evaporator','part','Indoor air gives up its heat. The liquid boils at 40°F until none is left, then the vapor warms.','118 psig','40°F, then up to 52°F','Mix, then vapor',C.cool],
 ['Suction line','pipe','Cool vapor on the way home. This is where you measure superheat.','118 psig','52°F, so 12°F of superheat','Cool vapor',C.cool]];
const CUSTOM={
cycle(el){
 const D={1:['M500 148V66H420',C.hot],3:['M220 66H140V148',C.warm],5:['M140 212V294H220',C.feed],7:['M420 294H500V212',C.cool]},B={0:[500,180,'Compressor'],2:[320,66,'Condenser'],4:[140,180,'Metering device'],6:[320,294,'Evaporator']};
 const coil=(y,a,b)=>`<defs><linearGradient id="g${y}" x1="1" x2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M420 ${y}${Array.from({length:10},(_,i)=>`q-10 ${i%2?22:-22} -20 0`).join('')}" fill="none" stroke="url(#g${y})" stroke-width="7" stroke-linecap="round"/>`;
 let at=0;
 el.innerHTML=`<h3>Follow one pound of refrigerant</h3><p class="hint">Select any part, or step around the loop. R-410A, cooling mode, sample readings.</p><div class="work stack"><div>${svg(640,360,`
  <rect x="180" y="14" width="280" height="104" rx="12" fill="#1a3040"/><rect x="180" y="242" width="280" height="104" rx="12" fill="#1a3040"/>${txt(320,36,'Outdoor air takes heat away','text-anchor="middle"')}${txt(320,337,'Indoor air gives heat up','text-anchor="middle"')}
  <path d="M20 180H100M180 180H460M545 180H620" stroke="#35556a" stroke-dasharray="3 7" stroke-width="2"/>${txt(320,172,'high side','text-anchor="middle"')}${txt(320,200,'low side','text-anchor="middle"')}
  ${Object.entries(D).map(([k,[d,c]])=>`<g role="button" tabindex="0" data-i="${k}" aria-label="${STOPS[k][0]}"><path d="${d}" fill="none" stroke="#0000" stroke-width="34"/><path class="p" d="${d}" fill="none" stroke="${c}" stroke-width="12" stroke-linejoin="round"/><path class="flow" d="${d}" fill="none" stroke="#04141d" stroke-opacity=".55" stroke-width="4" stroke-dasharray="3 21" stroke-linecap="round"/></g>`).join('')}
  ${coil(66,C.hot,C.warm)}${coil(294,C.cool,C.feed)}
  ${Object.entries(B).map(([k,[x,y,n]])=>`<g role="button" tabindex="0" data-i="${k}" aria-label="${n}">${k==='0'?`<circle cx="${x}" cy="${y}" r="34" fill="#20465a" stroke="#cfe3ee" stroke-width="3"/><path d="M482 160l38 12v16l-38 12z" fill="none" stroke="#cfe3ee" stroke-width="3"/>`:k==='4'?`<rect x="${x-34}" y="${y-34}" width="68" height="68" rx="8" fill="#20465a" stroke="#cfe3ee" stroke-width="3"/><path d="M120 154l20 26-20 26M160 154l-20 26 20 26" fill="none" stroke="#cfe3ee" stroke-width="3"/>`:`<rect x="205" y="${y-27}" width="230" height="54" rx="8" fill="#fff0" stroke="#cfe3ee" stroke-width="2"/>`}</g>`).join('')}
  <g class="ink">${txt(546,168,'Compressor')}${txt(320,110,'Condenser','text-anchor="middle"')}${txt(96,166,'Metering','text-anchor="end"')}${txt(96,202,'device','text-anchor="end"')}${txt(320,260,'Evaporator','text-anchor="middle"')}</g><circle class="here" r="9" fill="#fff" stroke="#04141d" stroke-width="3"/>`)}</div></div>
  <dl></dl><p class="tell" aria-live="polite"></p><div class="foot"><button type="button" data-n="-1">Back one</button><span></span><button type="button" data-n="1">Next stop</button></div>`;
 const pos=[[500,180],[500,90],[320,66],[140,90],[140,180],[140,270],[320,294],[500,270]],svgEl=$('svg',el);svgEl.removeAttribute('aria-hidden');svgEl.setAttribute('role','group');svgEl.setAttribute('aria-label','Refrigeration loop');
 const go=i=>{at=(i+8)%8;const s=STOPS[at];$('.here',el).setAttribute('cx',pos[at][0]);$('.here',el).setAttribute('cy',pos[at][1]);$$('[data-i]',el).forEach(g=>{const on=+g.dataset.i===at;g.setAttribute('aria-pressed',on);g.style.opacity=on?1:.82});
  $('dl',el).innerHTML=read([['You are at',s[0],'','text'],['Refrigerant',s[5],'','text'],['Pressure',s[3],'','text'],['Temperature',s[4],'','text']]);$('.tell',el).textContent=s[2];$('.foot span',el).textContent=`Stop ${at+1} of 8`};
 el.onclick=e=>{const g=e.target.closest('[data-i]'),b=e.target.closest('[data-n]');if(g)go(+g.dataset.i);else if(b)go(at+ +b.dataset.n)};
 el.onkeydown=e=>{const g=e.target.closest('[data-i]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();go(+g.dataset.i)}};go(0)},

sorter(el){deck(el,'Which card does this job need?','Choose the certification. Some jobs have more than one right answer.',['Section 608 Type I','Section 608 Type II','Section 608 Type III','Section 609','No certification'],[
 ['A customer pays you to recharge the air conditioning in their pickup.',[3],'Passenger air conditioning in a vehicle, done for pay, is Section 609.'],
 ['A restaurant’s rooftop unit, R-410A, needs a new compressor.',[1],'High-pressure equipment is Type II.'],
 ['You fix a friend’s car air conditioning and they give you concert tickets.',[3],'Tickets count as payment, so this is Section 609.'],
 ['A household refrigerator with a 5 oz sealed charge.',[0],'A factory-sealed system with 5 lb or less is a small appliance, Type I.'],
 ['The cab air conditioner on an excavator.',[1,3],'Off-road cabs work like car systems. EPA accepts Section 609 or Section 608 Type II.'],
 ['The refrigerated cargo box on a delivery truck.',[1],'It cools freight, not people. EPA treats it as an appliance under Section 608.'],
 ['A low-pressure centrifugal chiller in a hospital.',[2],'Low-pressure equipment is Type III.'],
 ['You recharge your own car in your own driveway, with no payment.',[4],'Section 609 certification covers service for payment. Venting the refrigerant is still illegal.']])},

faults(el){deck(el,'What is wrong with this unit?','One R-410A air conditioner, a 95°F day. When it is healthy it reads: suction 130 psig, head 365 psig, superheat 10°F, subcooling 10°F.',['Low charge','Overcharge','Air in the system','Dirty condenser','Too little indoor airflow','Blocked liquid line'],[
 ['Suction 107, head 318. Superheat 25°F, subcooling 2°F. Bubbles in the sight glass.',[0],'Both pressures are low, the coil is starving and almost no liquid is waiting in the condenser. Find the leak, then fix it.'],
 ['Suction 107, head 341. Superheat 9°F, subcooling 9°F. The coil is starting to frost.',[4],'The expansion valve and the charge both look right. There is not enough warm air to boil the refrigerant. Start at the filter.'],
 ['Suction 130, head 418. Superheat 9°F, subcooling 10°F. The outdoor unit sits beside a cottonwood tree.',[3],'Head pressure is high, but subcooling is not, so there is no extra refrigerant. The condenser cannot get rid of heat. Clean it.'],
 ['Suction 133, head 418. Superheat 10°F, subcooling 22°F. After it sat off, the pressure matched the chart for the outdoor temperature.',[1],'Extra liquid is backed up in the condenser. At rest the refrigerant matched the chart, so nothing else is mixed in.'],
 ['Suction 133, head 418. Superheat 10°F, subcooling 22°F. After it sat off, the pressure was 30 psi above the chart for the outdoor temperature.',[2],'It looks just like an overcharge while it runs. The resting pressure gives it away. Recover, evacuate and weigh in a new charge.'],
 ['Suction 88, head 365. Superheat 30°F, subcooling 14°F. The liquid line is 12°F colder after the filter drier than before it.',[5],'The evaporator is starving while liquid piles up behind the drier. The temperature drop shows you where the block is.'],
 ['This one has a fixed orifice. Suction 143, head 418. Superheat 1°F, subcooling 21°F. The suction line sweats all the way to the compressor. At rest, the pressure matches the chart.',[1],'A fixed orifice cannot hold back the extra refrigerant. Liquid is close to reaching the compressor, so shut it down before you recover some.'],
 ['Suction 110, head 318. Superheat 22°F, subcooling 1°F. The owner says a friend “topped it off” last spring.',[0],'A sealed system does not use up refrigerant. It was low last spring, and it is low again, so it leaks.']])},

symbols(el){
 const w='<path d="M10 60H70M130 60H190"/>',S=[
 ['Normally open contact',w+'<path d="M72 36V84M128 36V84M72 60H70M128 60H130"/>','Open at rest. It closes when its coil is energized.'],
 ['Normally closed contact',w+'<path d="M72 36V84M128 36V84M58 92L142 28"/>','Closed at rest. The slash shows the circuit is made until the coil pulls in.'],
 ['Relay or contactor coil','<path d="M10 60H64M136 60H190"/><circle cx="100" cy="60" r="36"/><text x="100" y="66" text-anchor="middle">CC</text>','A coil is a load. Energize it and every contact with the same letters moves.'],
 ['Motor','<path d="M10 60H60M140 60H190"/><circle cx="100" cy="60" r="40"/><text x="100" y="66" text-anchor="middle">COMP</text>','A circle with a motor’s name, such as COMP or FAN. Check the legend, since coils use circles too.'],
 ['Transformer','<path d="M30 20H50q18 8 0 16q18 8 0 16q18 8 0 16q18 8 0 16H30M170 20H150q-18 8 0 16q-18 8 0 16q-18 8 0 16q-18 8 0 16H170M92 14V92M108 14V92"/><text x="22" y="112">240 V</text><text x="140" y="112">24 V</text>','Two windings with a core between them. It links the line side to the 24 V side.'],
 ['Pressure switch that opens on a rise','<path d="M10 50H62M138 50H190"/><circle cx="66" cy="50" r="4"/><circle cx="134" cy="50" r="4"/><path d="M70 50L130 50M100 50V74"/><path d="M78 92a22 18 0 0 1 44 0z"/>','The dome is pressure. The arm sits on top of the contact, so rising pressure lifts it open. That is a high-pressure safety.'],
 ['Temperature switch that closes on a rise','<path d="M10 50H62M138 50H190"/><circle cx="66" cy="50" r="4"/><circle cx="134" cy="50" r="4"/><path d="M69 53L128 72M98 62V76h-12v12h24v12"/>','The zigzag is temperature. The arm hangs below the contact, so warmth pushes it closed. A cooling thermostat works this way.'],
 ['Fuse','<path d="M10 60H60M140 60H190"/><rect x="60" y="44" width="80" height="32" rx="4"/>','It melts open if too much current flows. Find out why before you replace it.'],
 ['Capacitor','<path d="M10 60H88M112 60H190M88 32V88M120 32q-16 28 0 56"/>','Two plates that do not touch. It can hold a charge with the power off.'],
 ['Ground','<path d="M100 16V58M64 58H136M76 74H124M88 90H112"/>','A path to earth for safety. It is not the same as the common on a 24 V circuit.']];
 const all=S.map(s=>s[0]);deck(el,'Name that symbol','Ten symbols you will see on most HVAC diagrams.',null,S.map(s=>[`<div class="symbol">${svg(200,120,s[1],'Electrical symbol')}</div>`,[0],s[2],s[0]]),all)},

ladder(el){
 const P=[['R',70],['after the thermostat',196],['after the high-pressure switch',300],['at the coil',404]],SW=[['Thermostat, Y',108,158],['High pressure',214,264],['Low pressure',318,368]];
 let on=[false,true,true],fault=-1,probe=3,guess='';
 el.innerHTML=`<h3>Run the ladder</h3><p class="hint">Open and close the switches, then tap a test point to move the red lead. The black lead stays on C.</p><div class="work stack"><div class="view wide"></div></div><div class="choices sw"></div><dl></dl><p class="tell" aria-live="polite"></p><div class="foot"><button type="button" data-f></button><span></span></div>`;
 const real=i=>fault===i?false:on[i],live=i=>on.slice(0,i).every((_,k)=>real(k));
 function draw(){
  const coil=live(3),c=b=>b?C.warm:'#4c6b7e',l=b=>b?C.hot:'#4c6b7e';
  const wire=(x1,x2,y,k)=>`<path d="M${x1} ${y}H${x2}" stroke="${k}" stroke-width="4"/>`;
  const sw=SW.map(([n,a,b],i)=>{const shut=on[i];return`<g role="button" tabindex="0" data-s="${i}" aria-label="${n} switch, ${shut?'closed':'open'}"><rect x="${a-14}" y="30" width="78" height="66" fill="#0000"/><circle cx="${a}" cy="70" r="5" fill="${c(live(i))}"/><circle cx="${b}" cy="70" r="5" fill="${c(live(i+1))}"/><path d="M${a} 70L${shut?b:b-6} ${shut?70:46}" stroke="${c(live(i)&&shut)}" stroke-width="5" stroke-linecap="round"/>${txt((a+b)/2,32,n,'text-anchor="middle"')}</g>`}).join('');
  const cc=(x,k)=>`<path d="M${x} 176V210M${x+18} 176V210" stroke="${k}" stroke-width="4"/>${coil?`<path d="M${x} 193H${x+18}" stroke="${k}" stroke-width="5"/>`:''}`;
  const load=(x,y,n,b)=>`<circle cx="${x}" cy="${y}" r="25" fill="${b?'#5b3a12':'#12293a'}" stroke="${b?C.warm:'#7f9cad'}" stroke-width="3"/>${txt(x,y+5,n,'text-anchor="middle" style="fill:#fff;font-weight:700"')}`;
  $('.view',el).innerHTML=svg(640,300,`<path d="M40 40V110M560 40V110" stroke="#8ba3b2" stroke-width="5"/>${txt(40,130,'R','text-anchor="middle" style="fill:#fff;font-weight:700"')}${txt(560,130,'C','text-anchor="middle" style="fill:#fff;font-weight:700"')}${txt(600,74,'24 V','class="n" text-anchor="middle"')}
   ${wire(40,108,70,c(true))}${wire(158,214,70,c(live(1)))}${wire(264,318,70,c(live(2)))}${wire(368,455,70,c(live(3)))}${wire(505,560,70,c(coil))}${sw}${load(480,70,'CC',coil)}
   ${P.map(([n,x],i)=>`<g role="button" tabindex="0" data-p="${i}" aria-label="Test point ${n}"><circle cx="${x}" cy="70" r="17" fill="#0000"/><circle cx="${x}" cy="70" r="8" fill="${probe===i?'#ff5b45':'#07111a'}" stroke="#fff" stroke-width="2.5"/></g>`).join('')}<path d="M${P[probe][1]} 78q0 34 60 40" fill="none" stroke="#ff5b45" stroke-width="3"/>${txt(P[probe][1]+66,122,'red lead')}
   <path d="M40 160V288M560 160V288" stroke="#8ba3b2" stroke-width="5"/>${txt(600,226,'240 V','class="n" text-anchor="middle"')}${txt(20,226,'L1','text-anchor="middle"')}${txt(575,284,'L2')}
   ${wire(40,200,193,l(true))}${cc(200,l(coil))}${txt(209,166,'CC','text-anchor="middle" style="fill:#fff;font-weight:700"')}${wire(218,355,193,l(coil))}${load(380,193,'COMP',coil)}${wire(405,560,193,l(coil))}<path d="M290 193V262H355" fill="none" stroke="${l(coil)}" stroke-width="4"/>${load(380,262,'FAN',coil)}${wire(405,560,262,l(coil))}`);
  const s=$('.view svg',el);s.removeAttribute('aria-hidden');s.setAttribute('role','group');s.setAttribute('aria-label','Ladder diagram with a 24 volt control rung and a 240 volt rung');
  const v=live(probe);
  $('.sw',el).innerHTML=fault<0?SW.map(([n],i)=>`<button type="button" data-s="${i}" aria-pressed="${on[i]}">${n}: ${on[i]?'closed':'open'}</button>`).join(''):SW.map(([n],i)=>`<button type="button" data-g="${i}" class="${guess===i?(i===fault?'right':'wrong'):''}">Write up: ${n.toLowerCase()}</button>`).join('');
  $('dl',el).innerHTML=read([['Meter, red on '+P[probe][0],v?'24.0':'0.0','V'],['Contactor',coil?'Pulled in':'Open','',coil?'good':''],['Compressor and fan',coil?'Running':'Off','','text']]);
  $('.tell',el).textContent=fault>=0?(guess===''?'Everything looks closed and the unit is dead. One switch is lying. Move the red lead, find where the voltage stops, then write up the part.':guess===fault?'That is the open part. Now ask why it opened before you close it again.':'Not that one. Which test point still has 24 V, and which is the first one without it?')
   :coil?'The coil has 24 V, so both CC contacts close and line voltage reaches the compressor and the fan.':!on[0]?'No call for cooling yet. Close the thermostat.':'A safety is open, so the coil has no power. In series, one open switch stops everything.';
  $('[data-f]',el).textContent=fault<0?'Give me a fault to find':guess===fault?'Find another fault':'Stop and reset'}
 const act=e=>{const t=e.target.closest('[data-s],[data-p],[data-f],[data-g]');if(!t)return;const d=t.dataset,key=d.s!==undefined?'[data-s="'+d.s+'"]':d.p!==undefined?'[data-p="'+d.p+'"]':d.g!==undefined?'[data-g="'+d.g+'"]':'[data-f]',inSvg=!!t.closest('svg');
  if(d.p!==undefined)probe=+d.p;else if(d.g!==undefined)guess=+d.g;else if(d.s!==undefined){if(fault>=0)return;on[d.s]=!on[d.s]}else if(fault>=0&&guess!==fault){fault=-1;guess='';on=[false,true,true]}else{fault=Math.floor(Math.random()*3);guess='';on=[true,true,true];probe=0}
  draw();const n=$((inSvg?'svg ':'')+key,el)||$('[data-f]',el);if(n)n.focus({preventScroll:true})};
 el.onclick=act;el.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('svg')){e.preventDefault();act(e)}};draw()}
};
function deck(el,title,hint,opts,cards,pool){
 let i=0,hit=0,seen=0;const order=cards.map((_,k)=>k);if(pool)order.sort(()=>Math.random()-.5);
 el.innerHTML=`<h3>${title}</h3><p class="hint">${hint}</p><div class="job"></div><div class="choices"></div><p class="tell" aria-live="polite"></p><div class="foot"><span></span><button type="button" data-next>Next</button></div>`;
 const card=()=>{const c=cards[order[i]],o=opts||[c[3],...pool.filter(x=>x!==c[3]).sort(()=>Math.random()-.5).slice(0,3)].sort();let first=true;
  $('.job',el).innerHTML=c[0];$('.tell',el).innerHTML='';$('[data-next]',el).hidden=true;
  $('.choices',el).innerHTML=o.map((x,k)=>`<button type="button" data-k="${k}">${x}</button>`).join('');
  const good=k=>opts?c[1].includes(k):o[k]===c[3],status=()=>$('.foot span',el).textContent=`${i+1} of ${cards.length}${seen?`. Right on the first try: ${hit} of ${seen}`:''}`;status();
  $('.choices',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;const ok=good(+b.dataset.k);if(first){seen++;if(ok)hit++;first=false}b.classList.add(ok?'right':'wrong');b.disabled=true;
   if(ok){$$('.choices button',el).forEach((x,k)=>{x.disabled=true;if(good(k))x.classList.add('right')});$('.tell',el).innerHTML=c[2];const n=$('[data-next]',el);n.hidden=false;n.textContent=i===cards.length-1?'Start over':'Next';n.focus({preventScroll:true})}else $('.tell',el).textContent='Not that one. Try again.';status()}};
 $('[data-next]',el).onclick=()=>{i++;if(i===cards.length){i=0;hit=0;seen=0;if(pool)order.sort(()=>Math.random()-.5)}card();$('.choices button',el).focus({preventScroll:true})};card()}

const FIG={loops:()=>svg(760,300,`
 <rect x="20" y="70" width="150" height="160" rx="10" fill="#1a3a4c"/><text x="95" y="58" text-anchor="middle">Air handler</text><path d="M45 110h100M45 130h100M45 150h100M45 170h100M45 190h100" stroke="${C.cool}" stroke-width="5"/>
 <rect x="300" y="40" width="170" height="220" rx="10" fill="#1a3a4c"/><text x="385" y="30" text-anchor="middle">Chiller</text><rect x="318" y="62" width="134" height="62" rx="31" fill="#5b2f25" stroke="${C.hot}" stroke-width="3"/><text x="385" y="98" text-anchor="middle">Condenser</text><rect x="318" y="178" width="134" height="62" rx="31" fill="#113f4d" stroke="${C.cool}" stroke-width="3"/><text x="385" y="214" text-anchor="middle">Evaporator</text><path d="M365 124V178M405 178V124" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
 <path d="M600 76H730L712 232H618Z" fill="#1a3a4c"/><text x="665" y="30" text-anchor="middle">Cooling tower</text><path d="M628 60h74" stroke="#cfe3ee" stroke-width="6" stroke-linecap="round"/><path d="M620 120h90M624 145h82M628 170h74" stroke="#4d7489" stroke-width="3" stroke-dasharray="6 5"/><path d="M620 216H710L712 232H618Z" fill="${C.warm}"/>
 <g fill="none" stroke-width="9"><path d="M318 196H230V110H170" stroke="${C.cool}"/><path d="M170 200H210V252H385V240" stroke="#8fd3e3"/><path d="M452 80H560V100H606" stroke="${C.hot}"/><path d="M618 226H540V108H452" stroke="${C.warm}"/></g>
 <g class="n"><text x="200" y="100" class="n">44°F</text><text x="222" y="272" class="n">54°F</text><text x="492" y="70" class="n">95°F</text><text x="492" y="222" class="n" text-anchor="start">85°F</text></g>`,'Two water loops. Chilled water at 44 degrees goes from the evaporator to an air handler and returns at 54. Condenser water at 95 degrees goes to a cooling tower and returns at 85.')};

/* ---------- questions. record.js keeps every try, progress.js shows what is finished. Someone who left halfway finds their answers again. ---------- */
function quiz(box){
 const sets=$$('fieldset',box),slug=box.dataset.quiz,tally=$('.tally',box),R=window.Record,old=R?.open('check',slug),log=old||R?.begin({kind:'check',ref:slug,title:$('h1')?.textContent,of:sets.length}),kept=new Map((old?.data.items||[]).map(i=>[i.id,i])),had=String(old?.data.place?.solved||'').split('.').map(Number),got=[];let first=0;
 sets.forEach((s,n)=>{const id=`${slug}/check-${n+1}`,k=kept.get(id),why=$('.why',s),c=+s.dataset.c,text=why.textContent;let tries=k?.tries||0;
  const solve=b=>{got.push(n+1);$$('button',s).forEach(x=>x.disabled=true);b.classList.add('right');why.hidden=false;why.classList.remove('no');why.innerHTML='<b>Yes.</b> ';why.append(text);tally.textContent=`${got.length} of ${sets.length} answered.`};
  if(k&&had.includes(n+1)){if(k.ok)first++;solve($(`button[value="${c}"]`,s))}
  s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const ok=+b.value===c;tries++;log?.answer({id,skill:s.dataset.skill,ok:ok&&tries===1,tries,pick:+b.value});
   if(ok){if(tries===1)first++;solve(b);log?.place({solved:got.join('.')});
    if(got.length===sets.length){log?.end();window.Progress?.finish(slug,first+1);tally.textContent=`Lesson finished. You got ${first} of ${sets.length} on the first try.`;const on=$('[data-next]',box);if(on)on.hidden=false;R?.after?.(box,{kind:'check',ref:slug})}}
   else{b.classList.add('wrong');b.disabled=true;why.hidden=false;why.classList.add('no');why.innerHTML='<b>Not quite.</b> Look again and pick another.'}})})}

if(typeof module==='object'&&module.exports){module.exports={M,TOOLS};return}
$$('[data-calc]').forEach(el=>{const k=el.dataset.calc;if(CUSTOM[k])CUSTOM[k](el);else if(TOOLS[k])build(el,TOOLS[k]);else console.error('No tool named '+k)});
$$('[data-figure]').forEach(el=>{if(FIG[el.dataset.figure])el.innerHTML=FIG[el.dataset.figure]()});
$$('[data-quiz]').forEach(quiz);
const rail=$('.rail');if(rail&&matchMedia('(max-width:980px)').matches)rail.open=false;
// On wide screens the lesson list scrolls by itself: start with this lesson in view, and drop the "more below" fade at the end.
if(rail){const here=$('[aria-current]',rail),end=()=>rail.classList.toggle('end',rail.scrollTop+rail.clientHeight>=rail.scrollHeight-4);
 if(here&&rail.scrollHeight>rail.clientHeight){const r=here.getBoundingClientRect(),b=rail.getBoundingClientRect();if(r.bottom>b.bottom-48||r.top<b.top)rail.scrollTop+=r.top-b.top-b.height/2+r.height/2}
 end();rail.addEventListener('scroll',end,{passive:true});addEventListener('resize',end);rail.addEventListener('toggle',end)}
})();
