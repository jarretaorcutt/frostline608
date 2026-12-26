/* What stands under a finished lesson, exam, bench job or call: that it is kept in My record, the way back to a teacher's list, and a loud word with a button when this browser keeps nothing.
   record.js fetches this file the first time it is needed, so no page has to ask for it. The catalog and tally.js come only for someone who has a teacher's list.

   Record.after(box,{kind,ref})   draws it at the end of box, on a dark page or a light one
   After.warn()                   the loud word at the top of the page. record.js calls it when an answer could not be kept
   After.save()                   the student's file, as a download */
(function(){
'use strict';
const R=window.Record,base=new URL('.',document.currentScript.src).href,T=(t,s)=>window.T?window.T(t,s):s?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t;
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const link=(to,text,cls)=>{const a=h('a',cls,text);a.href=base+to;return a},button=(text,f,cls='afterGo')=>{const b=h('button',cls,text);b.type='button';b.onclick=f;return b};
document.head.append(h('style','',`.after{margin-top:18px;padding-top:14px;border-top:1px solid color-mix(in srgb,currentColor 26%,transparent);font-size:1rem;line-height:1.45;text-align:left}.after p{margin:0 0 8px;max-width:none}.after a:not(.afterGo){color:inherit;font-weight:650;text-underline-offset:3px}
.after .afterRow{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-top:10px}:is(.after,.afterSchool,.afterNote) .afterGo{display:inline-flex;align-items:center;min-height:44px;padding:8px 15px;border-radius:10px;border:1px solid color-mix(in srgb,currentColor 45%,transparent);background:none;color:inherit;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
:is(.after,.afterSchool,.afterNote) :is(a,button):focus-visible{outline:3px solid #ffc759;outline-offset:2px}:is(.after,.afterSchool) .afterYes{padding-left:26px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='8' fill='%2368edb0'/%3E%3Cpath d='M4.4 8.4l2.5 2.5 4.8-5.4' fill='none' stroke='%2306222b' stroke-width='2'/%3E%3C/svg%3E") 0 .2em/17px no-repeat}
.afterNo{padding:12px 14px;border-radius:10px;background:#ffc759;color:#1d1400}.afterNo p{font-weight:650}.after .afterNo .afterGo{margin-top:2px}.afterNote{position:fixed;z-index:90;top:76px;left:50%;transform:translateX(-50%);width:min(600px,calc(100vw - 24px));box-sizing:border-box;padding:14px 16px;border-radius:12px;background:#ffc759;color:#1d1400;font:600 1rem/1.45 system-ui,"Segoe UI",sans-serif;box-shadow:0 18px 44px #000a}
.afterNote p{margin:0 0 10px;color:inherit}.afterNote div{display:flex;flex-wrap:wrap;gap:8px}`));

function save(){const a=h('a'),url=URL.createObjectURL(new Blob([R.save()],{type:'text/plain;charset=utf-8'}));a.href=url;a.download=R.file();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
const why=()=>R.blocked?T('This browser is not keeping your work. It is gone when you leave this page, so save it to a file first.'):T('This browser is full, so your new work is not being kept. It is gone when you leave this page. Save it to a file first.');
/** The words and the button. After a press they say where the file went. */
function rescue(box){const p=h('p','',why()),b=button(T('Save my file now'),()=>{save();p.textContent=T('Saved as {file}. Look in your downloads. Open it on My record, on any device, to go on.',{file:R.file()});b.textContent=T('Save it again')});p.setAttribute('aria-live','polite');box.append(p);return b}
function warn(){
 if(document.querySelector('.afterNote'))return;const n=h('div','afterNote'),row=h('div');n.setAttribute('role','alert');document.body.append(n);const b=rescue(n);row.append(b,button(T('Close'),()=>n.remove()));n.append(row)}

const get=f=>new Promise((ok,no)=>{const s=h('script');s.src=base+f;s.onload=ok;s.onerror=no;document.head.append(s)});let kit=null;
const tally=()=>kit??=Promise.all([window.Catalog||get('catalog.data.js'),window.Tally||get('tally.js')]);
function put(box,q){
 const el=h('div','after');box.append(el);if(R.saving==='no'){const no=h('div','afterNo');el.append(no);no.append(rescue(no))}else{const p=h('p','afterYes');p.append(link('report.html',T('Saved in My record')));el.append(p)}
 window.School?.put(el,q);
 let lists;try{lists=JSON.parse(localStorage.getItem('frostline-lists-1'))}catch{}if(!Array.isArray(lists)||!lists.length)return;
 tally().then(()=>{
  const Y=window.Tally,all=Y.list.all(lists.filter(x=>typeof x==='string'),R.tries()),last=q&&R.tries(q).filter(t=>!t.part).pop(),mine=last&&all.find(l=>l.list.some(k=>Y.list.state(k,[last]).tries)),l=mine||all[0];if(!l||!el.isConnected)return;
  const n=l.left[0],row=h('div','afterRow');el.append(h('p','',(n?T('{k} of {n} done on your list.',{k:l.done,n:l.list.length}):T('Your whole list is done. Save your file and hand it in.'))+(n&&l.due?' '+Y.dueSay(l.due)+'.':'')),row);
  /* The big button under a lesson from the list goes on with the list, and not with the course. */
  const big=mine&&n&&el.closest('.play')?.querySelector('.play-foot a.onward');if(big){big.href=base+n.thing.h;big.textContent=T('Next on your list')}
  if(n)row.append(link(n.thing.h,T('Next: {name}',{name:Y.full(n.key)}),'afterGo'));row.append(link('report.html#lists',T('Back to my list')))}).catch(()=>{})}
window.After={put,warn,save};
})();
