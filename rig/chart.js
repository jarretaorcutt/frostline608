/* The rig: small charts that move with the machine. Drawn in SVG at the size they are shown, so the words stay sharp and readable on a phone.

   const ch=Rig.chart(box,'ph',{now:()=>sys.shown||sys.now,val:name=>21,leg:'compressor'});      null when the chart cannot be drawn
             now: the readings as they stand   val: one reading or setting by name   at(key,x,name): that reading if one setting were x   leg: the part this page is about
   ch.update()      the readings moved. It draws once a frame at most       ch.tick(dt)  moves the beads that show which way the refrigerant goes       ch.off()

   What to draw is the `chart` of a deeper layer (src/extra). A place that takes a number also takes the name of a reading or of a setting, and then it is live.
   'ph'      pressure and heat: the edge of boiling, and the four corners of the running machine. 'ph:R-134a' for the other refrigerant
             {"kind":"ph","fluid":"R-134a","at":{"suction":35,"head":185,"suctionT":50,"discharge":170,"liquidT":115}}     a machine that is not on the stage
   'pt'      pressure and boiling point, with superheat and subcooling drawn as the distance from the line. Same options
   'psych'   moist air: the room, and what the coil makes of it.  {"kind":"psych","points":[{"name":"Room air","db":75,"rh":50},{"name":"Supply air","db":55,"rh":90}]}
   {"title":"...","x":["Airflow","cfm",0,1200],"y":["Pressure","in. wc",0,1],"lines":[{"name":"Blower","pts":[[0,1],[800,0.5]]}],"dot":["cfm","esp"],"limits":[{"y":0.5,"name":"Rated"}],"note":"..."}
             any other two numbers. Up to four lines. "smooth":true bends them gently, for a curve that was measured at only a few points.
             A line may be worked out by the machine itself: {"name":"This machine","vary":"outdoor","read":"tons"} runs it across the whole width and draws what it says

   Point at a chart, or move over it with the arrow keys, to read any spot. The same numbers are in a table under it.
   Refrigerant numbers come from rig/fluid.js and moist air from rig/air.js. Blue is the low side and red the high side, as on a gauge set. */
(function(root){
'use strict';
const Rig=root.Rig=root.Rig||{},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),T=(t,s)=>root.T?root.T(t,s):s?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t;
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e},esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const r1=v=>Math.round(v*10)/10,path=pts=>pts.map(([x,y],i)=>(i?'L':'M')+r1(x)+' '+r1(y)).join(''),ln=Math.log,ATM=14.7;
/** A number the way a person writes it: 1,200 and −7. */
const num=(v,d=0)=>{const s=(Math.abs(v)<.5*10**-d?0:v).toFixed(d);const [a,b]=s.replace('-','').split('.');return(s[0]==='-'?'−':'')+a.replace(/\B(?=(\d{3})+$)/g,',')+(b?'.'+b:'')};
/** Clean numbers for an axis, about n of them. */
const ticks=(lo,hi,n)=>{const p=10**Math.floor(Math.log10((hi-lo)/n)),s=[1,2,2.5,5,10].map(k=>k*p).find(s=>(hi-lo)/s<=n+.001),a=[];for(let v=Math.ceil(lo/s-1e-9)*s;v<=hi+s*1e-6;v+=s)a.push(+v.toFixed(6));a.digits=Math.max(0,Math.min(3,-Math.floor(Math.log10(s)+1e-9)+(s/p===2.5?1:0)));return a};
const name=f=>root.T?.whole?f:f.replace('-','\u2011');   // R-410A never breaks across two lines. words.js sees to that where the page has it
/** A unit behind its number: 95°F, but 386 psig. */
const unitOf=u=>u?(/^[°%]/.test(u)?'':' ')+T(u):'';
const PIPE={compressor:'comp',suctionLine:'comp',lineSuction:'comp',dischargeLine:'cond',coil:'cond',condenser:'cond',fanMotor:'cond',txv:'valve',distributor:'valve',lineLiquid:'valve',liquidLine:'valve',drier:'valve',evaporator:'evap',blower:'evap',capTube:'valve',orifice:'valve',piston:'valve'};
let count=0;

/* ---------- the pieces every chart is made of ---------- */
/** Where numbers land on the picture. log: equal steps up the side are equal multiples of absolute pressure, the way these charts are printed. */
function scale(a,b,p,q,log){const g=log?v=>ln(v+ATM):v=>v,u=log?v=>Math.exp(v)-ATM:v=>v,A=g(a),B=g(b),f=v=>p+(g(v)-A)/(B-A)*(q-p);f.back=x=>u(A+(x-p)/(q-p)*(B-A));f.from=a;f.to=b;return f}
/** Hairlines, the numbers beside them, and what the two sides mean. */
function frame(c,xs,ys,xName,yName,o={}){
 const {l,t,W,H,X,Y}=c,R=l+W,B=t+H,yx=o.right?R+7:l-7;
 return ys.map(v=>`<path class="grid" d="M${l} ${r1(Y(v))}H${R}"/><text class="num up" x="${yx}" y="${r1(Y(v))+4}" text-anchor="${o.right?'start':'end'}">${num(v,ys.digits||0)}</text>`).join('')
  +`<path class="axis" d="M${l} ${B}H${R}"/>`+xs.map(v=>`<path class="axis" d="M${r1(X(v))} ${B}v4"/><text class="num on" x="${r1(X(v))}" y="${B+17}" text-anchor="middle">${num(v,xs.digits||0)}</text>`).join('')
  +`<text class="name" x="${o.right?R+c.r-2:2}" y="${t-10}" text-anchor="${o.right?'end':'start'}">${esc(yName)}</text><text class="name" x="${R}" y="${B+33}" text-anchor="end">${esc(xName)}</text>`}
const label=(cls,x,y,text,at='middle')=>`<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${at}">${text}</text>`;
/** Two lines beside a mark: what it is, and its number. */
const pair=(name,value)=>`<tspan>${esc(name)}</tspan> <tspan class="b">${esc(value)}</tspan>`;
const put=(e,a)=>{for(const k in a)e.setAttribute(k,typeof a[k]==='number'?r1(a[k]):a[k])},at=(e,x,y)=>e.setAttribute('transform',`translate(${r1(x)} ${r1(y)})`);
/** A live number on an axis stands where a printed one would be, so the printed ones under it step aside. */
const clearOf=(svg,cls,key,spans)=>{for(const e of svg.querySelectorAll('.num.'+cls)){const v=+e.getAttribute(key)-(key==='y'?4:0),w=key==='y'?8:e.textContent.length*3.6;e.style.visibility=spans.some(([a,b])=>v+w>a&&v-w<b)?'hidden':''}};
/** Look for the x where a rising function reaches a value. */
const find=(f,want,lo,hi)=>{for(let i=0;i<34;i++){const m=(lo+hi)/2;if(f(m)>want)hi=m;else lo=m}return(lo+hi)/2};

/* ---------- pressure and heat ---------- */
function ph(spec,o){
 const fluid=spec.fluid||'R-410A',f=Rig.fluid?.(fluid);if(!f)return null;const dome=f.dome(),big=fluid==='R-410A',leg=PIPE[spec.leg]||spec.leg||PIPE[[].concat(o.leg||[]).find(n=>PIPE[n])]||null;let L=null,first=null,beads=0,trail=null;
 const NAME={comp:T('Compressor'),cond:T('Condenser'),valve:T('Valve'),evap:T('Evaporator')},CORNER=[T('Into the compressor'),T('Out of the compressor'),T('Into the valve'),T('Out of the valve')];
 return{title:T('What happens to a pound of {fluid}',{fluid:name(fluid)}),note:T('Each side of the loop is one part. The wider it is, the more heat it moves.'),pad:{l:34,r:10,t:26,b:40},tall:.8,
  fit:n=>[0,big?170:150,n&&n.suction<(big?52:14)?(big?15:-2):big?45:8,big?780:640],
  sides:([a,b,p,q],l,r,t,B)=>[scale(a,b,l,r),scale(p,q,B,t,true)],
  base(c){
   const {X,Y,l,t,W,H,id}=c,liq=dome.liquid.map(([x,p])=>[X(x),Y(p)]),vap=dome.vapor.map(([x,p])=>[X(x),Y(p)]),top=[X(dome.top[0]),Y(dome.top[1])],B=t+H;
   return`<defs><linearGradient id="${id}w" x1="0" x2="1"><stop offset="0" class="wet"/><stop offset="1" class="wet end"/></linearGradient><linearGradient id="${id}d" x1="0" x2="1"><stop offset="0" class="mix"/><stop offset="1" class="mix end"/></linearGradient><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${B}" y2="${t}"><stop offset="0" class="lo"/><stop offset="1" class="hi"/></linearGradient></defs>`
    +`<g clip-path="url(#${id}c)"><path fill="url(#${id}w)" d="M${l} ${B}${path(liq).replace('M','L')}L${r1(top[0])} ${r1(top[1])}V${t}H${l}Z"/><path fill="url(#${id}d)" d="${path([...liq,top,...vap.slice().reverse()])}Z"/></g>`
    +frame(c,ticks(0,X.to,W<250?3:5),(big?[50,100,200,400,600]:[10,25,50,100,200,400]).filter(p=>p>=Y.from),T('Heat in each pound, Btu'),T('Pressure, psig'))
    +`<g clip-path="url(#${id}c)"><path class="edge" d="${path([...liq,top,...vap.slice().reverse()])}"/></g>`
    +label('zone liq',l+8,t+15,esc(T('Liquid')),'start')+label('zone',l+W-6,B-9,esc(T('Vapor')),'end')+`<g class="was"><path class="ghost"/><text class="name" x="${l+W}" y="${t-10}" text-anchor="end">${esc(T('at the start'))}</text></g>`
    +`<g clip-path="url(#${id}c)"><path class="ghost loop"/><path class="ring"/>${['evap','comp','cond','valve'].map(k=>`<path class="leg ${k}${leg?leg===k?' on':' off':''}"${k==='comp'||k==='valve'?` stroke="url(#${id}g)"`:''}/>`).join('')}${'<circle class="bead" r="2.3"/>'.repeat(4)}</g>`
    +'<text class="zone in" text-anchor="middle"></text>'+['cond','evap'].map(k=>`<text class="lab ${k}" text-anchor="middle"></text>`).join('')+['comp','valve'].map(k=>`<g class="lab ${k}"><text class="a" text-anchor="end"></text><text class="b" y="15" text-anchor="end"></text></g>`).join('')
    +[1,2,3,4].map(i=>`<g class="dot ${i===1||i===4?'low':'high'}"><circle r="8.5"/><text y="4" text-anchor="middle">${i}</text></g>`).join('')},
  live(c,n){
   const {X,Y,t,H,l,W,svg}=c,q=s=>svg.querySelector(s),run=n&&n.head-n.suction>4&&[n.suctionT,n.discharge,n.liquidT].every(Number.isFinite);svg.classList.toggle('idle',!run);L=run?f.loop(n):null;if(!run){trail=null;return}
   const {one,two,three,four}=L,P=o=>[X(o.h),Y(o.p)],a=P(one),b=P(two),d=P(three),e=P(four),sq=L.squeeze.map(([x,p])=>[X(x),Y(p)]),D={evap:path([e,a]),comp:path(sq),cond:path([b,d]),valve:path([d,e])},all=path([...sq,d,e])+'Z';
   for(const k in D)q('.leg.'+k).setAttribute('d',D[k]);q('.ring').setAttribute('d',all);const g=q(`#${c.id}g`);put(g,{y1:a[1],y2:b[1]});
   if(!first)first=[L,all];const g0=first[0],moved=Math.abs(g0.two.p-two.p)>9||Math.abs(g0.one.p-one.p)>4||Math.abs(g0.one.h-one.h)>1.5||Math.abs(g0.three.h-three.h)>1.5;
   const was=q('.was');was.style.display=moved?'':'none';if(moved&&!was._d)was.firstChild.setAttribute('d',was._d=`M${r1(l+W-was.lastChild.getComputedTextLength()-24)} ${t-14}h16`);/* the short line stands right before its words, in any language */q('.loop').setAttribute('d',moved?path([...g0.squeeze.map(([x,p])=>[X(x),Y(p)]),P(g0.three),P(g0.four)])+'Z':'M0 0');
   [a,b,d,e].forEach((p,i)=>at(svg.querySelectorAll('.dot')[i],p[0],p[1]));
   const mid=(b[0]+d[0])/2,B=t+H,{picks,work,gives}=L.shown,set=(s,x,y,html)=>{const m=q(s);put(m,{x,y});if(m._s!==html){m._s=html;m.innerHTML=html}},over=b[1]-13>=t+5,dn=e[1]+23<B-4?e[1]+23:e[1]-13;
   /** Beside each coil: its name and what it does with the heat. Never off the edge of the chart. */
   const long=(name,say,x)=>{const w=(name.length+say.length+1)*6.7/2;return[pair(name,say),clamp(x,l+w,Math.max(l+w,l+W+8-w)),w]},[ct,cx0,cw]=long(NAME.cond,T('gives off {n} Btu',{n:num(gives)}),mid),[et,ex]=long(NAME.evap,T('picks up {n} Btu',{n:num(picks)}),(e[0]+a[0])/2),cy=over?b[1]-13:b[1]+22;
   // High up, the condenser's name meets the word in the corner. It moves over, and where there is no room to, the word goes.
   const corner=l+50,near=cy<t+29,cxx=near?clamp(cx0,Math.min(corner+cw,l+W+8-cw),l+W+8-cw):cx0;q('.zone.liq').style.display=near&&cxx-cw<corner-4?'none':'';set('.lab.cond',cxx,cy,ct);set('.lab.evap',ex,dn,et);
   const side=(k,x,y,v)=>{const m=q('.lab.'+k);at(m,x,y);const [i,j]=m.children;i.textContent=NAME[k];j.textContent=v};
   // The compressor is named inside the loop, beside its own line. The valve stands outside on the left, and says less where there is less room.
   const my=(a[1]+b[1])/2,cx=Math.min(...sq.slice(2,6).map(p=>p[0]))-11,high=e[1]-d[1]>42,none=T('no change'),left=d[0]-10;side('comp',cx,my-2,T('adds {n} Btu',{n:num(work)}));side('valve',Math.max(left,l+36),my-(left<l+none.length*6.7?-4:2),left<l+none.length*6.7?'':none);for(const k of ['comp','valve'])q('.lab.'+k).style.display=high?'':'none';
   const zy=B-9;set('.zone.in',(X(dome.liquid[4][0])+X(dome.vapor[4][0]))/2,zy,zy-dn>14||dn<e[1]?esc(T(W>210?'Part liquid, part vapor':'Boiling')):'');
   trail=[...sq,d,e,sq[0]];let sum=0;trail.d=trail.map((p,i)=>sum+=i?Math.hypot(p[0]-trail[i-1][0],p[1]-trail[i-1][1]):0)},
  /** Four beads ride around the loop, always the way the refrigerant goes. */
  tick(c,dt){if(!trail)return;beads=(beads+dt*34)%trail.d.at(-1);const all=trail.d.at(-1);c.svg.querySelectorAll('.bead').forEach((b,i)=>{const s=(beads+i*all/4)%all;let k=1;while(k<trail.d.length-1&&trail.d[k]<s)k++;const w=(s-trail.d[k-1])/Math.max(.01,trail.d[k]-trail.d[k-1]);put(b,{cx:trail[k-1][0]+(trail[k][0]-trail[k-1][0])*w,cy:trail[k-1][1]+(trail[k][1]-trail[k-1][1])*w})})},
  read(c,x,y){
   const H=c.X.back(x),p=c.Y.back(y),s=p<f.critical.p-6?f.share(p,H):null,rows=[[num(H)+' Btu',T('in each pound')]];
   if(s>0&&s<1)return[`${num(p)} psig, ${num(f.tsat(p))}°F`,[[num(s*100)+'%',T('of it is vapor')],...rows]];
   if(s===null)return[`${num(p)} psig`,rows];
   const edge=f.tsat(p),t=s<=0?find(v=>f.at(v,p).h,H,-90,edge-.05):find(v=>f.at(v,p).h,H,edge+.05,420);return[`${num(p)} psig, ${num(t)}°F`,[[num(Math.abs(t-edge))+'°F',s<=0?T('of subcooling'):T('of superheat')],...rows]]},
  spots(c){return L?[L.one,L.two,L.three,L.four].map((o,i)=>({x:c.X(o.h),y:c.Y(o.p),name:`${i+1}. ${CORNER[i]}`})):[]},
  table(){return L?{head:[T('Where'),T('Pressure'),T('Temperature'),T('Heat in a pound')],rows:[L.one,L.two,L.three,L.four].map((o,i)=>[`${i+1}. ${CORNER[i]}`,num(o.p)+' psig',num(o.t)+'°F',num(o.h)+' Btu'])}:null},
  say(){return L?T('Pressure and heat chart for {fluid}. The machine runs between {low} and {high} psig. Each pound picks up {in} Btu in the evaporator, takes in {work} from the compressor and gives off {out} in the condenser.',{fluid,low:num(L.one.p),high:num(L.two.p),in:num(L.shown.picks),work:num(L.shown.work),out:num(L.shown.gives)}):T('Pressure and heat chart for {fluid}, with the edge of boiling drawn as a dome.',{fluid})}}}

/* ---------- pressure and boiling point ---------- */
function pt(spec,o){
 const fluid=spec.fluid||'R-410A',f=Rig.fluid?.(fluid);if(!f)return null;const big=fluid==='R-410A';let N=null;const ok=v=>Number.isFinite(v);
 const gap=(a,b)=>Math.round(a)-Math.round(b);
 return{title:T('Where {fluid} boils',{fluid:name(fluid)}),note:T('On the line it boils. To the right it is all vapor. To the left it is all liquid.'),pad:{l:34,r:12,t:26,b:40},tall:.8,
  fit:n=>{const lo=Math.min(20,Math.floor(((n?.evap??40)-14)/20)*20),hi=Math.min(f.hot,Math.max(140,Math.ceil(((n?.cond??110)+10)/20)*20));return[lo,hi,0,Math.ceil((f.sat(hi).p+5)/100)*100]},
  sides:([a,b,p,q],l,r,t,B)=>[scale(a,b,l,r),scale(p,q,B,t)],
  base(c){
   const {X,Y,l,t,W,H,id}=c,B=t+H,pts=[];for(let v=X.from;v<=X.to+.01;v+=(X.to-X.from)/48)pts.push([X(v),Y(f.sat(Math.min(v,f.hot)).p)]);
   return`<defs><linearGradient id="${id}w" x1="0" x2="1" y1="0" y2=".6"><stop offset="0" class="wet"/><stop offset="1" class="wet end"/></linearGradient></defs><path fill="url(#${id}w)" d="${path(pts)}V${t}H${l}Z"/>`
    +frame(c,ticks(X.from,X.to,W<250?4:6),ticks(0,Y.to,5),T('Temperature, °F'),T('Pressure, psig'))+`<path class="curve" d="${path(pts)}"/>`
    +label('zone',l+8,t+15,esc(T('Liquid')),'start')+label('zone',l+W-6,B-10,esc(T('Vapor')),'end')
    +['low','high'].map(k=>`<path class="drop ${k}"/><path class="bar ${k}"/>`).join('')+['low','high'].map(k=>`<g class="end ${k}"><circle r="4.5"/></g><g class="spot ${k}"><circle r="6"/></g><g class="pill x ${k}"><rect y="-10" height="20" rx="5"/><text y="4" text-anchor="middle"></text></g><g class="pill y ${k}"><rect y="-10" height="20" rx="5"/><text y="4" text-anchor="end"></text></g><text class="lab ${k}"></text>`).join('')},
  live(c,n){
   const {X,Y,l,t,W,H,svg}=c,B=t+H,q=s=>svg.querySelector(s),under={x:[],y:[]};N=n;
   const side=(k,p,sat,pipe,name)=>{const on=ok(p)&&p>-14;for(const e of svg.querySelectorAll('.'+k))e.style.display=on?'':'none';if(!on)return;
    const at0=ok(sat)?sat:f.tsat(p),x=X(at0),y=Y(p),x2=ok(pipe)?clamp(X(pipe),l,l+W):x,g=ok(pipe)?Math.abs(gap(pipe,at0)):0;at(q('.spot.'+k),x,y);at(q('.end.'+k),x2,y);q('.end.'+k).style.display=ok(pipe)&&Math.abs(x2-x)>5?'':'none';
    q('.bar.'+k).setAttribute('d',`M${r1(x)} ${r1(y)}H${r1(x2)}`);q('.drop.'+k).setAttribute('d',`M${l} ${r1(y)}H${r1(Math.min(x,x2))}M${r1(x)} ${r1(y)}V${B}`);
    const pill=(s,px,py,text,end)=>{const e=q(`.pill.${s}.${k}`),m=e.lastChild,w=text.length*7+10;at(e,px,py);m.textContent=text;put(e.firstChild,{x:end?-w+4:-w/2,width:w});under[s].push(s==='x'?[px-w/2-2,px+w/2+2]:[py-11,py+11])};pill('x',x,B+13,num(at0)+'°');pill('y',l-6,y,num(p),true);
    const s=q('.lab.'+k);if(ok(pipe)&&g>0){s.innerHTML=pair(name,g+'°F');const right=k==='low',wide=name.length*6.6+44;const px=right?x2+12:x2-12,fits=right?px+wide<l+W:px-wide>l;put(s,{x:fits?px:right?l+W:l+4,y:fits?y+4:y-13});s.setAttribute('text-anchor',fits?right?'start':'end':right?'end':'start')}else s.textContent=''};
   side('low',n?.suction,n?.evap,n?.suctionT,T('Superheat'));side('high',n&&n.head-n.suction>4?n.head:NaN,n?.seenCond??n?.cond,n?.liquidT,T('Subcooling'));clearOf(svg,'on','x',under.x);clearOf(svg,'up','y',under.y)},
  read(c,x){const v=clamp(c.X.back(x),c.X.from,c.X.to),p=f.sat(Math.min(v,f.hot)).p;return[`${num(v)}°F`,[[num(p)+' psig',T('is where it boils')]],c.Y(p)]},
  spots(c){const a=[];if(N&&ok(N.suction))a.push({x:c.X(N.evap??f.tsat(N.suction)),y:c.Y(N.suction),name:T('Low side')});if(N&&ok(N.head))a.push({x:c.X(N.seenCond??N.cond??f.tsat(N.head)),y:c.Y(N.head),name:T('High side')});return a},
  table(){const a=[];if(!N)return null;for(const [k,p,s,pipe,name] of [[T('Low side'),N.suction,N.evap,N.suctionT,T('superheat')],[T('High side'),N.head,N.seenCond??N.cond,N.liquidT,T('subcooling')]])if(ok(p)){const b=s??f.tsat(p);a.push([k,num(p)+' psig',num(b)+'°F',ok(pipe)?num(pipe)+'°F':'',ok(pipe)?`${num(Math.abs(gap(pipe,b)))}°F ${name}`:''])}return{head:[T('Where'),T('Pressure'),T('Boils at'),T('Pipe'),T('Difference')],rows:a}},
  say(){return N&&ok(N.suction)?T('Pressure and boiling point of {fluid}. On the low side, {low} psig boils at {cold}°F. On the high side, {high} psig condenses at {hot}°F.',{fluid,low:num(N.suction),cold:num(N.evap??f.tsat(N.suction)),high:num(N.head),hot:num(N.seenCond??N.cond??f.tsat(N.head))}):T('Pressure and boiling point of {fluid}.',{fluid})}}}

/* ---------- moist air ---------- */
function psych(spec,o){
 const A=Rig.air;if(!A?.holds)return null;const P=14.696,ws=A.holds,gr=(t,rh)=>{const w=ws(t),pw=P*w/(.621945+w)*rh/100;return 7000*.621945*pw/(P-pw)},fromWet=(db,wb)=>((1093-.556*wb)*ws(wb)-.24*(db-wb))/(1093+.444*db-wb);
 let pts=[];const own=!spec.points;
 /** Room air from its two temperatures, and supply air from how much the coil took out: cooling first, then water. A coil warmer than the dew point of the room takes out none, and one a little colder is wet only in places. */
 function points(n){
  if(!own)return spec.points.map(p=>{const v=k=>o.val(p[k]),db=v('db'),w=p.rh!==undefined?gr(db,v('rh'))/7000:p.wb!==undefined?fromWet(db,v('wb')):p.dew!==undefined?ws(v('dew')):v('grains')/7000;return Number.isFinite(db)&&Number.isFinite(w)?{name:T(p.name),...A.state(db,w)}:null}).filter(Boolean);
  if(!n||![n.indoor,n.wet,n.supply].every(Number.isFinite))return[];const room=A.state(n.indoor,Math.max(.0005,fromWet(n.indoor,Math.min(n.wet,n.indoor)))),shr=n.shr??clamp(.75+.026*((n.indoor-n.wet)-13),.5,1),wets=Number.isFinite(n.evap)?clamp((room.dew-n.evap)/3,0,1):1,drop=wets*(1-shr)/shr*1.08*Math.max(0,n.indoor-n.supply)/.68;
  return[{name:T('Room air'),...room},{name:T('Supply air'),...A.state(n.supply,Math.max(.0005,room.w-drop/7000))}]}
 return{title:T('What the coil does to the air'),note:T('Left is cooler, down is drier. Each curve is one relative humidity.'),pad:{l:12,r:36,t:26,b:40},tall:.8,
  fit:n=>{const p=points(n),db=p.map(q=>q.db),g=p.map(q=>q.grains);return[Math.min(40,Math.floor((Math.min(50,...db)-6)/10)*10),Math.max(100,Math.ceil((Math.max(90,...db)+4)/10)*10),0,Math.max(120,Math.ceil((Math.max(0,...g)+18)/20)*20)]},
  sides:([a,b,p,q],l,r,t,B)=>[scale(a,b,l,r),scale(p,q,B,t)],
  base(c){
   const {X,Y,l,t,W,H,id}=c,B=t+H,curve=rh=>{const a=[];for(let v=X.from;v<=X.to+.01;v+=1){const g=gr(v,rh);a.push([X(v),Y(g)]);if(g>Y.to)break}return a},full=curve(100);
   const tag=(rh,text)=>{const v=clamp(find(q=>gr(q,rh),Y.to*.9,X.from,X.to),X.from,X.to-9),x=X(v),y=Y(gr(v,rh));return`<text class="rh" x="${r1(x)}" y="${r1(y)}" dx="5" dy="11">${text}</text>`};
   return`<defs><linearGradient id="${id}w" x1="0" x2="1" y1="0" y2="1"><stop offset="0" class="wet"/><stop offset="1" class="wet end"/></linearGradient><linearGradient id="${id}g" gradientUnits="userSpaceOnUse"><stop offset="0" class="hi"/><stop offset="1" class="lo"/></linearGradient></defs><g clip-path="url(#${id}c)"><path fill="url(#${id}w)" d="${path(full)}L${l+W} ${t}V${B}H${l}Z"/></g>`
    +frame(c,ticks(X.from,X.to,W<250?4:6),ticks(0,Y.to,6),T('Air temperature, °F'),T('Water, grains a pound'),{right:true})
    +`<g clip-path="url(#${id}c)">${[20,40,60,80].map(rh=>`<path class="humid" d="${path(curve(rh))}"/>`).join('')}<path class="curve" d="${path(full)}"/></g>`+[80,60,40,20].map(rh=>tag(rh,rh+'%')).join('')+tag(100,'100%').replace('dx="5" dy="11"','dx="-7" dy="2" text-anchor="end"')
    +`<path class="dewline"/><g class="pill dew"><rect y="-10" height="20" rx="5"/><text y="4" text-anchor="middle"></text></g><path class="ring"/><path class="leg go" stroke="url(#${id}g)"/>`+(own?[0,1]:spec.points).map((p,i)=>`<g class="spot ${i?'low':'high'}"><circle r="6.5"/></g><text class="lab p${i}"></text>`).join('')},
  live(c,n){
   const {X,Y,l,t,W,H,svg}=c,q=s=>svg.querySelector(s);pts=points(n);const spots=svg.querySelectorAll('.spot');spots.forEach((e,i)=>e.style.display=pts[i]?'':'none');if(!pts.length)return;
   const xy=pts.map(p=>[X(p.db),Y(p.grains)]);
   const line=spec.line===false?'M0 0':path(xy);q('.leg.go').setAttribute('d',line);q('.ring').setAttribute('d',line);const g=q(`#${c.id}g`);if(xy[1])put(g,{x1:xy[0][0],y1:xy[0][1],x2:xy[1][0],y2:xy[1][1]});
   const d=pts[0].dew,dx=X(d),dy=xy[0][1],show=d>X.from;q('.dewline').setAttribute('d',show?`M${r1(xy[0][0])} ${r1(dy)}H${r1(dx)}V${t+H}`:'M0 0');const e=q('.pill.dew');e.style.display=show?'':'none';const taken=xy.map(([x,y])=>[x-9,y-9,x+9,y+9]);if(show){const text=T('dew point {n}°',{n:num(d)}),w=text.length*6.5+12,x=Math.max(dx,l+w/2);at(e,x,t+H-12);e.lastChild.textContent=text;put(e.firstChild,{x:-w/2,width:w});taken.push([x-w/2-3,t+H-25,x+w/2+3,t+H])}
   const lines=show?[[[xy[0][0],dy],[dx,dy]],[[dx,dy],[dx,t+H]]]:[];if(xy[1]&&spec.line!==false)lines.push(xy.slice(0,2));/* does the line run through the box? */const through=(b,[[x1,y1],[x2,y2]])=>{for(let k=0;k<=24;k++){const x=x1+(x2-x1)*k/24,y=y1+(y2-y1)*k/24;if(x>b[0]-1&&x<b[2]+1&&y>b[1]+2&&y<b[3])return true}return false};
   // Each name takes the first place beside its mark that is free: not on the dew point, not on another name, not on a line, and not off the chart. Where nothing is free of the lines, one may run behind it.
   const tags=[...svg.querySelectorAll('text.rh')].map(e=>{const v=k=>+e.getAttribute(k)||0,x=v('x')+v('dx')-(e.getAttribute('text-anchor')==='end'?30:0),y=v('y')+v('dy');return[x,y-11,x+30,y+3]});   // the 20%, 40% and so on along the curves
   xy.forEach(([x,y],i)=>{
    at(spots[i],x,y);const s=q('.lab.p'+i),wide=(pts[i].name.length+5)*6.8,box=([px,py,a])=>{const x0=px-(a==='end'?wide:a==='middle'?wide/2:0);return[x0,py-12,x0+wide,py+4]},free=o=>{const b=box(o);return b[0]>=l+2&&b[2]<=l+W+30&&b[1]>=t-2&&b[3]<=t+H-3&&!taken.some((k,j)=>j!==i&&b[0]<k[2]&&b[2]>k[0]&&b[1]<k[3]&&b[3]>k[1])};
    const R=[x+12,y+5,'start'],Lf=[x-12,y+5,'end'],up=[clamp(x,l+wide/2+2,l+W-wide/2),y-14,'middle'],dn=[up[0],y+24,'middle'],upL=[x-4,y-14,'end'],upR=[x+4,y-14,'start'],dnL=[x-9,y+22,'end'],dnR=[Math.max(x+9,show?dx+7:0),y+22,'start'],all=i?[Lf,upL,up,dnR,dnL,dn,upR,R]:[R,upR,up,dnR,dn,upL,dnL,Lf],clean=o=>free(o)&&!lines.some(q=>through(box(o),q))&&!tags.some(k=>{const b=box(o);return b[0]<k[2]&&b[2]>k[0]&&b[1]<k[3]&&b[3]>k[1]}),[px,py,a]=all.find(clean)||all.find(free)||up;s.innerHTML=pair(pts[i].name,num(pts[i].db)+'°F');put(s,{x:px,y:py});s.setAttribute('text-anchor',a);taken.push(box([px,py,a]))})},
  read(c,x,y){const db=c.X.back(x),w=c.Y.back(y)/7000;if(w>ws(db)||w<=0)return[`${num(db)}°F`,[[num(ws(db)*7000),T('grains is all it can hold')]]];const s=A.state(db,w);return[`${num(db)}°F, ${num(s.rh)}%`,[[num(s.dew)+'°F',T('dew point')],[num(s.grains),T('grains of water a pound')]]]},
  spots(c){return pts.map(p=>({x:c.X(p.db),y:c.Y(p.grains),name:p.name}))},
  table(){return pts.length?{head:[T('Air'),T('Temperature'),T('Humidity'),T('Dew point'),T('Water')],rows:pts.map(p=>[p.name,num(p.db)+'°F',num(p.rh)+'%',num(p.dew)+'°F',T('{n} grains',{n:num(p.grains)})])}:null},
  say(){return pts.length?T('Moist air chart.')+' '+pts.map(p=>T('{name}: {t}°F, {rh}% humidity, dew point {dew}°F.',{name:p.name,t:num(p.db),rh:num(p.rh),dew:num(p.dew)})).join(' '):T('Moist air chart.')}}}

/* ---------- any two numbers ---------- */
/** A gentle bend through measured points that never swings past them. */
function bend(p){const n=p.length;if(n<3)return path(p);const d=[],m=[];for(let i=0;i<n-1;i++)d.push((p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]||1e-6));m.push(d[0]);for(let i=1;i<n-1;i++)m.push(d[i-1]*d[i]<=0?0:3*(p[i+1][0]-p[i-1][0])/((2*p[i+1][0]-p[i][0]-p[i-1][0])/d[i-1]+(p[i+1][0]+p[i][0]-2*p[i-1][0])/d[i]));m.push(d[n-2]);
 return p.reduce((s,q,i)=>{if(!i)return`M${r1(q[0])} ${r1(q[1])}`;const a=p[i-1],w=(q[0]-a[0])/3;return s+`C${r1(a[0]+w)} ${r1(a[1]+m[i-1]*w)} ${r1(q[0]-w)} ${r1(q[1]-m[i]*w)} ${r1(q[0])} ${r1(q[1])}`},'')}
function xy(spec,o){
 const [xn,xu,x0,x1]=spec.x||[],[yn,yu,y0,y1]=spec.y||[],lines=(spec.lines||[]).slice(0,4).map(s=>({...s}));let D=null;
 /** A line with `vary` comes from the machine as it stands now, so it moves when something else about the machine changes. */
 const work=()=>{for(const s of lines)if(s.vary){s.pts=[];for(let i=0;i<=24;i++){const x=x0+(x1-x0)*i/24,y=o.at?.(s.vary,x,s.read);if(Number.isFinite(y))s.pts.push([x,y])}}};work();
 if(![x0,x1,y0,y1].every(Number.isFinite)||!lines.length||lines.some(s=>!(s.pts?.length>1)))return null;
 /** Is this reading outside the chart? A hair over the edge is still on it. */
 const gone=d=>d[0]<x0-(x1-x0)*.01||d[0]>x1+(x1-x0)*.01||d[1]<y0-(y1-y0)*.01||d[1]>y1+(y1-y0)*.01;
 const unit=(n,u)=>T(n)+(u?', '+T(u):''),val=(pts,x)=>{if(x<pts[0][0]||x>pts.at(-1)[0])return null;let i=1;while(i<pts.length-1&&pts[i][0]<x)i++;const [a,p]=pts[i-1],[b,q]=pts[i];return p+(q-p)*(x-a)/(b-a||1)},fine=a=>Math.max(0,Math.ceil(1-Math.log10(a[1]-a[0])-1e-9)),yt=ticks(y0,y1,5),yd=fine(yt),xd=fine(ticks(x0,x1,5));   // a reading is told one step finer than the axis is numbered
 return{title:T(spec.title||''),note:spec.note?T(spec.note):'',pad:{l:12+Math.max(...yt.map(v=>num(v,yt.digits).length))*7.2,r:14,t:26,b:40},tall:.8,
  fit(){work();return[x0,x1,y0,y1,...lines.flatMap(s=>s.vary?s.pts.filter((p,i)=>i%8===0).map(p=>r1(p[1]*20)):[])]},sides:([a,b,p,q],l,r,t,B)=>[scale(a,b,l,r),scale(p,q,B,t)],
  base(c){
   const {X,Y,l,t,W,H,id}=c,ends=lines.map((s,i)=>({i,y:Y(s.pts.at(-1)[1]),x:X(s.pts.at(-1)[0])})),apart=lines.length>1&&ends.every(a=>ends.every(b=>a===b||Math.abs(a.y-b.y)>26||Math.abs(a.x-b.x)>90));c.named=apart;
   return frame(c,ticks(x0,x1,W<250?4:5),ticks(y0,y1,5),unit(xn,xu),unit(yn,yu))+`<g clip-path="url(#${id}c)">${lines.map((s,i)=>{const p=s.pts.map(([x,y])=>[X(x),Y(y)]),d=spec.smooth||s.smooth?bend(p):path(p);return(lines.length===1?`<path class="wash" d="${d}L${r1(p.at(-1)[0])} ${t+H}H${r1(p[0][0])}Z"/>`:'')+`<path class="line s${i+1}" d="${d}"/>`}).join('')}</g>`
    +(spec.limits||[]).map(m=>`<path class="limit" d="M${l} ${r1(Y(m.y))}H${l+W}"/>`+label('lab',l+W-2,Y(m.y)-6,pair(T(m.name),num(m.y,yd)+unitOf(yu)),'end')).join('')
    +(apart?ends.map(e=>{const s=lines[e.i],p=s.pts.at(-2),fall=(e.y-Y(p[1]))/Math.max(1,e.x-X(p[0])),[dx,dy]=fall>1?[-12,3]:fall>.02?[-2,18]:[-4,-9];return label('lab',Math.min(e.x,l+W)+dx,clamp(e.y+dy,t+12,t+H-6),`<tspan class="b">${esc(T(s.name))}</tspan>`,'end')}).join(''):'')
    +'<path class="drop now"/><g class="spot now"><circle r="6"/></g><text class="lab dotname"></text>'},
  live(c){
   const {X,Y,l,t,W,H,svg}=c,q=s=>svg.querySelector(s),d=spec.dot&&spec.dot.map(k=>o.val(k)),on=d&&d.every(Number.isFinite);D=on?d:null;for(const e of [q('.spot.now'),q('.drop.now'),q('.dotname')])e.style.display=on?'':'none';if(!on)return;
   const x=X(clamp(d[0],x0,x1)),y=Y(clamp(d[1],y0,y1)),s=q('.dotname'),right=x<l+W*.62,far=gone(d);at(q('.spot.now'),x,y);
   // A reading that is not on this chart gets no dot, because a dot would say a number that is wrong. An arrow at the edge shows which way it lies.
   q('.spot.now').style.display=far?'none':'';const [ax,ay]=far?[d[0]<x0?-1:d[0]>x1?1:0,d[1]<y0?1:d[1]>y1?-1:0]:[0,0],turn=Math.atan2(ay,ax),tip=(a,r)=>`${r1(x+Math.cos(turn+a)*r)} ${r1(y+Math.sin(turn+a)*r)}`;
   q('.drop.now').setAttribute('d',far?`M${tip(Math.PI,22)}L${tip(0,-3)}M${tip(2.5,10)}L${tip(0,-3)}L${tip(-2.5,10)}`:`M${l} ${r1(y)}H${r1(x)}V${t+H}`);q('.drop.now').classList.toggle('far',!!far);
   s.innerHTML=pair(T(spec.dotName||'Now'),num(d[1],yd)+unitOf(yu))+(far?` <tspan>${esc(T('off this chart'))}</tspan>`:'');const busy=v=>(spec.limits||[]).some(m=>Math.abs(Y(m.y)-6-v)<16||Math.abs(Y(m.y)-v+4)<9),py=[y-10,y+20,y+34,y-24].find(v=>v>t+12&&v<t+H-4&&!busy(v))??y-10;put(s,{x:right?x+12:x-12,y:py});s.setAttribute('text-anchor',right?'start':'end')},
  key:c=>lines.length>1&&!c.named?lines.map((s,i)=>['s'+(i+1),T(s.name)]):null,
  read(c,x){const v=clamp(c.X.back(x),x0,x1),rows=lines.map((s,i)=>[val(s.pts,v),T(s.name),'s'+(i+1)]).filter(r=>r[0]!==null).map(([n,name,k])=>[num(n,yd)+unitOf(yu),lines.length>1?name:yu?'':T(yn),k]);return[num(v,xd)+unitOf(xu),rows,lines.length===1&&rows.length?c.Y(val(lines[0].pts,v)):null]},
  spots(c){return D&&!gone(D)?[{x:c.X(D[0]),y:c.Y(D[1]),name:T(spec.dotName||'Now')}]:[]},
  table(){const xs=lines.some(s=>s.vary)?ticks(x0,x1,8):[...new Set(lines.flatMap(s=>s.pts.map(p=>p[0])))].sort((a,b)=>a-b);return{head:[unit(xn,xu),...lines.map(s=>lines.length>1?T(s.name):unit(yn,yu))],rows:xs.map(x=>[num(x,xd),...lines.map(s=>{const v=val(s.pts,x);return v===null?'':num(v,yd)})])}},
  say(){return T('Chart: {title}.',{title:T(spec.title||'')})+(D?` ${T(spec.dotName||'Now')}: ${T(xn)} ${num(D[0],xd)+unitOf(xu)}, ${T(yn)} ${num(D[1],yd)+unitOf(yu)}${gone(D)?', '+T('off this chart'):''}.`:'')}}}

const KIND={ph,pt,psych,xy};
/** What a chart was asked for, whichever way it was written. */
const given=spec=>{if(typeof spec==='string'){const [kind,fluid]=spec.split(':');return fluid?{kind,fluid}:{kind}}return{...spec,kind:spec?.kind||'xy'}};

/* ---------- the chart on the page ---------- */
function chart(box,want,o={}){
 const spec=given(want),val=k=>typeof k==='number'?k:typeof k==='string'?o.val?.(k):undefined,k=KIND[spec.kind]?.(spec,{...o,val});if(!k)return null;
 const now=()=>spec.at?Object.fromEntries(Object.entries(spec.at).map(([a,b])=>[a,val(b)])):o.now?.(),fig=h('figure','chart chart-'+spec.kind),cap=h('figcaption'),plot=h('div','chart-plot'),tip=h('div','chart-tip'),more=h('details','chart-table'),sum=h('summary','',T('See it as numbers')),tab=h('div','chart-scroll'),key=h('p','chart-key'),heard=h('p','chart-said');
 const title=spec.title&&spec.kind!=='xy'?T(spec.title):k.title,note=spec.note&&spec.kind!=='xy'?T(spec.note):k.note;if(title)cap.append(h('b','',title));if(note)cap.append(h('span','',note));cap.append(key);key.hidden=true;
 plot.tabIndex=0;plot.setAttribute('role','img');tip.hidden=true;heard.setAttribute('role','status');more.append(sum,tab);fig.append(cap,plot,more,heard);box.append(fig);
 const c={id:'ch'+(++count),svg:null};let dom='',raf=0,cost=0,last=0,dead=false,held=null;
 /** As tall as suits its width. `high` is the most it may take. */
 const tall=w=>Math.round(clamp(w*k.tall,Math.min(230,o.high||230),o.high||330));
 function base(n){
  const w=Math.max(200,Math.round(plot.clientWidth||320)),p=k.pad,height=tall(w),d=k.fit(n),[X,Y]=k.sides(d,p.l,w-p.r,p.t,height-p.b);dom=[w,height,...d].join();fig.classList.toggle('snug',w>=288);
  Object.assign(c,{w,h:height,l:p.l,t:p.t,r:p.r,W:w-p.l-p.r,H:height-p.t-p.b,X,Y});
  plot.innerHTML=`<svg viewBox="0 0 ${w} ${height}" width="${w}" height="${height}" aria-hidden="true"><clipPath id="${c.id}c"><rect x="${p.l}" y="${p.t}" width="${c.W}" height="${c.H}"/></clipPath>${k.base(c)}<g class="cross"><path/><circle r="4"/></g></svg>`;c.svg=plot.firstChild;plot.append(tip);
  const names=k.key?.(c);key.hidden=!names;key.textContent='';for(const [cls,name] of names||[]){const s=h('span','',name);s.prepend(h('i',cls));key.append(s)}}
 function draw(){
  raf=0;if(dead)return;const t0=performance.now(),n=now(),w=Math.max(200,Math.round(plot.clientWidth||320)),d=k.fit(n);if(!c.svg||dom!==[w,tall(w),...d].join())base(n);
  k.live(c,n);const said=k.say();if(plot._s!==said){plot._s=said;plot.setAttribute('aria-label',said+' '+T('Arrow keys read it point by point.'))}if(more.open)table();more.hidden=!k.table();if(held)point(...held);last=performance.now();cost=last-t0}
 /** At most once a frame, and never so often that drawing takes more than a third of a slow machine's time. */
 function update(){if(raf||dead)return;const wait=cost*2-(performance.now()-last);raf=wait>4?setTimeout(()=>{raf=requestAnimationFrame(draw)},wait):requestAnimationFrame(draw)}
 function table(){const t=k.table();tab.textContent='';if(!t)return;const e=h('table'),r=h('tr');for(const x of t.head){const q=h('th','',x);q.scope='col';r.append(q)}const b=h('tbody');for(const row of t.rows){const q=h('tr');row.forEach((x,i)=>{const d=h(i?'td':'th','',x);if(!i)d.scope='row';q.append(d)});b.append(q)}const hd=h('thead');hd.append(r);e.append(hd,b);tab.append(e);tab.tabIndex=tab.scrollWidth>tab.clientWidth+1?0:-1}
 more.addEventListener('toggle',()=>{if(more.open)table()});
 /** Read one spot: a crosshair and a small note beside it. */
 function point(x,y,name){
  held=[x,y,name];x=clamp(x,c.l,c.l+c.W);y=clamp(y,c.t,c.t+c.H);const [head,rows,snap]=k.read(c,x,y);if(Number.isFinite(snap))y=snap;const g=c.svg.querySelector('.cross');g.classList.add('on');g.firstChild.setAttribute('d',`M${r1(x)} ${c.t}V${c.t+c.H}`+(Number.isFinite(snap)||spec.kind==='xy'?'':`M${c.l} ${r1(y)}H${c.l+c.W}`));put(g.lastChild,{cx:x,cy:y});g.lastChild.style.display=spec.kind==='xy'&&!Number.isFinite(snap)?'none':'';
  tip.textContent='';if(name)tip.append(h('em','',name));tip.append(h('b','',head));for(const [v,t,cls] of rows){const p=h('span');if(cls&&rows.length>1)p.append(h('i',cls));p.append(h('strong','',v),' '+t);tip.append(p)}tip.hidden=false;
  const w=tip.offsetWidth,hh=tip.offsetHeight,left=x+14+w<c.w?x+14:Math.max(0,x-14-w),top=clamp(y-hh-12<0?y+14:y-hh-12,0,Math.max(0,c.h-hh));tip.style.transform=`translate(${r1(left)}px,${r1(top)}px)`}
 let saying=0;/** Someone who cannot see the note hears it, once the arrow key rests. */
 const speak=()=>{clearTimeout(saying);saying=setTimeout(()=>{if(held)heard.textContent=[...tip.children].map(e=>e.textContent.trim()).filter(Boolean).join(', ')},250)};
 const leave=()=>{held=null;tip.hidden=true;c.svg?.querySelector('.cross').classList.remove('on');step=-1};let step=-1;
 const spotAt=e=>{const r=c.svg.getBoundingClientRect();return[(e.clientX-r.left)*c.w/r.width,(e.clientY-r.top)*c.h/r.height]};
 plot.addEventListener('pointermove',e=>{if(!c.svg||e.pointerType==='touch'&&!e.buttons)return;point(...spotAt(e))});plot.addEventListener('pointerdown',e=>{if(c.svg)point(...spotAt(e))});plot.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')leave()});plot.addEventListener('blur',leave);
 plot.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(e.key==='Escape'&&held){e.stopPropagation();leave();return}if(!d||!c.svg)return;const s=k.spots(c);e.preventDefault();e.stopPropagation();
  if(s.length>1){step=(step+d+s.length)%s.length;point(s[step].x,s[step].y,s[step].name)}else{const x=(held?held[0]:c.l+c.W/2)+d*c.W/24;point(clamp(x,c.l,c.l+c.W),c.t+c.H/2)}speak()});
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(Math.abs((c.w||0)-Math.max(200,Math.round(plot.clientWidth)))>1)update()}):null;ro?.observe(plot);draw();
 return{el:fig,kind:spec.kind,update,draw,say:()=>k.say(),tick:dt=>{if(!dead&&c.svg)k.tick?.(c,dt)},off(){dead=true;ro?.disconnect();fig.remove()}}}
chart.kinds=Object.keys(KIND);chart.given=given;chart.ticks=ticks;chart.num=num;
Rig.chart=chart;
})(typeof window!=='undefined'?window:globalThis);
