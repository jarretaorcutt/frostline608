/* The front page of the Safety Training Center. The page works without this file: every list is there and opens by itself.
   This adds the search, how far you are in each course, the button that goes on where you stopped, and links that open the right list. progress.js has already marked the finished lessons. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}};

/* The four courses */
function paint(){
 const tests=read('frostline-safety-test-1').last||{};
 for(const p of $$('.path')){
  const links=$$('a[data-m]',p),done=links.filter(a=>a.classList.contains('done')).length,next=links.find(a=>!a.classList.contains('done')),go=$('[data-go]',p),t=tests[p.id],last=$('.lastTest',p);
  $('.far',p).lastChild.data=done?`. ${done} of them done.`:'.';$('.track',p).style.setProperty('--at',done/Math.max(1,links.length)*100+'%');
  go.textContent=!done?'Start':next?'Keep going':'Go over it again';go.href=(next||links[0]).getAttribute('href');
  last.hidden=!t;if(t)last.textContent=`Your last practice test: ${t.ok} of ${t.of} right.`}
}
paint();addEventListener('pageshow',paint);addEventListener('storage',()=>setTimeout(paint));

/* A link to a trade or a course opens its list */
function open(){const e=location.hash.length>1&&document.getElementById(location.hash.slice(1));if(!e)return;if(e.matches('.trade'))e.open=true;const d=e.matches('.path')&&$('details',e);if(d)d.open=true}
open();addEventListener('hashchange',open);

/* The search: every word has to be in the topic, in what it says about itself or in its list of words */
const box=$('#find'),told=$('#found'),cards=$$('#topics [data-words]'),none=$('#none'),later=$('.later'),plain=t=>t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const text=cards.map(c=>' '+plain(c.textContent+' '+c.dataset.words));
function search(){
 const ask=plain(box.value).split(' ').filter(Boolean),stem=w=>w.length>4?w.replace(/(ing|es|s)$/,''):w;let n=0;
 cards.forEach((c,i)=>{const hit=ask.every(w=>text[i].includes(' '+stem(w)));c.hidden=!hit;n+=hit});
 if(later)later.hidden=!$$('[data-words]',later).some(c=>!c.hidden);
 none.hidden=n>0;told.textContent=ask.length?`${n} ${n===1?'topic':'topics'}`:told.dataset.all}
$('.find').hidden=false;box.addEventListener('input',search);box.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.value){box.value='';search();e.preventDefault()}});if(box.value)search();
})();
