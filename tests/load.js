/* Loads lessons for real without a browser, for tests/steps.js and tests/extra.js. Run make_site.py first: the pages say which scripts a lesson needs. */
const fs=require('fs'),path=require('path'),vm=require('vm'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

// Just enough of a page for the scripts to load. Nothing is drawn.
const pen=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):/^create/.test(String(k))?()=>({addColorStop(){}}):k in t?t[k]:()=>({data:new Uint8ClampedArray(4)}),set:(t,k,v)=>(t[k]=v,true)});
const el=()=>({style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(){},remove(){},addEventListener(){},getContext:pen,width:300,height:150});
function page(){const p={document:{createElement:el,createElementNS:el,addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],body:el(),documentElement:el(),readyState:'complete'},matchMedia:()=>({matches:false,addEventListener(){}}),
 performance,console,setTimeout,clearTimeout,URLSearchParams,URL,location:{search:'',hash:'',pathname:'/'},navigator:{},addEventListener(){},removeEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>null,setItem(){}},Event,CustomEvent:Event};
 p.window=p.self=p.globalThis=p;return vm.createContext(p)}
/** Run every script of one page, except those that only matter in a real browser. */
function run(html,skip,each){const p=page(),dir=path.dirname(html);for(const [,src] of read(html).matchAll(/<script src="([^"]+)"/g)){if(skip.test(src))continue;vm.runInContext(read(path.join(dir,src)),p,{filename:src});each?.(p)}return p}

/** One lesson as its page has it: {L, Rig}. L is null when it never registered. */
function lesson(slug){let L=null;const p=run(`course/${slug}.html`,/sound|progress|course\.js$/,p=>{if(p.Rig)p.Rig.lesson=x=>{L=x}});return{L,Rig:p.Rig}}
/** The guided parts and the three finds of the bench, which run on the same player: slug -> {L, Rig}. */
function bench(){const p=run('bench.html',/sound|bench\/bench\.js$/),B=p.Bench,all=[B.recover(),B.repair(),B.evacuate(),...['leak','wet','oil'].map(k=>B.find(k))];return Object.fromEntries(all.map(L=>[L.slug,{L,Rig:p.Rig}]))}
/** Every lesson on the course page, in order, with the number of steps it claims. */
const lessons=()=>[...read('course.html').matchAll(/<a href="course\/([^"]+)\.html" data-m="([^"]+)" data-n="(\d+)"/g)].map(m=>({slug:m[1],mark:m[2],steps:+m[3],live:fs.existsSync(path.join(root,'course/play',m[1]+'.js'))}));
module.exports={root,read,page,lesson,lessons,bench};
