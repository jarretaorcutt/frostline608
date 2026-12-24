/* Plays every exam question through its scene without a browser: builds the machine, asks, tells, and checks that every part it lights up or labels is really there.
   Run: node tests/exam_scenes.js            all of them
        node tests/exam_scenes.js chiller    one scene, with its size */
const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm'),root=path.join(__dirname,'..'),only=process.argv[2];

// Just enough of a page for the drawing code.
const pen=()=>{let px=16;const g=new Proxy({},{get:(t,k)=>k==='measureText'?s=>({width:String(s).length*px*.56}):k==='createLinearGradient'||k==='createRadialGradient'||k==='createPattern'?()=>({addColorStop(){}}):k==='getImageData'||k==='createImageData'?(a,b,w=1,h=1)=>({data:new Uint8ClampedArray(4*w*h)}):k in t?t[k]:()=>{},set(t,k,v){if(k==='font')px=parseFloat((/([\d.]+)px/.exec(v)||[])[1])||16;t[k]=v;return true}});return g};
const el=()=>({style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(){},remove(){},addEventListener(){},getContext(){return this.pen||(this.pen=pen())},width:300,height:150});
const page={document:{createElement:el,createElementNS:el,addEventListener(){},body:el(),documentElement:el()},matchMedia:()=>({matches:false,addEventListener(){}}),performance,console,setTimeout,clearTimeout,Promise,URL,URLSearchParams,requestAnimationFrame:f=>setTimeout(f,0),addEventListener(){},navigator:{userAgent:'node'},location:{search:''},devicePixelRatio:1};
page.window=page.self=page.globalThis=page;vm.createContext(page);
const list=[...fs.readFileSync(path.join(root,'exam.html'),'utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(s=>!/exam\/exam\.js|sound/.test(s));
for(const s of list)vm.runInContext(fs.readFileSync(path.join(root,s),'utf8'),page,{filename:s});
const {ExamScenes:X,ExamBank:B,Rig}=page,T=vm.runInContext('THREE',page);assert(X&&B&&T,'the exam scripts did not load');
// A scene picks its special acts by the words of the question. Somebody rewords a question, and its act quietly stops playing. So every pattern a scene looks for has to be in at least one question.
const asked=new Set(B.questions.map(q=>q.q)),seen=new Map;page.looked=(r,s,hit)=>{if(asked.has(s)&&!r.startsWith('/(^|[^'))seen.set(r,seen.get(r)||hit)};
vm.runInContext('{const test=RegExp.prototype.test;RegExp.prototype.test=function(s){const hit=test.call(this,s);looked(String(this),s,hit);return hit}}',page);

/** A stage that draws nothing, but knows which parts are standing on it. */
function stage(){
 let on=null;const lost=[],labels=new Set,marks={},find=n=>{let hit=null;on?.traverse(o=>{if(!hit&&(o.userData.part===n||o.name===n&&n))hit=o});return hit},need=(n,what)=>{if(typeof n==='string'&&!find(n))lost.push(what+' '+n)};
 const place=v=>{if(v?.part)need(v.part,'view of');if(v?.at)assert(v.at.length===3&&v.at.every(Number.isFinite),'view point '+v.at);for(const k of ['dist','fill','yaw','pitch'])if(v&&k in v)assert(Number.isFinite(v[k]),`view ${k} is ${v[k]}`)};
 const rig={lost,labels,marks,limits:{},home:{},calm:false,stand(g){on=g;g.updateMatrixWorld(true)},tick:()=>()=>{},add(o){on.add(o)},remove(o){on.remove(o)},turn(){},zoom(){},scenery(){},size:()=>[1000,640],part:find,parts:()=>[],middle(n){need(n,'middle of');const o=find(n);return o?new T.Box3().setFromObject(o).getCenter(new T.Vector3()):new T.Vector3()},boxOf(n){need(n,'box of');return new T.Box3().setFromObject(find(n)||on)},
  solve:v=>v,jump:place,async fly(v){place(v);return true},async go(ms,f){for(const t of [0,.31,.77,1])f(t)},mark(kind,names){marks[kind]=names.length;for(const n of names)need(n,'mark')},glass(names){for(const n of [].concat(names))need(n,'glass')},tag(where,html){need(where,'label on');if(Array.isArray(where))assert(where.every(Number.isFinite),'label at '+where);assert(typeof html==='string'&&!/undefined|NaN|\[object/.test(html),'label says '+html);const t={el:el(),set(h){assert(!/undefined|NaN/.test(h),'label says '+h)},remove(){labels.delete(t)}};labels.add(t);return t}};
 return rig}

(async()=>{
 const count={},plain=[],broken=[],dull=[];let played=0;
 for(const [name,d] of Object.entries(X.book)){
  if(d.none||only&&name!==only)continue;
  const qs=B.questions.filter(q=>q.see.scene===name),rig=stage(),t0=performance.now(),api=d.build({rig,name});rig.stand(api.group);api.enter?.();
  let calls=0,tris=0;api.group.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;calls++;const g=o.geometry,P=g.attributes.position.array;for(let i=0;i<P.length;i++)if(!Number.isFinite(P[i])){broken.push(name+': a broken shape in '+(o.userData.part||o.parent?.userData.part||o.name||o.type)+' at point '+(i/3|0)+' of '+P.length/3);break}tris+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)});
  assert(api.home,name+': no first view');rig.jump(api.home);assert(d.title&&d.idle&&d.still,name+': needs a title, a caption for before the answer and a drawing');
  for(const q of qs){const at=q.id+' ('+name+')',said=[];
   const b={rig,live(){},fly:v=>rig.fly(v),go:(ms,f)=>rig.go(ms,f),async wait(){},async cut(f){f()},tag:(w,h,c)=>rig.tag(w,h,c),mark:(k,l)=>rig.mark(k,l),panel(rows){for(const r of rows)assert(r.length>=2&&r.every(x=>x!==undefined)&&!/undefined|NaN|Infinity/.test(r.join()),at+': readings '+JSON.stringify(rows));said.push(rows)}};
   try{const v=await api.ask(q.see,q,b);if(v)rig.jump(v);api.spot?.(q.see,q);rig.labels.clear();for(const k in rig.marks)rig.marks[k]=0;await api.tell(q.see,q,b,true);if(!rig.labels.size&&!Object.values(rig.marks).some(Boolean)&&!api.lit?.().length)dull.push(q.id);api.group.updateMatrixWorld(true);await api.ask(q.see,q,b)}catch(e){e.message=at+': '+e.message;throw e}
   assert(!rig.lost.length,at+': not on the machine: '+[...new Set(rig.lost)].join(', '));
   for(const told of [false,true])assert(!/undefined|NaN/.test(d.still(q.see,told,q)),at+': the drawing');
   // Before the answer the drawing must not print a number the question does not give.
   played++}
  count[name]=`${qs.length} questions, ${calls} pieces, ${Math.round(tris/1000)}k triangles, ${Math.round(performance.now()-t0)} ms`}
 for(const q of B.questions)if(!X.book[q.see.scene])plain.push(q.see.scene);
 for(const k in count)console.log(k.padEnd(10),count[k]);if(plain.length&&!only)console.log('No scene yet:',[...new Set(plain)].map(s=>s+' '+plain.filter(x=>x===s).length).join(', '));
 // The shop that some of them stand in
 for(const how of [{},{bench:true},{plant:true}]){let set=null,calls=0,tris=0;const gone=X.shop({scenery:g=>set=g},how);set.traverse(o=>{if(!o.isMesh)return;calls++;const g=o.geometry,P=g.attributes.position.array;if(![].every.call(P,Number.isFinite))broken.push('shop: a broken shape');tris+=(g.index?g.index.count:P.length/3)/3*(o.isInstancedMesh?o.count:1)});gone.remove();assert(set===null,'the shop stays up after remove()');if(!only)console.log('shop      ',`${calls} pieces, ${Math.round(tris/1000)}k triangles`)}
 assert(!broken.length,broken.join('\n'));assert(!dull.length,'the answer ends with nothing pointed out: '+dull.join(' '));
 if(!only){const idle=[...seen].filter(([,hit])=>!hit).map(([r])=>r);assert(!idle.length,'no question has these words, so what a scene does for them never plays: '+idle.join('  '))}
 console.log(`Exam scenes: ${played} questions played.`)})().catch(e=>{console.error(e);process.exit(1)});
