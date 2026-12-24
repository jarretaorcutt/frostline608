/* Lab Design Studio floor plan. Draws a layout as SVG and handles pan, zoom, drag and keyboard moves. */
(function(){
'use strict';
const E=StudioEngine,NS='http://www.w3.org/2000/svg',n=v=>+v.toFixed(3);
const R=(x,y,w,h,c,rx=0)=>`<rect class="${c}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx?` rx="${rx}"`:''}/>`;
const O=(x,y,r,c)=>`<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
const P=(d,c)=>`<path class="${c}" d="${d}"/>`;
const at=(x,y,s,body)=>`<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${body}</g>`;
const FLAME='M0-.75C.1-.3.6-.1.5.35.45.65.2.75 0 .75-.3.75-.55.55-.5.15-.45-.1-.25-.15-.2-.4-.05-.3 0-.2 0-.05.1-.25.1-.5 0-.75z';
const BOLT='M.12-.75-.42.1H-.04L-.14.75.42-.12H.04z';
const CHAIR=(x,y,w=1.2,d=1)=>R(x-w/2,y-d/2,w,d,'seat',.25);
const WHEEL='M-.05-.62a.16.16 0 1 0 .01 0M-.05-.3V.12H.3L.5.55M-.05-.08H.28M-.22-.12A.42.42 0 1 0 .28.38';

/** Top view of one piece, centred on 0,0, front facing down. */
function symbol(it){
 const p=E.props(it),c=E.choices(it),w=p.w,d=p.d,x=-w/2,y=-d/2,v=k=>c[k]&&c[k].v;let s='';
 switch(it.t){
 case'station':{
  const acc=v('bench')==='accessible';
  for(const q of [-1,1])for(const e of [-2.3,2.3])if(!(acc&&q===1&&e<0))s+=O(e,q*(d/2+.62),.52,'seat');
  if(acc)s+=R(-3.55,d/2-.4,2.5,4,'reach',.1)+at(-2.3,d/2+1.35,1.15,P(WHEEL,'wheel'));
  s+=R(x,y,w,d,'top',.12)+R(x+.28,y+.28,w-.56,d-.56,'inset',.1);
  if(v('hood')!=='no')s+=R(x+.5,y+.55,2.3,d-1.1,'hood',.1)+O(x+1.65,0,.5,'hood');
  s+=O(1.9,-.75,.36,'copper')+O(2.75,-.75,.36,'copper')+R(1.5,.35,1.65,.7,'kit',.1);
  if(v('shutoff')!=='none')s+=O(w/2-.45,d/2-.45,.27,'stop');
  break}
 case'brazing':
  s+=R(x,y,w,d,'top',.1)+R(x+.5,y+.4,w-1,d-.8,'brick')+P(`M${x+2.16} ${y+.4}v${d-.8}M${x+3.83} ${y+.4}v${d-.8}M${x+.5} 0h${w-1}`,'mortar');
  if(v('exhaust')==='hood')s+=R(x+.2,y+.15,w-.4,d-.3,'hood',.1);
  if(v('shield')==='yes')s+=P(`M${x-.12} ${d/2}V${y-.12}H${w/2+.12}V${d/2}`,'shield');
  s+=at(0,0,.95,P(FLAME,'flame'));break;
 case'condenser':
  s+=R(x,y,w,d,'metal',.2)+O(0,0,w*.4,'grille')+O(0,0,w*.2,'grille')+P(`M0 0 ${w*.3} ${-d*.26}M0 0 ${d*.26} ${w*.3}M0 0 ${-w*.3} ${d*.26}M0 0 ${-d*.26} ${-w*.3}`,'blade')+O(0,0,.2,'hub')+P(`M${w/2-.35} ${d/2}v.45M${w/2-.8} ${d/2}v.45`,'pipe');break;
 case'furnace':s+=R(x,y,w,d,'metal',.1)+O(-.45,-.45,.42,'grille')+P(`M${x} ${d/2-.35}h${w}`,'line')+at(.5,.15,.62,P(FLAME,'flame'));break;
 case'rooftop':s+=R(x,y,w,d,'metal',.15)+[-.5,1.9].map(q=>O(q,-.1,1,'grille')+P(`M${q-.75}-.1h1.5M${q}-.85v1.5`,'blade')+O(q,-.1,.2,'hub')).join('')+P(`M${x+1.5} ${y}v${d}M${x+.4} ${y+.6}v${d-1.2}M${x+.8} ${y+.6}v${d-1.2}M${x+1.15} ${y+.6}v${d-1.2}`,'line');break;
 case'minisplit':s+=R(x,y,w,d,'metal',.1)+R(x+.25,y+.1,2.8,.7,'white',.15)+R(.05,y+.95,2.6,1.05,'white',.12)+O(.7,y+1.48,.42,'grille')+O(.7,y+1.48,.12,'hub')+P(`M${x+2.95} ${y+.45}H2.4V${y+.95}`,'pipe');break;
 case'coldtrainer':s+=R(x,y,w,d,'metal',.1)+R(.2,y+.15,2.4,1.9,'white',.08)+O(x+1,y+.85,.5,'grille')+O(x+1,y+.85,.14,'hub')+O(x+2.1,y+1.4,.42,'hood')+P(`M${x+1.6} ${y+.35}H.2`,'pipe');break;
 case'controls':s+=R(x,y,w,d,'metal',.08)+R(x+.15,y+.1,w-.3,.3,'screen',.05)+at(0,.22,.42,P(BOLT,'flame'));break;
 case'whiteboard':s+=R(x,y,w,d,'white',.05);break;
 case'instructor':s+=O(0,d/2+.65,.55,'seat')+R(x,y,w,d,'top lead',.15)+R(-1.2,y+.45,2.4,.35,'screen',.08)+R(-.9,.2,1.8,.6,'kit',.08);break;
 case'table':s+=[-2,0,2].map(q=>CHAIR(q,y-.35)+CHAIR(q,d/2+.35)).join('')+CHAIR(x-.35,0,1,1.2)+CHAIR(w/2+.35,0,1,1.2)+R(x,y,w,d,'wood',.2);break;
 case'eyewash':s+=R(x,y,w,d,'green',.2)+O(0,.15,.62,'bowl')+O(-.22,.15,.12,'jet')+O(.22,.15,.12,'jet')+(v('model')==='ada'?at(-.9,-.55,.42,P(WHEEL,'wheel lightw')):'');break;
 case'panel':s+=R(x,y,w,d,'metal')+at(0,0,.36,P(BOLT,'flame'));break;
 case'barrier':s+=R(x,y,w,d,'fire');break;
 case'firstaid':s+=R(x,y,w,d,'white',.1)+P('M-.2-.5h.4v.3h.3v.4h-.3v.3h-.4v-.3h-.3v-.4h.3z','cross');break;
 case'recovery':s+=R(x,y,w,d,'metal',.15)+R(x+.25,y+.3,w-.5,1.1,'blue',.1)+O(0,.75,.56,'cyl recov')+O(0,.75,.2,'valve');break;
 case'flammable':s+=R(x,y,w,d,'yellow',.06)+P(`M0 ${y}v${d}`,'dark')+at(-.85,0,.6,P(FLAME,'red'))+at(.85,0,.6,P(FLAME,'red'));break;
 case'oxygen':case'fuelgas':s+=R(x,y,w,d,'rack',.1)+[-.8,-.27,.27,.8].map((q,i)=>O(q*1.05,i%2?.3:-.28,.36,'cyl '+(it.t==='oxygen'?'oxy':'fuel'))+O(q*1.05,i%2?.3:-.28,.1,'valve')).join('');break;
 case'refrigerant':s+=R(x,y,w,d,'rack',.06)+[-1.4,-.47,.47,1.4].map((q,i)=>O(q,-.45,.4,'cyl '+(i>1?'recov':'ref'))+O(q,.45,.4,'cyl '+(i>1?'recov':'ref'))).join('');break;
 case'shelf':s+=R(x,y,w,d,'rack')+[0,1,2,3].map(i=>R(x+.2+i*1.92,y+.25,1.6,d-.5,'box '+(v('holds')||'metal'),.06)).join('');break;
 case'crib':s+=R(x,y,w,d,'cage')+R(x+.4,y+.4,w-.8,1.2,'box metal')+R(x+.4,y+1.6,1.2,d-2.4,'box metal')+R(w/2-1.6,y+1.6,1.2,d-2.4,'box metal')+P(`M-1.5 ${d/2}h3`,'gapline');break;
 case'sink':s+=R(x,y,w,d,'white',.2)+`<ellipse class="basin" rx=".7" ry=".55" cy=".1"/>`+P('M0-.8v.5','line');break;
 case'door':{
  const t=.5,o=y-t,two=w>=5,leaf=two?w/2:w;
  s+=R(x,o,w,t+.02,'opening');
  for(const q of two?[-1,1]:[-1])s+=P(`M${q*w/2} ${o}v${-leaf}`,'leaf')+P(`M${q*w/2} ${o-leaf}A${leaf} ${leaf} 0 0 ${q<0?1:0} ${two?0:w/2} ${o}`,'swing');
  if(v('use')!=='room')s+=R(x+.1,y,w-.2,.34,'exitbar');
  break}
 case'wall':s+=R(x,y,w,d,'partition');break;
 default:s+=R(x,y,w,d,'metal')
 }
 return s
}
const BADGE={
 extinguisher:'<rect x="-2.3" y="-2.6" width="4.6" height="7.6" rx="1.6"/><path d="M-.9-2.7v-1.6h1.9v1.6M1-3.9l2.6-.9"/>',
 alarm:'<path d="M-3.6 2.7h7.2c-1-1-1.1-2-1.1-3.4A2.5 2.5 0 0 0 0-3.4 2.5 2.5 0 0 0-2.5-.7c0 1.4-.1 2.4-1.1 3.4zM-.9 4.4h1.8"/>',
 monitor:'<path d="M-4.6.4h2.2l1.3-3.2 2 6 1.4-2.8h2.3"/>',
 shutoff:'<path d="M0-4.2V.2M-2.6-2.7a3.9 3.9 0 1 0 5.2 0"/>'};
const isBadge=t=>!!BADGE[t];
const inches=f=>{const i=Math.round(f*12),a=Math.floor(i/12),b=i%12;return a?b?`${a} ft ${b} in`:`${a} ft`:`${b} in`};

/** Space a piece needs around it, drawn whenever it is selected. */
function needs(it,L){
 const z=(dep,w,label,back)=>({k:'zone',r:E.zone(it,dep,w,0,back),soft:true,label}),p=E.props(it),[fx,fy]=E.FACE[it.r],ring=(ft,label)=>({k:'ring',r:E.rect(it),ft,label}),circle=()=>({k:'circle',c:[it.x+fx*(p.d/2+2.5),it.y+fy*(p.d/2+2.5)],r:2.5,soft:true,label:'60 in turn'});
 switch(it.t){
  case'panel':return[z(3,Math.max(p.w,2.5),'3 ft clear')];
  case'eyewash':return[circle()];
  case'station':return E.has(it,'station:accessible')?[circle()]:[z(3,p.w,''),z(3,p.w,'',true)];
  case'brazing':return E.has(it,'shielded')?[]:[ring(35,'35 ft to combustibles')];
  case'oxygen':return[ring(20,'20 ft to fuel gas')];
  case'fuelgas':return[ring(20,'20 ft to oxygen')];
  case'recovery':return[ring(25,'25 ft to refrigerant work')];
  default:return[]
 }
}
/** Clear floor from each side of a piece to the next thing. Anything under 3 ft is tight. */
function gaps(it,L){
 const a=E.rect(it),out=[];
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
  let far=dx<0?a.x0:dx>0?L.room.w-a.x1:dy<0?a.y0:L.room.d-a.y1,hit=null;
  for(const o of L.items){
   if(o===it||!E.solid(o))continue;const b=E.rect(o);
   if(dx?b.y0>=a.y1-.01||b.y1<=a.y0+.01:b.x0>=a.x1-.01||b.x1<=a.x0+.01)continue;
   const d=dx<0?a.x0-b.x1:dx>0?b.x0-a.x1:dy<0?a.y0-b.y1:b.y0-a.y1;if(d>-.01&&d<far){far=d;hit=b}
  }
  if(far<.25)continue;
  const c=hit?(dx?[Math.max(a.y0,hit.y0),Math.min(a.y1,hit.y1)]:[Math.max(a.x0,hit.x0),Math.min(a.x1,hit.x1)]):dx?[a.y0,a.y1]:[a.x0,a.x1],mid=(c[0]+c[1])/2;
  const p0=dx?[dx<0?a.x0:a.x1,mid]:[mid,dy<0?a.y0:a.y1],p1=dx?[p0[0]+dx*far,mid]:[mid,p0[1]+dy*far];
  out.push({k:'gap',p0,p1,ft:far,tight:far<3-.01})
 }
 return out
}
function markup(m,z){
 const cls=(m.bad?'bad':m.soft?'soft':'ok'),tag=(x,y)=>m.label?`<g class="tag ${cls}" transform="translate(${n(x)} ${n(y)}) scale(${n(1/z)})"><rect x="${-m.label.length*3.3-7}" y="-10" width="${m.label.length*6.6+14}" height="20" rx="4"/><text y="4">${m.label}</text></g>`:'';
 if(m.k==='path'){
  if(!m.pts||m.pts.length<2)return'';
  let half=0,tot=0;for(let i=1;i<m.pts.length;i++)tot+=Math.hypot(m.pts[i][0]-m.pts[i-1][0],m.pts[i][1]-m.pts[i-1][1]);
  let mid=m.pts[0];for(let i=1;i<m.pts.length;i++){const a=m.pts[i-1],b=m.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(half+l>=tot/2){const t=(tot/2-half)/l;mid=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];break}half+=l}
  return`<polyline class="walk ${cls}" points="${m.pts.map(p=>p.map(n).join()).join(' ')}"/>`+m.pts.filter((p,i)=>!i||i===m.pts.length-1).map(p=>O(p[0],p[1],4/z,'dot '+cls)).join('')+tag(...mid)
 }
 if(m.k==='zone')return R(m.r.x0,m.r.y0,m.r.x1-m.r.x0,m.r.y1-m.r.y0,'zone '+cls)+(m.label?tag((m.r.x0+m.r.x1)/2,(m.r.y0+m.r.y1)/2):'');
 if(m.k==='circle')return O(m.c[0],m.c[1],m.r,'zone '+cls)+tag(m.c[0],m.c[1]);
 if(m.k==='ring')return R(m.r.x0-m.ft,m.r.y0-m.ft,m.r.x1-m.r.x0+2*m.ft,m.r.y1-m.r.y0+2*m.ft,'ring',m.ft)+tag((m.r.x0+m.r.x1)/2,m.r.y0>m.ft?m.r.y0-m.ft:m.r.y1+m.ft);
 return''
}
function roomMarkup(room){
 const T=.5,g=[];
 for(let i=10;i<room.w;i+=10)g.push(`M${i} 0V${room.d}`);for(let j=10;j<room.d;j+=10)g.push(`M0 ${j}H${room.w}`);
 const f=[];for(let i=2;i<room.w;i+=2)if(i%10)f.push(`M${i} 0V${room.d}`);for(let j=2;j<room.d;j+=2)if(j%10)f.push(`M0 ${j}H${room.w}`);
 return R(0,0,room.w,room.d,'floor')+P(f.join(''),'fine')+P(g.join(''),'grid')+P(`M${-T} ${-T}H${room.w+T}V${room.d+T}H${-T}zM0 0V${room.d}H${room.w}V0z`,'shell')
}
function badge(it,z,min=8.5){
 const [fx,fy]=E.FACE[it.r],r=Math.max(.8,min/z),p=E.props(it),warn=(it.t==='alarm'&&!E.has(it,'alarm:visible'));
 return`<g transform="translate(${n(it.x+fx*(r-p.d/2))} ${n(it.y+fy*(r-p.d/2))}) scale(${n(r/9)})" class="badge b-${it.t}"><circle r="9"/>${BADGE[it.t]}${warn?'<path class="mute" d="M-5 5 5-5"/>':''}</g>`
}
/** A static plan: used on cards, in the report and in student files. */
function still(L,opt={}){
 const m=opt.margin===undefined?4:opt.margin,z=(opt.width||300)/(L.room.w+2*m),names=opt.labels?E.context(L).name:{};
 return`<svg class="plan still" viewBox="${-m} ${-m} ${L.room.w+2*m} ${L.room.d+2*m}" role="img" aria-label="${opt.label||'Floor plan'}">${roomMarkup(L.room)}${L.items.map(i=>isBadge(i.t)?badge(i,z,opt.badge||5):`<g transform="translate(${n(i.x)} ${n(i.y)}) rotate(${i.r})">${symbol(i)}</g>`).join('')}${(opt.marks||[]).map(k=>markup(k,z)).join('')}${opt.labels?L.items.filter(i=>E.size(i)[0]*z>names[i.id].length*5.4&&!isBadge(i.t)&&i.t!=='door').map(i=>`<text class="name" x="${n(i.x)}" y="${n(i.y+3.4/z)}" font-size="${n(9.4/z)}">${names[i.id]}</text>`).join(''):''}</svg>`
}

function Plan(svg,app){
 svg.classList.add('plan');svg.innerHTML='<g class="world"><g class="room"></g><g class="under"></g><g class="items"></g><g class="labels"></g><g class="over"></g></g>';
 const q=s=>svg.querySelector(s),world=q('.world'),nodes=new Map;let view={x:50,y:50,z:7},w=0,h=0,drag=null,ghost=null;const touches=new Map;
 const pad={l:0,r:0,t:0,b:0};
 const toFt=(px,py)=>{const b=svg.getBoundingClientRect();return[(px-b.left-w/2)/view.z+view.x,(py-b.top-h/2)/view.z+view.y]};
 function place(){world.setAttribute('transform',`translate(${n(w/2-view.x*view.z)} ${n(h/2-view.y*view.z)}) scale(${n(view.z)})`)}
 function measure(){w=svg.clientWidth;h=svg.clientHeight;place()}
 function fit(box){
  const L=app.layout(),m=box?3:3.6,b=box||{x0:0,y0:0,x1:L.room.w,y1:L.room.d};measure();if(!w||!h)return;
  view.z=Math.max(2.4,Math.min(box?26:60,(w-pad.l-pad.r)/(b.x1-b.x0+2*m),(h-pad.t-pad.b)/(b.y1-b.y0+2*m)));
  view.x=(b.x0+b.x1)/2-(pad.l-pad.r)/2/view.z;view.y=(b.y0+b.y1)/2-(pad.t-pad.b)/2/view.z;place();draw()
 }
 function zoom(f,cx=w/2,cy=h/2){const z=Math.max(2.4,Math.min(60,view.z*f)),ax=(cx-w/2)/view.z+view.x,ay=(cy-h/2)/view.z+view.y;view.x=ax-(cx-w/2)/z;view.y=ay-(cy-h/2)/z;view.z=z;place();draw()}
 const gapMark=(g,z)=>{const t=inches(g.ft),hw=t.length*3.1+6,long=g.ft*z>hw*2+6||g.p0[0]===g.p1[0]&&g.ft*z>24;
  return`<path class="gap${g.tight?' tight':''}" d="M${g.p0.map(n)}L${g.p1.map(n)}"/>`+(long?`<g class="tag gaptag${g.tight?' tight':''}" transform="translate(${n((g.p0[0]+g.p1[0])/2)} ${n((g.p0[1]+g.p1[1])/2)}) scale(${n(1/z)})"><rect x="${-hw}" y="-8.5" width="${2*hw}" height="17" rx="4"/><text y="3.6">${t}</text></g>`:'')};
 let roomKey='';
 function draw(){
  const L=app.layout(),s=app.state(),z=view.z,key=[L.room.w,L.room.d].join();
  if(key!==roomKey){roomKey=key;q('.room').innerHTML=roomMarkup(L.room)}
  const names=E.context.names?null:nameAll(L),host=q('.items'),seen=new Set;let labels='';
  const bad=new Set(s.bad||[]),flags=new Set(s.flags||[]);
  for(const it of L.items){
   seen.add(it.id);let g=nodes.get(it.id);
   if(!g){g=document.createElementNS(NS,'g');g.dataset.id=it.id;g.setAttribute('tabindex','0');g.setAttribute('role','button');nodes.set(it.id,g);host.append(g)}
   const bd=isBadge(it.t),sig=JSON.stringify([it.t,it.o,bd?[z,it.x,it.y,it.r]:0]);
   if(g._sig!==sig){g._sig=sig;const p=E.props(it),hit=Math.max(p.w,20/z),hd=Math.max(p.d,20/z);g.innerHTML=bd?badge(it,z):R(-hit/2,-hd/2,hit,hd,'hit')+symbol(it)+R(-p.w/2-.18,-p.d/2-.18,p.w+.36,p.d+.36,'halo',.3)}
   if(!bd)g.setAttribute('transform',`translate(${n(it.x)} ${n(it.y)}) rotate(${it.r})`);else g.removeAttribute('transform');
   const sel=it.id===s.sel;
   g.setAttribute('class',`it t-${it.t}${sel?' sel':''}${bad.has(it.id)?' bad':''}${it.lock?' locked':''}${flags.has(it.id)?' flagged':''}`);
   g.setAttribute('aria-pressed',sel);
   g.setAttribute('aria-label',`${names[it.id]}. ${inches(it.x)} from the west wall, ${inches(it.y)} from the north wall.${it.lock?' Locked.':''}${bad.has(it.id)?' Has a finding.':''}${flags.has(it.id)?' Flagged.':''}`);
   const sw=E.size(it)[0]*z,t=names[it.id];
   if(!bd&&it.t!=='door'&&it.t!=='wall'&&sw>t.length*5.6+4)labels+=`<text x="${n(it.x)}" y="${n(it.y+(it.t==='station'?0:0)+3.6/z)}" font-size="${n(10.4/z)}">${t}</text>`;
   if(flags.has(it.id)){const r=E.rect(it);labels+=`<g class="flag" transform="translate(${n(r.x1)} ${n(r.y0)}) scale(${n(1/z)})"><circle r="9"/><path d="M-2.5 5v-10M-2.5-5h6l-1.6 2.4L3.5-.2h-6"/></g>`}
  }
  for(const [id,g] of nodes)if(!seen.has(id)){g.remove();nodes.delete(id)}
  const sel=L.items.find(i=>i.id===s.sel);
  if(sel&&!isBadge(sel.t)&&!drag){const t=names[sel.id];if(E.size(sel)[0]*z<=t.length*5.6+4){const r=E.rect(sel);labels+=`<text class="pick" x="${n(sel.x)}" y="${n(r.y0-7/z)}" font-size="${n(11/z)}">${t}</text>`}}
  q('.labels').innerHTML=labels;
  q('.under').innerHTML=(sel?needs(sel,L).map(m=>markup(m,z)).join(''):'')+(s.clear?L.items.filter(i=>i!==sel&&['panel','eyewash'].includes(i.t)||i!==sel&&E.has(i,'station:accessible')).flatMap(i=>needs(i,L)).map(m=>markup({...m,label:''},z)).join(''):'');
  q('.over').innerHTML=(sel&&E.solid(sel)&&!(s.marks||[]).length?gaps(sel,L).map(g=>gapMark(g,z)).join(''):'')+(s.marks||[]).map(m=>markup(m,z)).join('');
 }
 function nameAll(L){const tot={},seen={},o={};for(const i of L.items)tot[i.t]=(tot[i.t]||0)+1;for(const i of L.items){seen[i.t]=(seen[i.t]||0)+1;o[i.id]=E.def(i).short+(tot[i.t]>1?' '+seen[i.t]:'')}return o}
 function grab(e,it){const [x,y]=toFt(e.clientX,e.clientY);drag={kind:'item',id:it.id,dx:it.x-x,dy:it.y-y,sx:e.clientX,sy:e.clientY,live:false,from:{x:it.x,y:it.y,r:it.r}};}
 svg.addEventListener('pointerdown',e=>{
  if(e.button&&e.pointerType==='mouse'&&e.button!==1)return;
  touches.set(e.pointerId,[e.clientX,e.clientY]);svg.setPointerCapture(e.pointerId);
  if(touches.size===2){if(drag&&drag.kind==='item'&&drag.live){const it=app.item(drag.id);Object.assign(it,drag.from)}const [a,b]=[...touches.values()];drag={kind:'pinch',d:Math.hypot(a[0]-b[0],a[1]-b[1]),cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2};return}
  const el=e.target.closest('[data-id]'),it=el&&app.item(el.dataset.id);
  if(it&&e.button!==1){
   const was=app.state().sel===it.id;app.select(it.id);el.focus({preventScroll:true});
   if(!it.lock&&!app.locked()&&(e.pointerType==='mouse'||was))return grab(e,it);
   if(e.pointerType==='mouse')return
  }
  drag={kind:'pan',sx:e.clientX,sy:e.clientY,x:view.x,y:view.y,moved:false,bg:!it};e.preventDefault()
 });
 svg.addEventListener('pointermove',e=>{
  const [fx,fy]=toFt(e.clientX,e.clientY);app.hover(fx,fy);
  if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);if(!drag)return;
  if(drag.kind==='pinch'&&touches.size===2){const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2,r=svg.getBoundingClientRect();view.x-=(cx-drag.cx)/view.z;view.y-=(cy-drag.cy)/view.z;zoom(d/drag.d,cx-r.left,cy-r.top);drag.d=d;drag.cx=cx;drag.cy=cy;return}
  if(drag.kind==='pan'){const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(!drag.moved&&Math.hypot(dx,dy)<5)return;drag.moved=true;svg.classList.add('panning');view.x=drag.x-dx/view.z;view.y=drag.y-dy/view.z;place();return}
  if(drag.kind==='item'){
   if(!drag.live&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<4)return;drag.live=true;svg.classList.add('moving');
   const it=app.item(drag.id);it.x=fx+drag.dx;it.y=fy+drag.dy;E.settle(it,app.layout().room);app.dragging(it);draw()
  }
 });
 const end=e=>{
  touches.delete(e.pointerId);svg.classList.remove('panning','moving');if(!drag)return;const d=drag;drag=null;
  if(d.kind==='item'&&d.live){const it=app.item(d.id);if(e.type==='pointercancel'){Object.assign(it,d.from);draw()}else if(it.x!==d.from.x||it.y!==d.from.y||it.r!==d.from.r)app.moved(it);else draw()}
  else if(d.kind==='pan'&&!d.moved&&d.bg)app.select(null);else if(d.kind==='pinch')touches.clear()
 };
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0014)),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 svg.addEventListener('keydown',e=>{
  const el=e.target.closest&&e.target.closest('[data-id]');if(!el)return;const it=app.item(el.dataset.id),k=e.key;if(!it)return;
  if(k==='Enter'||k===' '){e.preventDefault();app.select(it.id);return}
  if(app.key(e,it))e.preventDefault()
 });
 svg.addEventListener('focusin',e=>{const el=e.target.closest('[data-id]');if(el&&el.matches(':focus-visible')&&app.state().sel!==el.dataset.id)app.select(el.dataset.id,true)});
 new ResizeObserver(()=>{const was=w;measure();if(!was&&w)fit()}).observe(svg);
 measure();
 return{draw,fit,zoom,toFt,pad,focus:id=>{const g=nodes.get(id);if(g)g.focus({preventScroll:true})},names:()=>nameAll(app.layout()),center:()=>[view.x,view.y],size:()=>[w,h],show(items){
   const L=app.layout(),a=L.items.filter(i=>items.includes(i.id)).map(E.rect);if(!a.length)return;
   const b={x0:Math.min(...a.map(r=>r.x0)),y0:Math.min(...a.map(r=>r.y0)),x1:Math.max(...a.map(r=>r.x1)),y1:Math.max(...a.map(r=>r.y1))},p=(X,Y)=>[(X-view.x)*view.z+w/2,(Y-view.y)*view.z+h/2],[ax,ay]=p(b.x0,b.y0),[bx,by]=p(b.x1,b.y1);
   if(ax<10||ay<10||bx>w-10||by>h-10)fit()}}
}
window.StudioPlan={Plan,still,symbol,badge,isBadge,inches,BADGE,needs,gaps}
})();
