/* Every 3D piece has to be the size the plan says it is, stand on the floor, and stay light enough for a school laptop.
   Run: node tests/studio_pieces.js */
const fs=require('fs'),path=require('path'),vm=require('vm'),root=path.join(__dirname,'..')+'/';
const paper=new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const page={createElement:()=>({getContext:t=>t==='2d'?paper:null,width:1,height:1}),createElementNS:()=>({getContext:()=>null}),fonts:null};
const ctx={console,performance,setTimeout,navigator:{userAgent:''},matchMedia:()=>({matches:false}),location:{search:''},URLSearchParams,document:page};ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
for(const f of ['vendor/three.js','rig/skin.js','rig/form.js','rig/gear/lab.js','rig/gear/lab-work.js','rig/gear/lab-store.js','rig/gear/lab-more.js'])vm.runInContext(fs.readFileSync(root+f,'utf8'),ctx,{filename:f});
const E=require(root+'studio/engine.js'),cat=JSON.parse(fs.readFileSync(root+'studio/data/catalog.json','utf8'));E.setCatalog(cat);
const Lab=ctx.Rig.Lab,Box=vm.runInContext('THREE.Box3',ctx),fail=[];let heavy=[],total=0;
/* Things people pull out or that hang above may pass the footprint: stools, chairs, hoods, pipes, handles. Width and depth here are half sizes, in inches. */
const loose={station:{d:44,h:96},brazing:{h:84},furnace:{h:96},table:{w:52,d:40,h:44},instructor:{d:45,h:62},condenser:{h:39},rooftop:{w:50,d:27,h:49},panel:{d:3.8,h:116},door:{w:50,d:9.6,h:104},eyewash:{h:112},
 extinguisher:{d:4,h:72},alarm:{h:96},monitor:{h:72},shutoff:{h:98},firstaid:{h:66},sink:{h:72},crib:{d:40},oxygen:{h:58},fuelgas:{h:58},recovery:{h:44},flammable:{d:10.2},refrigerant:{d:12.8},minisplit:{w:34,d:15.6,h:79.5},coldtrainer:{d:15.6,h:79.5},controls:{h:79.5}};
for(const c of cat){
 const sets=[{}];for(const o of c.options||[])for(const v of o.choices)sets.push({[o.key]:v.v});
 for(const o of sets){
  const it={t:c.id,x:0,y:0,r:0,o},p=E.props(it),full={};for(const [k,v] of Object.entries(E.choices(it)))full[k]=v.v;
  let list;try{list=Lab.list(c.id,full)}catch(e){fail.push(`${c.id}: ${e.message}`);break}
  const b=new Box();let tris=0;for(const s of list){s.geo.computeBoundingBox();const g=s.geo.boundingBox.clone();if(s.spin)g.translate({x:s.spin.at[0]/12,y:s.spin.at[1]/12,z:s.spin.at[2]/12});b.union(g);tris+=s.geo.index.count/3;const a=s.geo.attributes.position.array;for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i])){fail.push(`${c.id}: broken shape in ${s.skin}`);break}}
  const L=loose[c.id]||{},lim=(k,ft)=>Math.max((L[k]||0)*(k==='h'?1:2)/12,ft)+.09,w=Math.max(b.max.x,-b.min.x)*2,d=Math.max(b.max.z,-b.min.z)*2,tag=c.id+JSON.stringify(o);
  if(w>lim('w',p.w))fail.push(`${tag}: ${w.toFixed(2)} ft wide, the plan says ${p.w}`);if(d>lim('d',p.d))fail.push(`${tag}: ${d.toFixed(2)} ft deep, the plan says ${p.d}`);
  if(b.max.y>lim('h',p.h))fail.push(`${tag}: ${b.max.y.toFixed(2)} ft tall, the plan says ${p.h}`);if(b.min.y<-.02)fail.push(`${tag}: goes ${b.min.y.toFixed(2)} ft into the floor`);
  if(b.max.x-b.min.x<p.w*(p.w>2?.8:.4))fail.push(`${tag}: only ${(b.max.x-b.min.x).toFixed(2)} ft wide, the plan says ${p.w}`);
  if(tris>17000)fail.push(`${tag}: ${tris} triangles is too heavy`);if(o===sets[0]){heavy.push([c.id,Math.round(tris),list.length]);total+=tris}}}
heavy.sort((a,b)=>b[1]-a[1]);if(Lab.room()<.05)fail.push('The label sheet is nearly full');if(process.argv.includes('-v'))console.log(heavy.map(h=>h.join(' ')).join('\n'));
if(process.argv[3])console.log(Lab.list(process.argv[3],{}).map(s=>[Math.round(s.geo.index.count/3),s.skin,s.color,s.fine?'fine':'',s.spin?.name||''].join(' ')).sort((a,b)=>parseInt(b)-parseInt(a)).slice(0,14).join('\n'));
if(fail.length){console.error([...new Set(fail)].join('\n'));process.exit(1)}
/* A finished lab has to stay light too. */
const weigh=L=>L.items.reduce((n,[t,x,y,r,o])=>{const full={};for(const [k,v] of Object.entries(E.choices({t,x,y,r,o:o||{}})))full[k]=v.v;return n+Lab.list(t,full).reduce((a,s)=>a+s.geo.index.count/3,0)},0),labs=[];
for(const [id,L] of Object.entries(JSON.parse(fs.readFileSync(root+'studio/data/challenges.json','utf8')).layouts)){const n=weigh(L);labs.push([id,L.items.length,Math.round(n/1000)+'k']);if(n>300000)fail.push(`${id}: ${Math.round(n)} triangles is too heavy for a school laptop`)}
if(process.argv.includes('-v'))console.log(labs.map(l=>l.join(' ')).join('\n'));if(fail.length){console.error(fail.join('\n'));process.exit(1)}
console.log(`Lab pieces passed. ${cat.length} pieces match the plan. ${Math.round(total/1000)}k triangles for one of each.`);
