/* A small file for a school's own system, made here in the browser. It is a SCORM 1.2 package, the kind that Canvas, Moodle, Blackboard and Brightspace all take.
   The lesson is not in it. Its one page opens the lesson on this site, so when a lesson gets better, it gets better in every course.
   When the work is done, the lesson (school.js) tells that page the score, and that page tells the school's system. Nothing goes to us. That page never asks the system who the student is.

   Package.make('lesson/cycle',{name,site,best})   {name: the name of the zip, files: [{name,text}]}
   Package.zip(files)                              the zip, as bytes
   Package.save(key,{name,best})                   makes it and downloads it

   What the two pages say to each other. Each message is {frostline: the word both know, n: a number, what, ...}, and the answer has the same word and number.
     here                 the lesson has opened
     keep {text}          4,000 letters or less, for the next time this student opens it. record.js writes them and reads them. Every other page only passes them on
     score {score}        0 to 100. The answer is {ok:true, score, kept: a better one that stays} or {ok:false, again: trying later can help} */
(function(root){
'use strict';
const T=(t,s)=>root.T?root.T(t,s):s?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t;

/** The script of that one page. It runs inside the school's system, maybe years from now, and nobody can change it there. So it stands alone, does little, and trusts nothing to be there. */
function course(o){
 var frame=document.querySelector('iframe'),line=document.getElementById('line'),own=null,api=null,open=false,here=false,began=Date.now(),word='',a=new Uint8Array(18),i;
 crypto.getRandomValues(a);for(i=0;i<a.length;i++)word+=a[i].toString(36);

 /* ---------- the school's system: an object called API in a window around this one, or around the one that opened it ---------- */
 function climb(w){for(var n=0;n<500&&w;n++){try{if(w.API)return w.API}catch(e){return null}if(!w.parent||w.parent===w)return null;w=w.parent}return null}
 function find(){var f=climb(window);try{if(!f&&window.opener)f=climb(window.opener)}catch(e){}try{if(!f&&window.top.opener)f=climb(window.top.opener)}catch(e){}return f}
 function get(k){try{var v=api.LMSGetValue(k);return v===null||v===undefined?'':String(v)}catch(e){return''}}
 function set(k,v){try{return String(api.LMSSetValue(k,String(v)))==='true'}catch(e){return false}}
 function save(){try{return String(api.LMSCommit(''))==='true'}catch(e){return false}}
 function two(n){return(n<10?'0':'')+n}
 function time(){var s=Math.max(0,Math.round((Date.now()-began)/1000));return two(Math.min(9999,Math.floor(s/3600)))+':'+two(Math.floor(s/60)%60)+':'+two(s%60)}
 api=find();if(api)try{open=String(api.LMSInitialize(''))==='true'}catch(e){}
 var mode=open?get('cmi.core.lesson_mode'):'',graded=open&&mode!=='browse'&&mode!=='review'&&get('cmi.core.credit')!=='no-credit',ended=/^(passed|completed|failed)$/;
 /* kept: the number that stands in the school's system, for certain. top: the best one this page has heard, saved or not */
 var old=get('cmi.core.score.raw'),kept=old!==''&&isFinite(old)&&ended.test(get('cmi.core.lesson_status'))?Math.round(Number(old)):null,top=kept;
 if(graded){if(!ended.test(get('cmi.core.lesson_status')))set('cmi.core.lesson_status','incomplete');set('cmi.core.exit','suspend');save()}
 /* a preview counts for nothing, but Moodle takes a page that says nothing for finished, and then the real attempt is closed. So this says that somebody only looked */
 if(open&&mode==='browse'&&/^(not attempted)?$/.test(get('cmi.core.lesson_status'))&&set('cmi.core.lesson_status','browsed'))save();

 /* ---------- the lesson. What it has to know stands after the # of its address, where no server sees it ---------- */
 var page=new URL(o.page,o.site),part=page.hash.slice(1),pass={k:o.key,w:open?'s':'',g:graded,best:o.best,to:window.location.origin,p:word},had=graded?get('cmi.suspend_data'):'';
 if(had)pass.had=had;if(mode==='browse'||mode==='review')pass.m=mode;page.hash='';
 var address=page.href.replace(/#$/,'')+'#school='+btoa(unescape(encodeURIComponent(JSON.stringify(pass)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')+(part?'~'+part:'');
 function score(d){
  var n=Math.round(Number(d.score));if(!graded||!open||!(n>=0&&n<=100))return{ok:false};
  top=o.best&&top>n?top:n;if(o.best&&kept!==null&&kept>=top)return{ok:true,score:n,kept:kept};
  set('cmi.core.score.min',0);set('cmi.core.score.max',100);var good=set('cmi.core.score.raw',top)&&set('cmi.core.lesson_status','completed');set('cmi.core.session_time',time());
  if(!good||!save())return{ok:false,again:true};
  kept=top;return top>n?{ok:true,score:n,kept:top}:{ok:true,score:n}}
 window.addEventListener('message',function(e){
  var d=e.data,r={ok:true};if(!d||d.frostline!==word||e.source!==frame.contentWindow&&(!own||e.source!==own))return;
  if(!here){here=true;if(open)line.hidden=true}
  if(d.what==='score')r=score(d);
  if(d.what==='keep')r.ok=graded&&open&&typeof d.text==='string'&&d.text.length<=4000&&set('cmi.suspend_data',d.text)&&save();
  r.frostline=word;r.n=d.n;e.source.postMessage(r,e.origin==='null'?'*':e.origin)});
 window.addEventListener('pagehide',function(){if(!open)return;if(graded){set('cmi.core.session_time',time());save()}open=false;try{api.LMSFinish('')}catch(e){}});
 window.addEventListener('pageshow',function(e){if(e.persisted)window.location.reload()});

 /* ---------- one line at the bottom, only when something is wrong ---------- */
 function say(t,b,f){line.hidden=false;line.firstChild.textContent=t;line.lastChild.textContent=b;line.lastChild.onclick=f}
 if(!open)say(o.alone,o.fine,function(){line.hidden=true});
 setTimeout(function(){if(!here)say(o.shut,o.own,function(){own=window.open(address,'_blank');line.hidden=!!own})},15000);
 frame.src=address}

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
/** Inside a script nothing may look like the end of it. */
const plain=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,'');
/** A name both school systems and file names can take: letters, digits, dots and lines, and a letter first. */
const id=key=>key.replace(/[^\w.-]+/g,'-');

function make(key,{name=key,site,best=true}={}){
 const c=(root.Catalog||{})[key];if(!c||!Object.hasOwn(root.Catalog,key))throw new Error('no such lesson: '+key);
 const home=site||(root.location.protocol==='https:'?new URL('.',root.location.href).href:(root.document.querySelector('link[rel=canonical]')?.href||'').replace(/[^/]*$/,''));if(!/^https?:\/\//.test(home))throw new Error('the site has no address');
 const lang=root.document?.documentElement.lang||'en',o={v:1,key,page:c.h,site:home,best,alone:T('There is no course around this page, so no score is sent.'),fine:T('OK'),shut:T('The lesson has not opened here. It needs the internet, and your school may block pages inside a course.'),own:T('Open it in its own window')};
 const page=`<!DOCTYPE html>
<!-- Frostline 608 by Jarret A. Orcutt. ${home}
     This page opens the lesson on the site, and gives the score to the course it stands in. -->
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="author" content="Jarret A. Orcutt">
<title>${esc(name)} | Frostline 608</title>
<style>
html,body{height:100%;margin:0;overflow:hidden;background:#050b12;color:#edf6fb;font:1rem/1.45 "Segoe UI",system-ui,sans-serif}
iframe{display:block;width:100%;height:100%;border:0}
#line{position:fixed;left:12px;right:12px;bottom:12px;display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;justify-content:space-between;padding:12px 16px;border-radius:12px;background:#11293a;box-shadow:inset 0 0 0 1px #55eafa80,0 18px 44px #000a}
#line[hidden]{display:none}
button{min-height:42px;padding:7px 15px;border:1px solid #7fb4c6;border-radius:10px;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}
button:focus-visible{outline:3px solid #ffc759;outline-offset:2px}
</style>
</head>
<body>
<iframe title="${esc(name)}" allow="fullscreen; autoplay" allowfullscreen></iframe>
<div id="line" role="status" hidden><span></span><button type="button"></button></div>
<noscript>${esc(T('This page needs JavaScript.'))} <a href="${esc(new URL(c.h,home).href)}" target="_blank" rel="noopener">${esc(name)}</a></noscript>
<script>
(${course})(${plain(o)});
</script>
</body>
</html>
`;
 const me=id(key),manifest=`<?xml version="1.0" encoding="UTF-8"?>
<!-- Frostline 608 by Jarret A. Orcutt. ${esc(home).replace(/--/g,'- -')} -->
<manifest identifier="frostline608.${me}" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="frostline">
    <organization identifier="frostline">
      <title>${esc(name)}</title>
      <item identifier="${me}" identifierref="page" isvisible="true">
        <title>${esc(name)}</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="page" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
    </resource>
  </resources>
</manifest>
`;
 return{name:`frostline-${me}.zip`,files:[{name:'imsmanifest.xml',text:manifest},{name:'index.html',text:page}]}}

/* ---------- a zip. Nothing in it is packed smaller: these files are small already, and so there is nothing that could go wrong ---------- */
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=table[(c^x)&255]^c>>>8;return~c>>>0};
function zip(files,when=new Date){
 const enc=new TextEncoder,parts=[],list=[],day=Math.max(0,when.getFullYear()-1980)<<9|when.getMonth()+1<<5|when.getDate(),hour=when.getHours()<<11|when.getMinutes()<<5|when.getSeconds()>>1;let at=0;
 const head=(sign,fields)=>{const b=new Uint8Array(4+fields.reduce((n,[s])=>n+s,0)),v=new DataView(b.buffer);v.setUint32(0,sign,true);let p=4;for(const [s,x] of fields){s===2?v.setUint16(p,x,true):v.setUint32(p,x,true);p+=s}return b};
 for(const f of files){
  const n=enc.encode(f.name),b=f.data||enc.encode(f.text),same=[[2,20],[2,0x0800],[2,0],[2,hour],[2,day],[4,crc(b)],[4,b.length],[4,b.length],[2,n.length],[2,0]];
  parts.push(head(0x04034b50,same),n,b);list.push(head(0x02014b50,[[2,20],...same,[2,0],[2,0],[2,0],[4,0],[4,at]]),n);at+=30+n.length+b.length}
 const size=list.reduce((n,b)=>n+b.length,0),all=[...parts,...list,head(0x06054b50,[[2,0],[2,0],[2,files.length],[2,files.length],[4,size],[4,at],[2,0]])],out=new Uint8Array(all.reduce((n,b)=>n+b.length,0));let p=0;for(const b of all){out.set(b,p);p+=b.length}return out}

function give(name,bytes){const u=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),a=root.document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),20000);return name}
/** One thing is one file to upload. Several come in one zip that has to be opened first, and it says so. */
function save(keys,{names={},...o}={}){
 const l=[keys].flat().map(k=>make(k,{...o,name:names[k]||k}));if(l.length===1)return give(l[0].name,zip(l[0].files));
 return give('frostline-for-your-course.zip',zip([{name:T('READ ME FIRST')+'.txt',text:T('Open this zip first. Then upload the zip files in it to your course, one at a time. Leave those closed.')+'\r\n'},...l.map(p=>({name:p.name,data:zip(p.files)}))]))}

root.Package={make,zip,save,course};
})(typeof window==='undefined'?globalThis:window);
