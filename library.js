/* The library: find a source by typing, and open the right group when a lesson links to one of its lines. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],box=$('.find'),input=$('#find'),out=$('.find output'),groups=$$('.groups details'),first=groups.map(g=>g.open);
box.hidden=false;
input.oninput=()=>{
 const words=input.value.toLowerCase().split(/\s+/).filter(Boolean);let n=0;
 groups.forEach((g,i)=>{const name=$('h3',g).textContent.toLowerCase();let k=0;for(const li of $$('li',g)){const text=name+' '+li.textContent.toLowerCase(),hit=words.every(w=>text.includes(w));li.hidden=!hit;k+=hit}n+=k;g.hidden=!k;g.open=words.length?k>0:first[i]});
 out.textContent=words.length?n?`${n} found`:'Nothing found. Try one word.':''};
/** A link to one line, such as library.html#cfr608. If a search hides that line, the search is cleared first. */
const asked=()=>{const h=location.hash.slice(1);try{return decodeURIComponent(h)}catch{return h}};   // a broken address opens the page all the same
const show=()=>{const li=location.hash.length>1&&document.getElementById(asked()),g=li&&li.closest('details');if(!g)return;const hid=li.hidden||g.hidden;if(hid){input.value='';input.oninput()}if(hid||!g.open){g.open=true;li.scrollIntoView({block:'center'})}};
addEventListener('hashchange',show);show();
// Paper shows every group.
let kept;addEventListener('beforeprint',()=>{kept=groups.map(g=>g.open);groups.forEach(g=>g.open=true)});addEventListener('afterprint',()=>groups.forEach((g,i)=>g.open=kept[i]));
})();
