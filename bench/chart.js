/* The bench, part 6: the micron chart. One line on one scale, with a target line, a pointer readout and a table of the same numbers.

   const ch=Bench.chart({title:'Pulling down',log:true,min:100,max:1e6,span:20,target:500});  ch.el goes anywhere on the page
   ch.set([{t:0,m:760000},{t:1,m:30000}])      minutes and microns. The time axis grows when the line runs off the end.
   Bench.curve('leak')                         how a standing test looks when it is 'tight', has 'moisture' or a 'leak': a small line as text, to stand inside an answer button */
(function(){
'use strict';
const B=window.Bench,M=B.model,NS='http://www.w3.org/2000/svg',LINE='#3aa0d8',fmt=v=>Math.round(v).toLocaleString('en-US');
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},s=(t,a={},x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x!==undefined)e.textContent=x;return e};
/** Straight pieces between samples, thinned out so a long run stays light. */
const thin=(l,n=160)=>l.length<=n?l:l.filter((_,i)=>i%Math.ceil(l.length/n)===0||i===l.length-1);
B.chart=(o={})=>{
 const el=h('figure','microns'),cap=h('figcaption','',o.title||'Microns over time'),box=h('div','plot'),svg=s('svg',{tabindex:0,role:'img'}),tip=h('div','tip'),more=h('details','numbers'),sum=h('summary','','Show the numbers'),tab=h('table');tip.hidden=true;box.append(svg,tip);more.append(sum,tab);el.append(cap,box,more);
 let list=[],W=0,H=o.h||(matchMedia('(max-width:899px)').matches?120:168),span=o.span||20,at=null;const L=o.log?66:46,R=16,T=10,D=26,min=o.log?o.min||100:0,max=o.max||1e6;
 const X=t=>L+t/span*(W-L-R),Y=m=>{const v=Math.max(min,Math.min(max,m)),k=o.log?Math.log(v/min)/Math.log(max/min):(v-min)/(max-min);return T+(1-k)*(H-T-D)};
 const ticks=()=>{if(o.log)return[100,1000,10000,100000,1000000].filter(v=>v>=min&&v<=max);const step=max<=1200?250:max<=2500?500:1000;return Array.from({length:Math.floor(max/step)+1},(_,i)=>i*step)};
 function draw(){
  W=Math.max(220,box.clientWidth||300);svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.style.height=H+'px';svg.textContent='';const last=list.at(-1);while(last&&last.t>span+.05)span+=o.log?10:5;
  for(const v of ticks()){svg.append(s('line',{x1:L,x2:W-R,y1:Y(v),y2:Y(v),class:'grid'}),s('text',{x:L-8,y:Y(v)+4,class:'tick','text-anchor':'end'},fmt(v)))}
  const every=span<=10?2:span<=20?5:span<=60?10:20;for(let t=0;t<=span;t+=every)svg.append(s('text',{x:X(t),y:H-8,class:'tick','text-anchor':'middle'},t===0?'0 min':String(t)));
  // The two labels never sit on the line: a falling trace leaves the left side free, and a rising one leaves the far side of the target free.
  const under=!!last&&last.m<=o.target,y0=o.target&&Y(o.target);if(o.target)svg.append(s('line',{x1:L,x2:W-R,y1:y0,y2:y0,class:'goal'}),s('text',{x:o.log?L+8:W-R,y:o.log||!under&&last?y0+15:y0-7,class:'goalName','text-anchor':o.log?'start':'end'},`Target ${fmt(o.target)}`));
  if(list.length>1)svg.append(s('path',{d:'M'+thin(list).map(p=>`${X(p.t).toFixed(1)} ${Y(p.m).toFixed(1)}`).join('L'),class:'trace',stroke:LINE}));
  if(last){svg.append(s('circle',{cx:X(last.t),cy:Y(last.m),r:5,class:'dot',fill:LINE}));if(at===null){const right=X(last.t)>W-90,low=Math.min(H-D-1,Y(last.m)+19);let y=under&&!o.log&&Y(last.m)-y0<15?low:Math.max(T+12,Y(last.m)-(under&&!o.log?4:10));if(o.target&&y>y0-3&&y-10<y0)y=low;svg.append(s('text',{x:X(last.t)+(right?-10:10),y,class:'now','text-anchor':right?'end':'start'},fmt(last.m)))}}
  if(at!==null&&list[at]){const p=list[at],x=X(p.t);svg.append(s('line',{x1:x,x2:x,y1:T,y2:H-D,class:'cross'}),s('circle',{cx:x,cy:Y(p.m),r:5,class:'dot',fill:LINE}));tip.textContent='';tip.append(h('b','',`${fmt(p.m)} microns`),h('span','',`at ${Math.round(p.t*10)/10} min`));tip.hidden=false;tip.style.left=Math.min(Math.max(x,70),W-70)+'px';tip.style.top=Math.max(0,Y(p.m)-58)+'px'}else tip.hidden=true;
  svg.setAttribute('aria-label',last?`${cap.textContent}. ${fmt(list[0].m)} microns at the start, ${fmt(last.m)} after ${Math.round(last.t)} minutes.`:cap.textContent);if(more.open)numbers()}
 function numbers(){tab.textContent='';const tr=(a,b,c)=>{const r=h('tr');r.append(h(c,'',a),h(c,'',b));return r};tab.append(tr('Minutes','Microns','th'));if(!list.length)return;const end=list.at(-1).t,step=end<=12?1:end<=40?2:5;let next=0;for(const p of list)if(p.t>=next-1e-6||p===list.at(-1)){tab.append(tr(String(Math.round(p.t*10)/10),fmt(p.m),'td'));next=(Math.floor(p.t/step+1e-6)+1)*step}}
 const pick=i=>{at=i===null||!list.length?null:Math.max(0,Math.min(list.length-1,i));draw()};
 svg.addEventListener('pointermove',e=>{if(!list.length)return;const r=svg.getBoundingClientRect(),t=((e.clientX-r.left)/r.width*W-L)/(W-L-R)*span;let b=0,d=1e9;list.forEach((p,i)=>{const q=Math.abs(p.t-t);if(q<d){d=q;b=i}});pick(b)});svg.addEventListener('pointerleave',()=>pick(null));svg.addEventListener('blur',()=>pick(null));
 svg.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(!k)return;e.preventDefault();e.stopPropagation();const jump=Math.max(1,Math.round(list.length/20));pick((at??list.length-1)+k*jump)});more.addEventListener('toggle',numbers);
 const ro=new ResizeObserver(()=>draw());ro.observe(box);
 return{el,set(l,x={}){list=l;if(x.title)cap.textContent=x.title;if(x.span)span=x.span;draw()},get list(){return list},off(){ro.disconnect();el.remove()}}};

/* Three endings of a standing test, each from the same model the bench runs on. */
let made=null;
B.endings=()=>{if(made)return made;const pull=(x,to)=>{const q=M.system({lb:0,amb:80,held:.4,gassy:300000,...x});q.dry=760000;const pump={wet:0,ballast:0},path=M.path({bore:'1/2',feet:6,cores:0,via:'direct'});for(let t=0;t<90;t+=.1){pump.ballast=q.dry+q.vapor>2000?1:0;const r=M.evacuate(q,{path,open:true,on:true,pump},.1);if(r.system<to)break}return M.stand(q,10,.25)};
 return made={tight:pull({},230),moisture:pull({held:.7},500),leak:pull({leak:120},260)}};
B.curve=k=>{const W=96,H=48,Y=m=>H-3-Math.min(2000,m)/2000*(H-8),v=s('svg',{viewBox:`0 0 ${W} ${H}`,class:'curve','aria-hidden':'true'});v.append(s('line',{x1:0,x2:W,y1:Y(500),y2:Y(500),class:'goal'}),s('path',{d:'M'+B.endings()[k].map(p=>`${(p.t/10*(W-6)+2).toFixed(1)} ${Y(p.m).toFixed(1)}`).join('L'),class:'trace',stroke:LINE}));return v.outerHTML};
})();
