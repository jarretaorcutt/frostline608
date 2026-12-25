/* Design the System: the restaurant kitchen. Words, service calls and the 3D drawing.
   The model is in kitchen.model.js. The front door faces the road (toward -z) and the kitchen is at the back (+z). */
(function(){
'use strict';
const M=SystemModel,X=SystemContent,K=M.KITCHEN,{n0,n1,n2,F}=X,L=SystemBuildings.lib;
const {T,PI,C,mat,geo,kit,bake,empty,many,shell,E,vapor,clamp,SUP,RET,glow,SIG,GRILLE,PALE,HEATED,trees,FOLK}=L,COLDLIM=55;
const learn=(slug,name)=>({href:`course/${slug}.html`,name}),dp3=v=>v.toFixed(3),F0=v=>Math.round(v);
const HOOD={wall:'wall canopy',island:'island canopy',back:'backshelf hood'};

/* ---------- words ---------- */
const kitchen={
 name:'Restaurant kitchen',short:'Kitchen',size:'3,000 square feet',first:'hood',
 big:o=>n0(o.cfm)+' cfm',
 brief:'A 3,000 square foot restaurant. A 16 foot hood pulls smoke, grease and heat off the cooking line, and the building has to bring the same air back in. Winter nights reach 10°F and summer days reach 95°F.',
 controls:d=>[
  {id:'hood',label:'Hood type',pick:K.HOODS},
  {id:'duty',label:'Cooking under the hood',pick:K.DUTY},
  {id:'rate',label:'Exhaust for each foot of hood',min:100,max:700,step:25,show:v=>v+' cfm'},
  {id:'mua',label:'Makeup air, share of the exhaust',min:0,max:100,step:10,show:v=>v+'%'},
  {id:'temper',label:'Makeup air is',pick:[['none','Raw'],['heat','Heated'],['both','Heated and cooled']]},
  {id:'dckv',label:'Demand control (fans slow down when nothing is cooking)',flag:1},
  {id:'clean',label:'Duct inspection',pick:[['month','Monthly'],['quarter','3 months'],['half','6 months'],['year','Yearly']]},
  {id:'supp',label:'Fire suppression over the line',flag:1}],
 layers:{
  all:()=>'The roof is off. Pick a layer to see one system at a time, or press a dot to learn what a part does.',
  heat:(o,d)=>`The line gives off about ${n0(K.gain(d)/1000)}k Btu/h of radiant heat. It goes straight to the cooks. The hot air that rises goes up into the hood.`,
  equip:()=>'Three machines do the work: the hood and its exhaust fan, and the makeup air unit on the roof. The walk-in cooler has its own unit out back.',
  air:(o,d)=>`${n0(o.air.q)} cfm leaves through the hood. Makeup air brings back ${n0(o.mua*(o.flow||1))} cfm at ${F(o.mTemp)}. The dining room supplies the rest through the door.`,
  water:()=>'Hot water goes to the dish machine and the sinks. The drain carries grease to a trap outside.',
  refrig:()=>'The walk-in cooler has its own refrigerant loop. Its outdoor unit stands behind the kitchen and dumps heat into the alley.',
  controls:(o,d)=>d.dckv?'Sensors in the hood feel heat and smoke. When the line goes quiet, the controller slows the exhaust fan and the makeup fan together.':'A wall switch turns the exhaust fan on and off. Nothing slows it down at 3 p.m.',
  power:()=>'Electricity runs the fans and the walk-in cooler. Gas runs the cooking line and heats the makeup air.'},
 now:(o,d)=>[['Exhaust',n0(o.air.q)+' cfm'],['Makeup air',n0(o.mua*(o.flow||1))+' cfm at '+F(o.mTemp)],['Kitchen air',F(o.inlet)],['Kitchen pressure',dp3(o.dp)+' in. below dining'],[o.coolMua>0?'Cooling the makeup air':'Heating the makeup air',n0((o.coolMua>0?o.coolMua:o.heatMua)/1000)+'k Btu/h'],['Electricity',n2(o.kw)+' kW']],
 parts:{
  hood:{name:(o,d)=>({wall:'Wall canopy hood',island:'Island canopy hood',back:'Backshelf hood'})[d.hood],what:(o,d)=>`A steel box over the cooking line. Fans pull hot air, smoke and grease into it, and filters catch the grease. The IMC asks for ${K.req(d)===null?'no rate at all':K.req(d)+' cfm for each foot'} over ${d.duty==='xheavy'?'extra-heavy':d.duty} duty with a ${HOOD[d.hood]}. California\u2019s mechanical code lists the same rates for these hoods.`,read:(o,d)=>['Smoke reaching the room',o.spill<.02?'None':n0(o.spill*100)+'%'],link:learn('airflow','Airflow and static pressure')},
  fan:{name:()=>'Exhaust fan',what:()=>'It sits on the roof and blows grease-laden air up and away. It is an upblast fan, built so grease cannot reach the motor. A broken belt or a plugged filter and the hood stops pulling.',read:(o,d)=>['Moving',n0(o.air.q)+' cfm'],link:learn('airflow','Airflow and static pressure')},
  duct:{name:()=>'Grease duct',what:(o,d)=>`The sheet-metal duct from the hood to the roof. Grease builds up inside and a flare-up in the hood can reach it. NFPA 96 says how often to inspect it: monthly for solid fuel, every 3 months for high-volume cooking such as charbroiling, wok or 24-hour kitchens, every 6 months for moderate volume, and once a year only for low-volume places like churches and seasonal kitchens. If the inspection finds too much grease, clean it then. This kitchen gets an inspection ${{month:'every month',quarter:'every 3 months',half:'every 6 months',year:'once a year'}[d.clean]}.`,read:(o,d)=>['Inspection',K.MONTHS[d.clean]<=K.NEED[d.duty]?'On schedule':'Overdue'],link:learn('filters','Filters and indoor air')},
  mua:{name:(o,d)=>d.temper==='none'?'Makeup air unit, no heat':d.temper==='heat'?'Makeup air unit, heated':'Makeup air unit, heated and cooled',what:(o,d)=>'Every cubic foot the hood pulls out has to come back in. This unit brings it in from outside and warms or cools it first. Raw winter air lands on the cooks like a draft.',read:(o,d)=>['Air leaving the unit',F(o.mTemp)],link:learn('heating','Furnaces and heat pumps')},
  supp:{name:()=>'Fire suppression',what:(o,d)=>d.supp?'A tank of wet chemical with nozzles aimed at the fryers, griddle and duct. Heat melts a link, the nozzles open and the gas shuts off. It is listed to UL 300.':'No fire suppression is installed here. NFPA 96 requires a system listed to UL 300 over every grease appliance.',read:(o,d)=>['System',d.supp?'Installed':'Missing'],link:learn('lab-safety','Shop safety')},
  dckv:{name:(o,d)=>d.dckv?'Demand control':'Wall switch',what:(o,d)=>d.dckv?'Sensors read hood temperature and smoke. A drive slows the exhaust fan and the makeup fan when the line is quiet. Over 5,000 cfm the energy code asks for a way like this to cut waste.':'A plain switch. The exhaust fan runs at full speed from open to close. Over 5,000 cfm the energy code asks for demand control, transfer air or heat recovery.',read:(o,d)=>['Fan speed',n0((o.flow||1)*100)+'%'],link:learn('electricity','24-volt controls')},
  door:{name:()=>'Kitchen door',what:()=>'Air that is not brought in on purpose squeezes in through doors and cracks. If the kitchen gets too far below the dining room, the door is hard to open and the hood loses its grip.',read:(o,d)=>['Pressure',dp3(o.dp)+' in. below'],link:learn('airflow','Airflow and static pressure')},
  line:{name:()=>'Cooking line',what:(o,d)=>`${{light:'Ovens, steamers and a kettle.',medium:'Fryers, a range and a griddle.',heavy:'Fryers, a range, a griddle and a charbroiler.',xheavy:'A wood-fired grill and charcoal broilers. Solid fuel is the extra-heavy duty in the code.'}[d.duty]} Open flame and hot oil make the heat, smoke and grease the hood has to catch.`,read:(o,d)=>['Heat to the room',n0(K.gain(d)/1000)+'k Btu/h'],link:learn('loads','Heat loads')},
  walkin:{name:()=>'Walk-in cooler',what:()=>'A cold room for food, 35°F inside. Its condensing unit stands outside, so its heat does not add to the kitchen.',read:()=>['Inside','35°F'],link:learn('walk-ins','Refrigerators, freezers and walk-ins')},
  dish:{name:()=>'Dish machine',what:()=>'It rinses with 180°F water and puts steam into the room. It drains through a grease trap.',read:()=>['Hot water','Running'],link:learn('heat','Heat')},
  panel:{name:()=>'Electric panel',what:()=>'Breakers for the exhaust fan, the makeup air unit, the walk-in and the controls. Gas comes in on its own pipe at the meter.',read:(o)=>['Fans and cooler',n2(o.kw)+' kW'],link:learn('electricity','Electricity')}}
};

/* ---------- service calls ---------- */
const CALLS={design:M.GOOD_kitchen,list:[
 {id:'belt',T:95,say:'“Smoke is rolling out from under the hood at the lunch rush.”',part:'fan',layer:'air',
  rows:[['Air through the hood','6,400 cfm','1,900 cfm'],['Fan motor','9 amps','4 amps'],['Fan wheel','1,050 rpm','0 rpm'],['Filters','Clean','Clean']],
  pick:['The grease filters are plugged','The exhaust fan belt broke','The makeup air is too cold','The hood is too small'],right:1,
  why:'The motor spins with almost no load and the wheel is not turning, so the belt is gone. Plugged filters would slow the air but the wheel would still turn. Shut the cooking line down, lock out the fan, then replace the belt.',fx:o=>({...o,air:{q:1900},spill:.85,on:4,inlet:86,room:86})},
 {id:'mua',T:25,say:'“The back door is hard to open, and the cooks say the hood isn’t pulling.”',part:'mua',layer:'air',
  rows:[['Exhaust air','6,400 cfm','6,400 cfm'],['Makeup air','5,760 cfm','0 cfm'],['Kitchen below dining','0.005 in.','0.110 in.'],['Makeup fan motor','7 amps','0 amps']],
  pick:['The exhaust fan is too big','The makeup air unit tripped off','The door closer is bad','The filters are plugged'],right:1,
  why:'The hood is pulling its full 6,400 cfm, so the filters and the fan are fine. Nothing is bringing air back, so the kitchen sucks itself down against the door and the hood loses grip. The makeup fan draws no current. Shut the cooking line and the exhaust fan down first, because a kitchen this far below the rooms around it can pull burned gas back down a vent. Then lock out the makeup fan and check its breaker and the airflow switch.',fx:o=>({...o,mua:0,transfer:o.cfm,dp:.11,spill:.4,on:2,mTemp:25,inlet:66,room:66,heatMua:0})},
 {id:'sensor',T:95,say:'“The hood roars at full speed all day. Nobody has touched it.”',part:'dckv',layer:'controls',
  rows:[['Fan speed, line idle','45%','100%'],['Hood temperature reading','88°F','Open circuit'],['Smoke sensor','Clear','Alarm all day'],['Controller output','Following the line','Held at full']],
  pick:['The hood sensor wire is cut','The fan motor is the wrong size','The duct needs cleaning','The makeup air is too warm'],right:0,
  why:'An open circuit on the temperature probe is a broken wire or probe. When a controller cannot trust its sensors, it holds the fans at full speed. That is the safe failure. It wastes energy, so it gets fixed. Shut the cooking line down, lock out the fan and its controls and prove them dead. Then find the break and reconnect it.',fx:o=>({...o,flow:1,air:{q:o.cfm},kw:o.kw*1.6})}]};

/* ---------- the drawing ---------- */
const W=60,D=50,H=12,LIFT=26,KZ=5,fr=(()=>{const c=new Map();return(w0,d0,w1,d1,h)=>{const k=[w0,d0,w1,d1,h].join();let g=c.get(k);if(!g){g=new T.BoxGeometry(1,1,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const up=p.getY(i)>0;p.setXYZ(i,p.getX(i)*(up?w1:w0),p.getY(i)*h+h/2,p.getZ(i)*(up?d1:d0))}g.computeVertexNormals();c.set(k,g)}return g}})();
/** Where the hood, its riser and the cooking line stand for each hood type. */
const lay=d=>d.hood==='island'?{zc:15.5,zh:15.5,dh:7,yh:6.8,hh:2.8,zr:15.5}:d.hood==='back'?{zc:23.3,zh:23.7,dh:2.6,yh:4.9,hh:1.3,zr:24.2}:{zc:23.4,zh:22.75,dh:4.5,yh:6.5,hh:2.6,zr:23};
const SHIRT=['#f4f7f9','#f4f7f9','#f4f7f9','#59c3e8','#ff9d6b','#f2c84b','#7fd08b','#d987b8','#6f8fe0','#ef6f5e'].map(c=>new T.Color(c));
const crowd=(g,list)=>{const o=many(g,FOLK,mat('people','#ffffff',{move:'folk',emissive:'#ff9a5c',emissiveIntensity:.06,roughness:.75}),list);list.forEach((p,i)=>o.setColorAt(i,SHIRT[p.col!==undefined?p.col:i%SHIRT.length]));return o};
function kitchenBuild(b){
 const s=b.fixed,q=kit(s,'shell'),pave=mat('town','#1d2f3b',{roughness:.95});
 // Floor, front lot, and the wall between the dining room and the kitchen.
 q.box(0,-1,0,W+2,1,D+2,C.slab,.3);q.box(0,0,-(D/2-KZ)/2-KZ/2+1.4,W,.05,D/2+KZ-KZ-.5,'#2f4655');q.box(0,0,(KZ+D/2)/2,W,.05,D/2-KZ,'#4a3d3a');
 const lot=kit(s,'town');lot.box(0,-1.3,-36,100,.34,17,pave);lot.box(0,-1.28,-26.3,6,.34,2,'#2a3d49');
 for(let i=0;i<=10;i++)lot.box(-46+i*9.2,-.98,-36,.35,.06,15,'#8fa5b1');
 SystemFX.parked(s,[-41.4,-32.2,-23,23,32.2,41.4].map((x,i)=>[x,-36+(i%2?.8:-.5),1]));
 trees(s,[[-48,-1,-12,1,.8,.9,.8],[48,-1,-6,3,.9,1,.9],[-52,-1,22,2,.75,.85,.75],[50,-1,30,5,.85,.95,.85]]);
 const wl=(x0,x1,h=5)=>q.box((x0+x1)/2,0,KZ,x1-x0,h,.5,C.wallIn,.2);wl(-30,-24);wl(-20,8);wl(13,30);q.box(10.5,0,KZ,5,3,.5,C.wallIn,.2);q.box(10.5,3,KZ,5.4,.25,1.4,'#b8c6cd',.3);   // the door, and the pass-through
 const plain=(x,z,w,d,h=3,c='#9aa9b2')=>q.box(x,0,z,w,h,d,c,.35);
 // Dining room: tables, chairs, a host stand.
 const tops=[],chairs=[];for(const z of [-17,-9,-1])for(const x of [-22,-8,8,22]){tops.push([x,2.4,z,0,3,.2,3]);q.cyl(x,0,z,.35,2.4,'#5b4a3a');for(const [cx,cz] of [[-2.1,0],[2.1,0],[0,-2.1],[0,2.1]])chairs.push([x+cx,1.3,z+cz,0,1.5,.2,1.5],[x+cx*1.25,2.2,z+cz*1.25,0,cx?.2:1.5,1.6,cz?.2:1.5])}
 many(s,geo('BoxGeometry',1,1,1),mat('shell','#a58a68'),tops);many(s,geo('BoxGeometry',1,1,1),mat('shell','#6f8894'),chairs);plain(-3,-22.5,2.6,1.4,3.2,C.wood);
 // The kitchen's fixed furniture: walk-in cooler, prep tables, dish machine, water heater.
 q.box(-24,0,19.8,10.4,8,10.4,'#dfe9ee',.3);q.box(-18.75,.2,17,.12,6.4,3,'#aebcc4',.35);q.box(-18.6,3,15.8,.2,.5,.2,'#5f7380');
 plain(-8,12,9,2.6,3,'#b4c3cb');plain(6,11,9,2.6,3,'#b4c3cb');plain(-11,16,2.4,5,3,'#b4c3cb');
 q.box(24,0,16,7,3.2,3.6,'#b4c3cb',.4);q.box(24,3.2,16,6.6,2.4,3.2,'#8ea5b1',.4);q.cyl(27.4,0,23.4,1.1,4.6,'#c9d3d9');q.box(27.4,4.6,23.4,2.4,.15,2.4,'#7d8e96');
 // People: cooks on the line, a server at the pass, diners at the tables.
const diners=[[-22,1.9,-15],[-8,1.9,-7],[8,1.9,-8],[22,1.9,-1],[-22,1.9,.8],[8,1.9,-16.3],[-7,1.9,-17]].map((p,i)=>Object.assign([p[0],p[1],p[2],0,1.15,1.15,1.15],{col:3+i%7}));
 crowd(s,diners);
 shell(b,b.root,{w:W,d:D,h:H,win:[{side:0,at:[-21,-7,7,21],w:9,sill:1.5,head:9},{side:1,at:[-12,2],w:6,head:9},{side:2,at:[24],w:4,sill:0,head:7},{side:3,at:[-12,2],w:6,head:9}]});
 bake(s);
 // The roof comes off in one piece.
 const R=kit(b.roof,'deck'),lip=mat('deck','#8197a6',{opacity:.5});R.box(0,0,0,W+2,.7,D+2,mat('deck','#3b5362',{opacity:.6,depthWrite:false}),.7);for(const z of [-1,1]){R.box(0,.7,z*(D/2+.7),W+2,2,.5,lip);R.box(z*(W/2+.7),.7,0,.5,2,D+2,lip)}bake(b.roof);
 b.top=new T.Group();b.rise=new T.Group();b.root.add(b.top,b.rise);
 const roofY=()=>H+b.open*LIFT,rt=y=>()=>roofY()+y;
 b.level=()=>{
  b.roof.position.y=b.top.position.y=roofY();b.rise.visible=b.open>.02;
  for(const r of b.rise.children){const u=r.userData;if(!u.to)continue;const top=u.to();r.scale.y=Math.max(.01,top-u.from);r.position.y=(u.from+top)/2}
 };

 b.make=(d,o)=>{
  const v=b.vars,tp=b.top;empty(tp);empty(b.rise);
  const e=kit(v,'equip'),a=kit(v,'air'),w=kit(v,'water'),rf=kit(v,'refrig'),ct=kit(v,'controls'),p=kit(v,'power'),h=kit(v,'heat'),g=lay(d),cold=o.mTemp<COLDLIM,sup=SUP(),ret=RET();
  const duty=d.duty,sc=cold?C.cold:C.warm,heating=o.mode==='heat'&&d.temper!=='none',xs=[-6,-2,2,6];
  const rise=(x,z,shape,m,from,to,line)=>{const q=new T.Group();q.add(new T.Mesh(shape,m));if(line)q.add(new T.LineSegments(new T.EdgesGeometry(shape),mat('air','#e6faff',{line:1,opacity:.5,depthWrite:false})));q.position.set(x,0,z);q.userData={from,to};b.rise.add(q)};
  const pipeUp=(x,z,r,m,from,to)=>rise(x,z,geo('CylinderGeometry',r,r,1,10),m,from,to);
  // Cooks on the line, and a server at the pass.
  crowd(v,[[-5,2.2,g.zc-3.4],[0,2.2,g.zc-3.4],[5.5,2.2,g.zc-3.4],[12.6,2.2,8.4]].map(p=>Object.assign([p[0],p[1],p[2],PI,1.6,1.6,1.6],{col:0})));
  // The cooking line, four feet to a section.
  const sections={xheavy:['broil','broil','griddle','broil'],heavy:['fryer','range','griddle','broil'],medium:['fryer','range','griddle','range'],light:['oven','oven','steam','kettle']}[duty],zc=g.zc,fl=glow('equip','#59a8ff','#3b8cff',2.4),hotp=glow('equip','#3a2a24','#ff6a2a',2.2),oil=glow('equip','#ffbd5a','#ff9a1f',.8);
  sections.forEach((kind,i)=>{
   const x=xs[i],cab='#9aa9b2';e.box(x,0,zc,3.9,3,3,cab,.4);
   if(kind==='fryer'){for(const q of [-1,1]){e.box(x+q*1,3,zc,1.6,.2,2.4,'#2b3a42');e.box(x+q*1,3.02,zc,1.3,.1,2.1,oil)}e.box(x,3,zc+1.3,3.8,1.4,.3,cab)}
   if(kind==='range'){for(const qx of [-1,1])for(const qz of [-.7,.7]){e.cyl(x+qx,3,zc+qz,.55,.15,'#222b31');e.box(x+qx,3.1,zc+qz,.7,.14,.7,fl)}e.cyl(x-1,3.2,zc-.7,.65,.9,'#b8c3c9');e.cyl(x+1,3.2,zc+.7,.55,.7,'#b8c3c9')}
   if(kind==='griddle'){e.box(x,3,zc,3.8,.25,2.7,'#59656d');e.box(x,3.26,zc,3.6,.04,2.5,hotp)}
   if(kind==='broil'){for(let j=0;j<7;j++)e.box(x-1.5+j*.5,3,zc,.12,.18,2.6,hotp);e.box(x,3.2,zc-1.45,3.8,.3,.12,cab)}
   if(kind==='oven'){e.box(x,.1,zc-1.52,3.2,2.4,.08,glow('equip','#2a3a44','#ff9a4d',.5));e.box(x,3,zc,3.6,.3,2.8,'#8ea5b1')}
   if(kind==='steam'){e.box(x,3,zc,3.4,2.2,2.6,'#b8c3c9',.4);e.box(x,5.2,zc,3.5,.2,2.7,'#8ea5b1')}
   if(kind==='kettle'){e.cyl(x,3,zc,1.5,2.2,'#b8c3c9');e.box(x,5.2,zc,3,.2,3,'#8ea5b1')}
  });
  h.box(0,3.2,zc,16,3,3,mat('heat','#ff7a3a',{opacity:.13,emissive:'#ff6a2a',emissiveIntensity:.6,depthWrite:false}));
  // The hood: a box over the line, a filter bank, and the riser up to the roof.
  const hm=mat('equip','#b9c8d1',{metalness:.5,roughness:.35}),top=g.yh+g.hh;
  e.put(fr(16,g.dh,d.hood==='back'?15:3.2,d.hood==='back'?1.8:g.dh>5?3.4:2.8,g.hh),hm,0,g.yh,g.zh);e.edge(fr(16,g.dh,d.hood==='back'?15:3.2,d.hood==='back'?1.8:g.dh>5?3.4:2.8,g.hh),0,g.yh,g.zh,.4);
  e.box(0,g.yh-.35,g.zh,16.2,.35,g.dh+.1,'#44545e',.3);for(let i=0;i<8;i++)e.box(-7+i*2,g.yh-.2,g.zh,.9,.2,g.dh-.4,'#68808c');
  const bad=K.MONTHS[d.clean]>K.NEED[duty]*2?'#7a5a2c':K.MONTHS[d.clean]>K.NEED[duty]?'#a38a58':'#a9bac3';
  const gm=mat('air',bad,{opacity:.62,roughness:.4,metalness:.3,depthWrite:false});
  rise(0,g.zr,geo('BoxGeometry',2.6,1,2.6),gm,top-.2,rt(.9),1);
  // Makeup air: a unit on the roof, a duct above the ceiling, and grilles near the hood.
  const mx=18,mz=12;
  a.duct([[mx,10.9,mz],[mx,10.9,16],[-9,10.9,16]],2.4,1.6,sup);for(const x of [-8,0,8]){a.box(x,10.1,16,2.6,.3,2.6,GRILLE,.4);a.box(x,10.3,16,1.4,.5,1.4,'#8ea0b5')}
  rise(mx,mz,geo('BoxGeometry',2.4,1,2.4),sup,10.9,rt(1.2),1);
  a.duct([[-22,10.9,16],[-22,10.9,9]],1.5,1.2,ret,.3);   // the dining room's air comes through the door; this is the return grille over it
  // Roof: exhaust fan and makeup unit.
  const tk=kit(tp,'equip');
  tk.box(0,.7,g.zr,4,1,4,C.mid);tk.cyl(0,1.7,g.zr,1.8,2.2,'#9fb4c0');E.fan(b,tp,0,3.95,g.zr,1.5,5,0);const sp=b.spin.at(-1);Object.defineProperty(sp,'rate',{get:()=>(b.o?b.o.air.q:o.air.q)/6400*4.5});tk.cyl(0,4.2,g.zr,.35,.7,'#6a828f');
  tk.box(mx,.7,mz,9,.8,5,C.mid);tk.box(mx,1.5,mz,9,4.2,5,'#8ea5b1',.5);tk.box(mx+5.3,1.9,mz,1.6,3.4,4.2,'#6a828f',.4);for(let i=0;i<5;i++)tk.box(mx+6.14,2.3+i*.55,mz,.08,.18,3.8,'#2b3d48');
  tk.cyl(mx-2.5,5.7,mz+1,.4,2.2,'#c9a890');if(d.temper!=='none')tk.box(mx-1,2.4,mz-2.55,3.4,1.8,.08,glow('equip','#3a2a24','#ff6a2a',heating?2.2:.05));
  if(d.temper==='both')tk.box(mx-1,4,mz-2.55,3.4,.8,.08,glow('equip','#2a3a44','#3fc6ff',o.coolMua>0?2.2:.1));
  if(d.dckv)tk.box(3.8,.7,g.zr,1.8,2.6,1.1,SIG());
  const pk=kit(tp,'power');pk.pipe([[31.6,1.7,21],[31.6,1.7,mz],[mx+4.5,1.7,mz]],.28,'#ffb347',1);
  // Gas comes in at the meter and runs along the wall to the line and up to the makeup air unit.
  p.box(31.2,1.6,21.6,1,2.6,1.8,'#c9a24a',.4);p.pipe([[30.7,2.2,21.6],[28,2.2,23.6],[7.5,2.2,24],[7.5,2.5,24]],.28,'#ffb347',1);pipeUp(31.6,21,.28,mat('power','#ffb347'),2.2,rt(1.7));
  // Electric: the panel, then up to the fans and out to the walk-in.
  p.box(29.2,0,8,.8,5.4,3,'#9aa9b2',.5);p.box(28.7,1.2,8,.1,.6,1.2,glow('power',C.pow,C.pow,1.1));
  const pf=[[29,6.6,8],[29,11.4,8],[mx-1.6,11.4,8],[mx-1.6,11.4,mz-2]],pf2=[[mx-1.6,11.4,8],[1.6,11.4,8],[1.6,11.4,g.zr-.6]];
  p.pipe(pf,.2,C.pow,.8);p.pipe(pf2,.2,C.pow,.8);pipeUp(mx-1.6,mz-2,.2,mat('power',C.pow),11.4,rt(1.2));pipeUp(1.6,g.zr-.6,.2,mat('power',C.pow),11.4,rt(1.2));
  // The walk-in's outdoor unit, behind the back wall.
  E.condenser(b,v,-24,30.2,.9);const s1=[[-24.8,7,22],[-24.8,7,27.5],[-24.8,1.6,27.5],[-24.8,1.6,29.2]],s2=[[-23.4,7.4,22],[-23.4,7.4,27.1],[-23.4,1.2,27.1],[-23.4,1.2,29.2]];
  rf.pipe(s1,.2,C.suck,.8);rf.pipe(s2,.11,C.liq,.7);e.box(-24,8,19.8,3,.5,3,'#c9d3d9');
  // Water: cold in at the east wall, hot to the dish machine, a drain to the trap outside.
  const wh=[[31,2.6,12],[26.5,2.6,12],[26.5,2.6,20.5]],wd=[[27.4,5,23.4],[27.4,6,15.4],[25,6,15.4],[25,5.7,15.4]],dr=[[24,.4,16],[30.4,.4,16],[34,.4,16]];
  w.pipe(wh,.24,C.chs,.8);w.pipe([[28,2.6,22],[28,2.6,21]],.24,C.chs,.5);w.pipe(wd,.2,C.hot,.7);w.pipe(dr,.3,'#6a7f8a',1);w.box(34,-.9,16,5,1.4,4,'#4d6472',.3);w.box(34,.5,16,5.1,.12,4.1,'#8197a6');
  // Controls: sensors in the hood, a controller on the wall, wires to the fans. Or a switch, and one wire to the fan.
  const cw=[[11.5,5.8,24.3],[11.5,11.7,24.3],[-1.6,11.7,g.zr+.9]];
  ct.box(11.5,4.3,24.2,1.7,1.8,.5,d.dckv?SIG():'#7a8b94',.3);
  if(d.dckv){for(const x of [-5,5])ct.box(x,g.yh+.25,g.zh-(g.dh/2-.3),.7,.6,.7,SIG());for(const x of [-5,5])ct.pipe([[x,g.yh+.9,g.zh-(g.dh/2-.3)],[x,top+.8,g.zh],[11.5,top+.8,24.2],[11.5,5.9,24.2]],.07,C.sig,.4);
   ct.pipe([[11.5,6.2,24.2],[11.5,11.7,24.2],[mx-3,11.7,24.2],[mx-3,11.7,mz+2]],.08,C.sig,.4);pipeUp(mx-3,mz+2,.08,mat('controls',C.sig),11.7,rt(1.2))}
  ct.pipe([[11.5,6.2,24.2],[11.5,11.9,24.2],[-1.6,11.9,g.zr+.9]],.08,C.sig,.4);pipeUp(-1.6,g.zr+.9,.08,mat('controls',C.sig),11.9,rt(1.5));
  // Fire suppression: a red tank, a pipe along the hood, nozzles aimed at the line, and a pull station by the door.
  const red=glow('equip','#ff8a7a','#ff3a2a',1.2);e.box(-13,0,24,1.6,.4,.8,'#7a8b94',.3);
  if(d.supp){e.cyl(-13,.4,24,.7,4.2,red);e.pipe([[-13,4.6,24],[-13,top+.3,24],[-9.5,g.yh+.1,g.zh-(g.dh/2-.15)],[9.5,g.yh+.1,g.zh-(g.dh/2-.15)]],.12,'#d5463a',.5);for(const x of xs)e.cyl(x,g.yh-.4,g.zh-(g.dh/2-.3),.2,.5,'#d5463a',.05,8);e.box(-21.7,3.6,6.2,.8,1.1,.5,red)}else e.box(-13,0,24,1.6,5,.3,'#7a8b94',.2);
  // The hood's smoke, and the smoke that gets away when the hood is not pulling.
  const puffs=xs.map(x=>[x,3.4,zc,2.4,7,5,.35]),leak=clamp(o.on/5,0,1);bake(v);
  v.add(vapor('air',puffs,16));if(leak>.04)v.add(vapor('air',[[-4,g.yh-.3,g.zh-g.dh/2,6,8,4,leak],[4,g.yh-.3,g.zh-g.dh/2,6,8,4,leak]],26));
  bake(tp);

  // ---- flows ----
  const af=x=>()=>x*clamp(b.live.air/6400,.12,1.4),fl2=()=>b.o||o;
  for(const x of xs)b.flow('air',()=>[[x,3.8,zc],[x,top-.5,g.zh],[x*.3,top+.5,g.zr],[0,top+1.5,g.zr],[0,roofY()+5,g.zr]],{c:HEATED,n:12,size:.7,wide:.5,v:af(14)});
  b.flow('air',()=>[[0,roofY()+4.5,g.zr],[0,roofY()+14,g.zr]],{c:HEATED,n:12,size:.9,spread:[1.2,.5,1.2],v:af(9)});
  for(const x of [-8,0,8])b.flow('air',()=>[[mx+8,roofY()+3.2,mz],[mx,roofY()+3.2,mz],[mx,10.9,mz],[mx,10.9,16],[x,10.9,16],[x,9.4,16],[x*.9,6.5,18.4]],{c:sc,n:14,size:.62,wide:.5,v:()=>clamp((fl2().mua||0)*(fl2().flow||1)/5800,0,1.4)*9});
  b.flow('air',[[-22,3.2,-6],[-22,3.4,5],[-19,3.8,11],[-9,4.2,17]],{c:C.back,n:10,size:.6,wide:.7,v:()=>clamp((fl2().transfer||0)*(fl2().flow||1)/3200+(fl2().dp>.015?.4:.1),0,1.6)*8});
  b.flow('air',[[-24,4.5,32.4],[-24,11,32.4]],{c:HEATED,n:12,size:.6,spread:[1,.3,1],v:()=>6});
  b.flow('refrig',s1,{c:C.suck,n:9,pipe:.2,bend:.8,v:()=>7});b.flow('refrig',[...s2].reverse(),{c:C.liq,n:9,pipe:.11,bend:.7,v:()=>7});
  b.flow('water',wh,{c:'#8fb6ff',n:6,pipe:.24,bend:.8,v:()=>5});b.flow('water',wd,{c:C.hot,n:6,pipe:.2,bend:.7,v:()=>5});b.flow('water',dr,{c:'#9aa9b2',n:7,pipe:.3,bend:1,v:()=>4});
  b.flow('power',pf,{c:PALE,n:7,pipe:.2,bend:.8,v:()=>16});b.flow('power',pf2,{c:PALE,n:7,pipe:.2,bend:.8,v:()=>16});
  b.flow('power',[[30.7,2.2,21.6],[28,2.2,23.6],[7.5,2.2,24],[7.5,2.5,24]],{c:'#ffd7a0',n:8,pipe:.28,bend:.8,v:()=>9});
  b.flow('controls',cw,{c:C.sig,n:5,pipe:.1,bend:.6,v:()=>(fl2().flow||1)*14+4});
  if(d.dckv)for(const x of [-5,5])b.flow('controls',[[x,top+.8,g.zh],[11.5,top+.8,24.2],[11.5,5.9,24.2]],{c:C.sig,n:4,pipe:.1,bend:.6,v:()=>12});
  // ---- heat arrows ----
  const gn=K.gain(d),conv=(gn-8000)/.3*.7,tot=gn+conv,ar=(q,k)=>clamp(Math.sqrt(q/tot)*k,1.4,6);
  for(const x of xs)b.arrow([x,4.7,zc],[0,1,0],ar(conv/4,16),true,'#ff9a4d');
  for(const x of [-5,0,5])b.arrow([x,4.2,zc-2.6],[0,0,-1],ar((gn-8000)/3,16),true,'#ff6b3d');
  b.arrow([0,rt(8),g.zr],[0,1,0],clamp(Math.sqrt(1.08*o.cfm*Math.max(5,o.inlet-o.T)/tot/6)*6,2,8),true,'#ff9a4d');
 };
 b.o=null;
 const hz=()=>lay(b.d||{hood:'wall'}),top=()=>{const g=hz();return g.yh+g.hh};
 b.pins=[['hood',()=>[0,hz().yh+1,hz().zh-hz().dh/2],'equip air heat'],['line',()=>[-9.5,3.6,hz().zc],'heat equip'],['duct',()=>[0,top()+3.2,hz().zr],'air'],['fan',()=>[0,H+b.open*LIFT+6,hz().zr],'equip air'],
  ['mua',()=>[18,H+b.open*LIFT+6.6,12],'equip air'],['door',()=>[-22,4.8,KZ],'air'],['dckv',()=>[11.5,6.8,24],'controls'],['supp',()=>[-13,5.6,24],'equip controls'],
  ['walkin',()=>[-24,8.6,19.8],'equip refrig'],['dish',()=>[24,5.8,16],'water'],['panel',()=>[29.2,6,8],'power']]
}
X.B.kitchen=kitchen;X.CALLS.kitchen=CALLS;X.ROWS.kitchen=['Fryers, griddles and open flames','Air up the hood and back in as makeup air','Smoke fills the room and the cooks go home'];
SystemBuildings.list.push({key:'kitchen',build:kitchenBuild,at:[-20,300],box:[-48,48,-1,36,-40,36],yaw:PI-.5,tilt:.6});
})();
