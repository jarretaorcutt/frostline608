/* Rig gear for a whole training lab, part 1: the kit, the labels and the small things every bench has.

   A lab holds fifty machines at once, so these are lighter than the close-up machines in this folder. Each one comes back
   as a short list of joined shapes, one for each material and color, ready to be drawn in a batch:

   Rig.Lab.list('station',{hood:'yes'})     [{skin,rest,color,geo,fine,spin}], sizes in feet, front toward +z, standing on y 0
   Rig.Lab.make.station=(k,o)=>{...}        a recipe. `k` has the same shape helpers as Rig.gear and works in inches
   Rig.Lab.ports.station=o=>[...]           where ducts, vents and power come down from the ceiling, in inches

   k.fine(...)   small detail that is left out when the camera is far away
   k.spin(name,[x,y,z],axis)   a piece that turns, such as a fan or an arm                                             */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,Lab=Rig.Lab=Rig.Lab||{};
const make=Lab.make={},ports=Lab.ports={},prints=Lab.prints={};

/* ---------- one sheet that holds every printed label ---------- */
const SHEET=2048,PAD=6,CELL=8,spots=new Map(),used=new Uint16Array(SHEET/CELL);let sheet=null;// `used` is how far down each 8-pixel column is filled.
/** A label is {px:[w,h],draw(g,w,h)}. It is drawn the first time something asks for it. */
function place(name){
 if(spots.has(name))return spots.get(name);const p=prints[name];if(!p)throw Error('No label called '+name);const [w,h]=p.px;
 // Each label goes as high up the sheet as it will fit.
 const n=Math.ceil((w+PAD)/CELL);let at=0,top=1e9;for(let i=0;i+n<=used.length;i++){let t=0;for(let j=i;j<i+n;j++)t=Math.max(t,used[j]);if(t<top){top=t;at=i}}
 const x=at*CELL+PAD/2,y=top+PAD/2;if(y+h+PAD/2>SHEET)throw Error('The label sheet is full');used.fill(top+h+PAD,at,at+n);
 const s={x,y,w,h,u0:x/SHEET,u1:(x+w)/SHEET,v0:1-(y+h)/SHEET,v1:1-y/SHEET};spots.set(name,s);paint(name,s);return s}
Lab.room=()=>1-Math.max(...used)/SHEET;// how much of the sheet is still free
function canvas(){
 if(sheet)return sheet;const c=document.createElement('canvas');c.width=c.height=SHEET;const g=c.getContext('2d');if(!g)return sheet={g:null,tex:null};
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;sheet={g,tex};document.fonts?.ready?.then(()=>{for(const [n,s] of spots)paint(n,s)});return sheet}
function paint(name,s){const {g,tex}=canvas();if(!g)return;g.save();g.beginPath();g.rect(s.x,s.y,s.w,s.h);g.clip();g.translate(s.x,s.y);g.textBaseline='alphabetic';g.textAlign='left';prints[name].draw(g,s.w,s.h);g.restore();tex.needsUpdate=true}
Lab.sheet=()=>canvas().tex;
/** Lettering for the labels. */
const say=(g,t,x,y,px,o={})=>{g.font=`${o.w||800} ${px}px ${o.f||'Inter,Arial,sans-serif'}`;g.textAlign=o.a||'left';if(o.c)g.fillStyle=o.c;g.fillText(t,x,y,o.max)};
const plain=(c,ink)=>(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);if(ink){g.strokeStyle=ink;g.lineWidth=Math.max(3,w*.012);g.strokeRect(w*.02,w*.02,w-w*.04,h-w*.04)}};
Object.assign(Lab,{say,plain});

/* ---------- shapes that cost little ---------- */
const kept=new Map(),once=(k,f)=>{if(!kept.has(k))kept.set(k,f());return kept.get(k)};
const slab=(w,h,d)=>once(['s',w,h,d].join(),()=>new T.BoxGeometry(w,h,d)),rod=(r,h,n,r2)=>once(['r',r,h,n,r2].join(),()=>new T.CylinderGeometry(r2??r,r,h,n));
const TURN={x:[0,0,-PI/2],y:[0,0,0],z:[PI/2,0,0],'-x':[0,0,PI/2],'-y':[PI,0,0],'-z':[-PI/2,0,0]};
const quad=(w,h,s)=>{const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,s.u0+u.getX(i)*(s.u1-s.u0),s.v0+u.getY(i)*(s.v1-s.v0));return g};
const wrapped=(r,h,arc,s)=>{const g=new T.CylinderGeometry(r,r,h,Math.max(6,Math.round(arc*5)),1,true,-arc/2,arc),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,s.u0+u.getX(i)*(s.u1-s.u0),s.v0+u.getY(i)*(s.v1-s.v0));return g};
const E3=new T.Euler,Q=new T.Quaternion,one=V(1,1,1);
function kit(list,at=new T.Matrix4(),mark={}){
 const push=(geo,skin,x=0,y=0,z=0,rot,scale)=>{
  const [name,o]=Array.isArray(skin)?skin:[skin],{color,...rest}=typeof o==='string'?{color:o}:o||{},r=typeof rot==='string'?TURN[rot]:rot||[0,0,0];
  const m=new T.Matrix4().compose(V(x,y,z),Q.setFromEuler(E3.set(...r)).clone(),scale?V(...scale):one).premultiply(at);
  list.push({geo,name,rest,color:color||(Rig.skins[name]||{}).color||'#ffffff',m,...mark})};
 const k={add:push,
  /** Rounded box. */
  box:(s,w,h,d,x,y,z,o={})=>push(form.box(w,h,d,o.r??Math.min(.35,Math.min(w,h,d)*.22),o.s||1),s,x,y,z,o.rot),
  /** Sharp box, twelve triangles, for small or hidden things. */
  bit:(s,w,h,d,x,y,z,rot)=>push(slab(w,h,d),s,x,y,z,rot),
  cyl:(s,r,h,x,y,z,o={})=>push(form.cyl(r,h,{seg:o.seg||(r>5?28:r>1.6?18:12),steps:o.steps||2,bevel:o.bevel,r2:o.r2}),s,x,y,z,o.axis||o.rot),
  rod:(s,r,h,x,y,z,o={})=>push(rod(r,h,o.seg||(r>2?16:r>.7?10:7),o.r2),s,x,y,z,o.axis||o.rot),
  lathe:(s,p,x,y,z,o={})=>push(form.lathe(p,{seg:o.seg||22,steps:o.steps||2,from:o.from,arc:o.arc}),s,x,y,z,o.axis||o.rot),
  tube:(s,p,r,o={})=>push(form.tube(p,r,{seg:o.seg||8,steps:o.steps||4,bend:o.bend??1.5,caps:o.caps}),s),
  wire:(s,p,r=.2,o={})=>push(form.tube(p,r,{soft:true,seg:o.seg||6,steps:o.steps||Math.max(10,p.length*5)}),s),
  plate:(s,p,d,x,y,z,o={})=>push(form.plate(p,d,{bevel:o.bevel??.06,steps:o.steps||3,segs:1,curve:o.curve||10,holes:o.holes}),s,x,y,z,o.axis||o.rot),
  ring:(s,R,r,x,y,z,o={})=>push(once(['t',R,r,o.seg,o.thin].join(),()=>new T.TorusGeometry(R,r,o.thin||6,o.seg||28).rotateX(PI/2)),s,x,y,z,o.axis||o.rot),
  ball:(s,r,x,y,z,o={})=>push(once(['o',r,o.seg].join(),()=>new T.SphereGeometry(r,o.seg||14,Math.round((o.seg||14)*.6))),s,x,y,z,o.rot,o.scale),
  /** A printed label, facing +z unless it is turned. */
  print:(name,w,h,x,y,z,rot)=>push(quad(w,h,place(name)),'@print',x,y,z,rot),
  /** A label that wraps a cylinder of radius r. */
  wrap:(name,r,h,x,y,z,arc=2.2,rot)=>push(wrapped(r,h,arc,place(name)),'@print',x,y,z,rot),
  /** A lamp or a screen. `power` is how far past white it shines. */
  lamp:(color,w,h,d,x,y,z,power=1.6,rot)=>push(slab(w,h,d),['@glow',{color,power}],x,y,z,rot),
  at:(x=0,y=0,z=0,rot=[0,0,0],s=1)=>kit(list,at.clone().multiply(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(...rot)),V(s,s,s))),mark),
  spin:(name,p,axis='y',rate=12)=>kit(list,at.clone().multiply(new T.Matrix4().makeTranslation(...p)),{...mark,spin:{name,at:p,axis,rate}})};
 Object.defineProperty(k,'fine',{get:()=>kit(list,at,{...mark,fine:true})});return k}

/** Join a recipe into one shape for each material and color. */
const FT=new T.Matrix4().makeScale(1/12,1/12,1/12);
function join(build){
 const list=[],by=new Map;build(kit(list));
 for(const e of list){const key=[e.name,JSON.stringify(e.rest),e.color,e.fine?1:0,e.spin?e.spin.name:''].join('|');if(!by.has(key))by.set(key,{skin:e.name,rest:e.rest,color:e.color,fine:!!e.fine,spin:e.spin||null,list:[]});
  let m=FT.clone();if(e.spin)m.multiply(new T.Matrix4().makeTranslation(-e.spin.at[0],-e.spin.at[1],-e.spin.at[2]));by.get(key).list.push([e.geo,m.multiply(e.m)])}
 return[...by.values()].map(({list,...r})=>({...r,geo:form.merge(list)}))}
const done=new Map;
/** The shapes for a piece. `o` holds the chosen options. Made once for each set of options. */
Lab.list=(type,o={})=>{const key=type+JSON.stringify(o);if(!done.has(key)){if(!make[type])throw Error('No recipe for '+type);done.set(key,join(k=>make[type](k,o)))}return done.get(key)};
Lab.join=join;

/* ---------- colors the whole room shares ---------- */
const C=Lab.colors={navy:'#1c3d52',ink:'#16212a',cyan:'#1fa9c4',maple:'#c0915c',yellow:'#f0b01c',red:'#cf3527',green:'#1d8a50',cream:'#e9e5d8',grey:'#9aa5ab',pale:'#d5dadb',blue:'#2468b4'};
/** Brushed stainless. A mirror finish goes black indoors, and one finish for the whole lab means one batch. */
const SS=Lab.SS=['stainless',{metal:.62,rough:.46}];

/* ---------- small things found on every bench ---------- */
const bits=Lab.bits={
 /** A square steel leg with a leveling foot. */
 leg:(k,x,z,h,w=2,skin=['powder',C.navy])=>{k.bit(skin,w,h-1.4,w,x,h/2+.7,z);k.rod('steel',w*.62,.5,x,.25,z,{seg:10});k.rod('steel',.35,1.2,x,.9,z)},
 stool:(k,x,z,h=24)=>{const s=k.at(x,0,z);s.lathe(['rubber','#20262b'],[[0,h],[6.7,h,.7],[7,h-1.6],[0,h-1.7]],0,0,0,{seg:18});
  for(let i=0;i<4;i++){const f=i*PI/2+PI/4,c=Math.cos(f),d=Math.sin(f);s.tube(['powder','#5d6a73'],[[c*4.6,h-1.6,d*4.6],[c*7,.1,d*7]],.45,{seg:6})}s.ring(['powder','#5d6a73'],6.3,.3,0,h*.34,0,{thin:4,seg:16})},
 chair:(k,x,z,turn=0,color='#24566e')=>{const s=k.at(x,0,z,[0,turn,0]);s.box(['plastic',color],17,1,16,0,17.4,.4,{r:.45});s.box(['plastic',color],17,12,.9,0,26.5,-8.6,{r:.42,rot:[-.16,0,0]});
  for(const q of [-7.4,7.4]){s.tube(['steel',{rough:.4}],[[q,.2,7.6],[q*.96,17,6.6],[q*.96,17,-7],[q,.2,-9]],.42,{seg:6,bend:1.6,steps:3});s.tube(['steel',{rough:.4}],[[q*.96,16.8,-6.6],[q*.96,30,-9.4]],.42,{seg:6})}},
 /** Low and high side gauges on a manifold. Each hose runs to a point, or along a list of points. */
 manifold:(k,to)=>{k.box('brass',7.4,1.7,1.5,0,0,0,{r:.2});for(const [x,c] of [[-2,C.blue],[2,C.red]]){k.cyl('enamel',1.75,1.05,x,3,.1,{axis:'z',seg:22,bevel:.12});k.print(x<0?'gaugeLow':'gaugeHigh',3.1,3.1,x,3,.68);k.rod('brass',.3,1.2,x,1.2,.1);k.cyl(['plastic',c],.75,.9,x*2.12,0,0,{axis:'x',seg:10})}
  k.ring('steel',.8,.14,0,1.5,-.2,{axis:'z',seg:14});k.box(['plastic',C.ink],1.5,1.7,.6,0,.3,.6);
  const ends=to||[[-6,-15,3],[1,-17,4],[7,-14,3]];[C.blue,C.yellow,C.red].forEach((c,i)=>{const x=(i-1)*2.3,e=ends[i];k.wire(['rubber',{color:c,rough:.6}],[[x,-.8,.1],[x*1.15,-4.6,.9],...(Array.isArray(e[0])?e:[[(x+e[0])*.55,(e[1]-4)*.62,e[2]*.9],e])],.26,{steps:Array.isArray(e[0])?8+e.length*5:14});k.rod('brass',.34,.9,x,-1.1,.1)})},
 /** Soft copper as it comes from the box: a flat roll. */
 roll:(k,x,y,z,R=8,r=.32,rot)=>{const s=k.at(x,y,z,rot);for(let i=0;i<3;i++)s.ring('copper',R-i*(2*r+.05),r,0,r,0,{thin:5,seg:22});for(let i=0;i<2;i++)s.ring('copper',R-.6-i*(2*r+.05),r,0,r*2.8,0,{thin:4,seg:22})},
 toolbox:(k,x,y,z,turn=0,c=C.red)=>{const s=k.at(x,y,z,[0,turn,0]);s.box(['gloss',c],17,6,8,0,3,0,{r:.4});s.box(['gloss',c],17,2.6,8,0,7.4,0,{r:1.1});s.tube('steel',[[-3.5,8.6,0],[-3.5,10.2,0],[3.5,10.2,0],[3.5,8.6,0]],.3,{seg:6,bend:.6});for(const q of [-5,5])s.fine.box('steel',1.2,2,.4,q,6,4.05)},
 vise:(k,x,y,z,turn=0)=>{const s=k.at(x,y,z,[0,turn,0]),c=['castIron','#2d5878'];s.cyl(c,3.2,.9,0,.45,0,{seg:16});s.box(c,3.4,4,5,0,2.7,-.6,{r:.5});s.box(c,3.4,3.6,2.4,0,3.1,4.2,{r:.5});for(const q of [2,3])s.box('steel',4,1,.5,0,5,q,{r:.08});s.rod('steel',.5,5,0,2.6,7,{axis:'z'});s.rod('steel',.25,6.4,0,2.6,9,{axis:'x'})},
 /** A two-stage vacuum pump. */
 pump:(k,x,y,z,turn=0,c='#2a6fb5')=>{const s=k.at(x,y,z,[0,turn,0]);s.box(['rubber','#1b2024'],12.5,.7,5.4,0,.35,0);s.cyl(['paint',c],2.5,6.4,-2.6,3.6,0,{axis:'x',seg:18,bevel:.4});s.box(['paint',{color:'#3c454c'}],4.6,5,4.8,3.4,3.2,0,{r:.5});s.cyl('smoked',.8,.3,3.4,2.4,2.45,{axis:'z'});s.tube(['plastic',C.ink],[[-4.6,5.4,0],[-4.6,8,0],[4,8,0],[4,5.6,0]],.5,{seg:7,bend:1.4});s.rod('brass',.5,1.6,2.2,6.4,0);s.rod('brass',.36,1.4,4.6,6.2,0)},
 /** Refrigerant cylinder with its handle. New ones are all painted the same light green gray, and a flammable one has a red band at the top. */
 cylinder:(k,x,y,z,label='r410a',o={})=>{const s=k.at(x,y,z,[0,o.turn||0,0]),c=['paint',o.color||'#b4bbad'];s.lathe(c,[[0,13],[2.4,12.9],[4.7,11.4,2.4],[4.7,1,1.2],[3.6,.1,.6],[0,.1]],0,0,0,{seg:20,steps:3});s.lathe(c,[[3.1,12],[3.3,15.6,.3],[3.0,15.6,.2],[2.8,12]],0,0,0,{seg:20,from:.5,arc:PI*2-1});s.rod('brass',.55,2,0,13.8,0);s.cyl(['plastic',o.knob||'#2f6d43'],1.1,.6,0,15.1,0,{seg:10});s.wrap(label,4.76,5.2,0,6.2,0,2);if(label==='r32'||label==='r454b')s.lathe(['paint',C.red],[[2.4,12.96],[4.76,11.44,2.4],[4.76,9.4],[4.6,9.4]],0,0,0,{seg:20,steps:3})},
 /** 50 pound recovery cylinder: gray with a yellow top. */
 recovery:(k,x,y,z,turn=0)=>{const s=k.at(x,y,z,[0,turn,0]);s.lathe(['paint','#8f979b'],[[6,11.5],[6,1.2,1],[4.6,.2,.5],[0,.2]],0,0,0,{seg:24,steps:3});s.lathe(['paint',C.yellow],[[0,17],[2.6,16.8],[6.02,14.4,3],[6.02,11.4]],0,0,0,{seg:24,steps:4});s.lathe(['paint',C.yellow],[[4.4,15],[4.6,20,.3],[4.2,20,.2],[4,15]],0,0,0,{seg:20,from:.6,arc:PI*2-1.2});s.rod('brass',.7,2.2,0,17.8,0);for(const [q,c] of [[-1.5,C.blue],[1.5,C.red]]){s.rod('brass',.4,2,q*.8,18,0,{axis:'x'});s.cyl(['plastic',c],.9,.6,q*1.5,18,0,{axis:'x',seg:10})}s.wrap('recovery',6.06,6,0,6.6,0,1.9)},
 /** Tall high-pressure cylinder with its cap on. */
 bottle:(k,x,z,h,r,color,label,turn=0)=>{const s=k.at(x,0,z,[0,turn,0]),n=h-7;s.lathe(['paint',color],[[0,n+.5],[1.7,n],[2.2,n-1.6,1.4],[r,n-r*1.5,r*1.4],[r,.8,.8],[r-.6,.1],[0,.1]],0,0,0,{seg:22,steps:4});s.lathe('steel',[[0,h],[1.3,h-.1,.6],[1.9,h-1.4,.6],[1.9,n-.7],[2.3,n-1.1]],0,0,0,{seg:14});s.wrap(label,r+.05,r*1.7,0,n-r*2.6,0,1.9)},
 /** A red push button on a yellow box. Push it and the gas and power go off. */
 stop:(k,x,y,z)=>{const s=k.at(x,y,z);s.box(['gloss',C.yellow],4.2,5.6,2.4,0,0,0,{r:.35});s.cyl('steel',.9,.5,0,.4,1.35,{axis:'z'});s.lathe(['gloss',C.red],[[0,1],[1.35,.85,.4],[1.5,.2,.2],[0,.1]],0,.4,1.5,{axis:'z',seg:18});s.print('stop',3.6,1.5,0,-1.85,1.22)},
 outlet:(k,x,y,z,turn=0)=>{const s=k.at(x,y,z,[0,turn,0]);s.box(SS,2.9,4.5,.3,0,0,0,{r:.1});s.bit(['plastic','#e9e6dd'],1.4,2.9,.2,0,0,.12)}
};

/* ---------- printed labels ---------- */
const gauge=(name,color,max,mid)=>prints[name]={px:[192,192],draw(g,w){const c=w/2;g.fillStyle='#f6f7f5';g.beginPath();g.arc(c,c,c,0,7);g.fill();g.lineWidth=13;g.strokeStyle=color;g.beginPath();g.arc(c,c,c-16,Math.PI*.75,Math.PI*2.25);g.stroke();g.strokeStyle='#15191c';for(let i=0;i<=20;i++){const f=Math.PI*(.75+1.5*i/20),l=i%5?9:18;g.lineWidth=i%5?2:4;g.beginPath();g.moveTo(c+Math.cos(f)*(c-25),c+Math.sin(f)*(c-25));g.lineTo(c+Math.cos(f)*(c-25-l),c+Math.sin(f)*(c-25-l));g.stroke()}
 say(g,'0',34,150,20,{c:'#15191c'});say(g,max,w-34,150,20,{a:'right'});say(g,'psig',c,c+42,17,{a:'center',w:600});const f=Math.PI*(.75+1.5*mid);g.strokeStyle='#c22a1e';g.lineWidth=5;g.beginPath();g.moveTo(c-Math.cos(f)*14,c-Math.sin(f)*14);g.lineTo(c+Math.cos(f)*62,c+Math.sin(f)*62);g.stroke();g.fillStyle='#15191c';g.beginPath();g.arc(c,c,9,0,7);g.fill()}};
gauge('gaugeLow','#2468b4','500',.3);gauge('gaugeHigh','#cf3527','800',.46);
const tankLabel=(name,title,sub,band)=>prints[name]={px:[300,250],draw(g,w,h){g.fillStyle='#f4f5f1';g.fillRect(0,0,w,h);g.fillStyle=band;g.fillRect(0,0,w,20);g.fillRect(0,h-20,w,20);say(g,title,w/2,112,title.length>7?50:62,{c:'#14191d',a:'center',w:900,max:w-20});say(g,'REFRIGERANT',w/2,152,24,{a:'center'});say(g,sub,w/2,192,22,{a:'center',w:600,max:w-24})}};
tankLabel('r410a','R-410A','25 lb','#e58aa2');tankLabel('r32','R-32','20 lb  UN3252  A2L','#cf3527');tankLabel('r454b','R-454B','20 lb  A2L flammable','#cf3527');tankLabel('r134a','R-134a','30 lb  UN3159','#6bb3dd');
prints.recovery={px:[320,300],draw(g,w,h){g.fillStyle='#f2c22e';g.fillRect(0,0,w,h);g.fillStyle='#14191d';g.fillRect(0,0,w,60);say(g,'RECOVERY',w/2,46,42,{c:'#f2c22e',a:'center',w:900});say(g,'RECOVERED',w/2,118,34,{c:'#14191d',a:'center',w:900});say(g,'REFRIGERANT',w/2,156,34,{a:'center',w:900});g.lineWidth=3;g.strokeStyle='#14191d';g.strokeRect(24,180,w-48,44);g.strokeRect(24,238,w-48,40);say(g,'TYPE',32,210,20,{w:700});say(g,'MAX FILL 80%',32,266,22,{w:800})}};
prints.stop={px:[256,108],draw(g,w,h){g.fillStyle='#f0b01c';g.fillRect(0,0,w,h);say(g,'EMERGENCY',w/2,44,36,{c:'#14191d',a:'center',w:900});say(g,'GAS + POWER OFF',w/2,84,25,{a:'center',w:800})}};
/** Woven wire for cages. It is drawn once on a small tile, so a whole cage is one flat sheet. */
let woven=null;
function wire(){if(woven)return woven;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.clearRect(0,0,64,64);g.lineWidth=7;for(const [a,b] of [['#dfe6ea','#8b979e']]){g.strokeStyle=b;g.strokeRect(0,0,64,64);g.lineWidth=3;g.strokeStyle=a;g.strokeRect(0,0,64,64)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return woven=new T.MeshStandardMaterial({map:t,transparent:true,side:T.DoubleSide,metalness:.7,roughness:.4,depthWrite:false})}

/* ---------- drawing a whole room of them ---------- */
/** Many pieces in a few draw calls: one batch for each material. `set.add('station',{})` gives a handle that can be placed, hidden and taken away. */
Lab.batch=root=>{
 const packs=new Map,held=new Set,M=new T.Matrix4,S=new T.Matrix4,R=new T.Matrix4,hue=new T.Color,home=new T.Group;home.name='batch';root.add(home);let fineOn=true;
 function ink(s){if(s.skin==='@print')return new T.MeshStandardMaterial({map:Lab.sheet(),roughness:.5});if(s.skin==='@glow')return new T.MeshBasicMaterial({color:'#ffffff'});if(s.skin==='@wire')return wire();return Rig.skin(s.skin,{...s.rest,color:'#ffffff'})}
 function room(s){
  const {power,...rest}=s.rest,key=[s.skin,JSON.stringify(rest),s.fine].join('|');if(!packs.has(key))packs.set(key,{mat:null,list:[]});const p=packs.get(key);p.mat=p.mat||ink({...s,rest});
  const nv=s.geo.attributes.position.count,ni=s.geo.index.count;let c=p.list.find(c=>c.ids.has(s.geo)&&c.n<c.max)||p.list.find(c=>c.nv+nv<=c.mv&&c.ni+ni<=c.mi&&c.n<c.max);
  if(!c){const mv=Math.max(nv,p.list.length?24000:7000),mi=Math.max(ni,mv*3),mesh=new T.BatchedMesh(256,mv,mi,p.mat);mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.userData.loose=true;const see=!p.mat.transparent&&s.skin!=='@glow';mesh.castShadow=see&&s.skin!=='@print';mesh.receiveShadow=true;mesh.visible=!s.fine||fineOn;mesh.renderOrder=p.mat.transparent?3:0;home.add(mesh);c={mesh,ids:new Map,nv:0,ni:0,mv,mi,n:0,max:256,fine:s.fine};p.list.push(c)}
  if(!c.ids.has(s.geo)){c.ids.set(s.geo,c.mesh.addGeometry(s.geo));c.nv+=nv;c.ni+=ni}c.n++;return c}
 const set={home,
  add(type,o={}){
   const bits=(Array.isArray(type)?type:Lab.list(type,o)).map(s=>{const c=room(s),id=c.mesh.addInstance(c.ids.get(s.geo));hue.set(s.color);if(s.rest.power)hue.multiplyScalar(s.rest.power);c.mesh.setColorAt(id,hue);return{c,id,spin:s.spin}});
   const h={bits,at:new T.Matrix4,angle:0,
    place(x,y,z,turn=0,k=1,ky=k){h.at.compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,turn,0)),V(k,ky,k));for(const b of bits)b.c.mesh.setMatrixAt(b.id,b.spin?set.turned(h,b):h.at);return h},
    /** Turn the fans. */
    run(dt){h.angle+=dt;for(const b of bits)if(b.spin)b.c.mesh.setMatrixAt(b.id,set.turned(h,b));return h},
    /** Swing named parts to an angle, such as the legs of a person. Follow it with place(). */
    pose(a){for(const b of bits)if(b.spin&&a[b.spin.name]!==undefined)b.f=a[b.spin.name];return h},
    show(on){for(const b of bits)b.c.mesh.setVisibleAt(b.id,on);return h},
    drop(){for(const b of bits){b.c.mesh.deleteInstance(b.id);b.c.n--}held.delete(h)}};
   held.add(h);return h.place(0,0,0)},
  turned(h,b){const s=b.spin,f=b.f??h.angle*s.rate;R[s.axis==='x'?'makeRotationX':s.axis==='z'?'makeRotationZ':'makeRotationY'](f);S.makeTranslation(s.at[0]/12,s.at[1]/12,s.at[2]/12);return M.copy(h.at).multiply(S).multiply(R)},
  fine(on){if(on===fineOn)return;fineOn=on;for(const p of packs.values())for(const c of p.list)if(c.fine)c.mesh.visible=on},
  stats(){let calls=0,tris=0;for(const p of packs.values())for(const c of p.list){calls++;for(const h of held)for(const b of h.bits)if(b.c===c)tris+=c.mesh.getGeometryRangeAt(c.mesh.getGeometryIdAt(b.id)).count/3}return{calls,tris:Math.round(tris),pieces:held.size}},
  close(){for(const p of packs.values())for(const c of p.list)c.mesh.dispose();home.removeFromParent()}};
 return set};
Object.assign(Lab,{kit,V});
})();
