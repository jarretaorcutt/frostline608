// Loads the scripts of system.html in the page's own order, without a browser, and checks that every building you can go inside is there.
// A file that waits for something a later file makes shows up here at once. Run: node tests/inside_load.js
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),root=path.join(__dirname,'..');
const list=[...fs.readFileSync(path.join(root,'system.html'),'utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(f=>!/system\/(system|tour|deeper)\.js$/.test(f));
/** Something that answers every question with itself, for the drawing surface and the page. */
const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='length'?0:k==='width'||k==='height'?300:k in t&&k!=='name'?t[k]:any(),set:()=>true,apply:()=>any(),construct:()=>any()});
/** A browser carries on with the next script after one fails, so without the 3D library only the files of the inside views have to hold up. */
function page(skip){
 const w={console:{log(){},warn(){},error(){}},matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},removeEventListener(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},performance,devicePixelRatio:1,innerWidth:1200,innerHeight:800,location:{hash:'',search:'',href:''},history:{replaceState(){}},navigator:{userAgent:'',hardwareConcurrency:4},localStorage:{getItem:()=>null,setItem(){}},document:any(),Image:function(){return any()},OffscreenCanvas:function(){return any()},ImageData:function(a,b){this.data=new Uint8ClampedArray(4*(typeof a==='number'?a*b:1))},getComputedStyle:any(),URLSearchParams,TextDecoder,TextEncoder};
 w.window=w.self=w.globalThis=w;const c=vm.createContext(w);for(const f of list)if(f!==skip)try{vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f})}catch(e){if(skip&&!/inside\//.test(f))continue;throw Error(`${f}${skip?` without ${skip}`:''}: ${e.message}\n${(e.stack||'').split('\n').slice(0,4).join('\n')}`)}return w}
const kinds=fs.readdirSync(path.join(root,'system/inside')).filter(f=>/^[a-z]+\.world\.js$/.test(f)).map(f=>f.split('.')[0]),w=page();let n=0;
for(const k of kinds){assert(w.Inside.has(k),`${k} is not there to go inside`);n++}
// The same when the 3D library did not arrive: nothing may throw, and the data center can still be read as words.
assert(page('vendor/three.js').Inside.has('data'),'the data center is missing when the 3D library is');n++;
console.log(`Inside loads: ${kinds.join(', ')}. ${list.length} scripts in the page's order, ${n} checks.`);
