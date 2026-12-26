/* Section 608 practice exam, part 4: the scenes made of boards and papers. How deep to recover, documents, refrigerants side by side, and dates.
   Whatever answers the question stays covered or blank until the student has answered. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
const X=window.ExamScenes,Rig=window.Rig,T=THREE,PI=Math.PI,G=Rig.Gear,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),num=v=>(+v).toLocaleString('en-US');
const FACE='Inter,"Segoe UI",Arial,sans-serif',font=(g,px,w=600)=>{g.font=`${w} ${px}px ${FACE}`},DARK=['powder',{color:'#1b2329'}],AMBER='#ffc759';
const split=(g,text,max)=>{const out=[];let l='';for(const w of String(text).split(' ')){const t=l?l+' '+w:w;if(l&&g.measureText(t).width>max){out.push(l);l=w}else l=t}if(l)out.push(l);return out};
/** Draw words as large as they fit in a box, middle aligned. */
function words(g,text,x,y,w,h,px,{weight=650,align='left',color='#14191d',gap=1.18}={}){
 let l;for(;px>16;px-=2){font(g,px,weight);l=split(g,text,w);if(l.length*px*gap<=h&&l.every(t=>g.measureText(t).width<=w))break}
 g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';const ax=align==='center'?x+w/2:align==='right'?x+w:x;l.forEach((t,i)=>g.fillText(t,ax,y+h/2+(i-(l.length-1)/2)*px*gap));g.textAlign='left';g.textBaseline='alphabetic';return px}
/** A printed face that glows a little, so words stay easy to read in a dark room. */
const face=(w,h,draw,glow=.5,o={})=>{const m=Rig.print(w,h,draw,{roughness:.55,...o});m.emissive=new T.Color('#fff');m.emissiveMap=m.map;m.emissiveIntensity=glow;return m};
/** A plate that turns over: blank on the front, words on the back. turn(0..1). Sizes in inches. */
function flip(k,x,y,z,w,h,draw,blank){
 const s=k.at(x,y,z);s.group.userData.keep=true;s.box(DARK,w,h,.5,0,0,0,{r:.18});const W=Math.round(Math.min(900,w*44)),H=Math.round(W*h/w);
 s.print(face(W,H,(g,a,b)=>{g.fillStyle='#213d4b';g.fillRect(0,0,a,b);g.strokeStyle='#4f7a8d';g.lineWidth=5;g.strokeRect(9,9,a-18,b-18);blank?.(g,a,b)},.75),w-.3,h-.3,0,0,.262);s.print(face(W,H,draw),w-.3,h-.3,0,0,-.262,[PI,0,0]);
 return{group:s.group,turn(t){s.group.rotation.x=PI*ease(clamp(t))},dim(v){s.group.traverse(m=>{const q=m.material;if(!q?.userData?.canvas)return;q.userData.glow??=q.emissiveIntensity;q.color.setScalar(v);q.emissiveIntensity=q.userData.glow*v})}}}
/** A see-through marker pen: whatever is under it turns yellow and stays readable. */
const PEN=()=>new T.MeshBasicMaterial({color:'#ffdd3d',blending:T.MultiplyBlending,premultipliedAlpha:true,transparent:true});
/** A view that holds something this wide and this high, in feet. */
const frame=(at,w,h,yaw=0,pitch=6)=>({at,yaw,pitch,dist:Math.max(w/.74,h/.49)*1.05});
/** Take a built thing off the stage for good. */
const scrap=o=>{if(!o)return;o.removeFromParent();o.traverse(m=>{if(m.isMesh&&m.material?.userData?.canvas){m.material.map.dispose();m.material.dispose()}})};
/** Keep one thing on the stage, and make a new one only when the question needs another. */
const slot=(g,make)=>{let key='',now=null;return see=>{const k=JSON.stringify(see);if(k===key&&now)return now;scrap(now?.group);key=k;now=make(see);g.add(now.group);return now}};
X.board={frame,face,words,font,flip,slot,scrap,PEN,DARK,AMBER,clamp,mix,ease,num};   // the scenes in other files use these too

/* ---------- paper: letters, cards, invoices and labels on a desk ---------- */
const SHEETS={letter:{w:10.4,h:9.6,head:.23},invoice:{w:10.4,h:9.2,head:.22},log:{w:11,h:8.6,head:.2},card:{w:10.6,h:7,head:.27},label:{w:11,h:7.2,head:.25},sign:{w:11.6,h:8.4,head:.3}},BAND={card:'#17506a',label:'#1b1f22',sign:'#d2641c',invoice:'#f4f1e8',letter:'#f4f1e8',log:'#e6e9e2'};
function page(g,W,H,doc,see){
 const S=SHEETS[doc],hh=H*S.head,L=see.lines||[],pad=W*.065,dark=doc==='card'||doc==='label'||doc==='sign';g.fillStyle=doc==='label'?'#f0c52e':'#f7f5ee';g.fillRect(0,0,W,H);g.fillStyle=BAND[doc];g.fillRect(0,0,W,hh);
 words(g,see.title||'',pad,hh*.12,W-pad*2-(doc==='letter'||doc==='card'?hh*.8:0),hh*.76,Math.round(H*.092),{weight:780,color:dark?'#fff':'#14202a'});
 if(doc==='card'){const x=W-pad-hh*.62;g.fillStyle='#cfe3ec';g.fillRect(x,hh*.14,hh*.62,hh*.72);g.fillStyle='#4d7486';g.beginPath();g.arc(x+hh*.31,hh*.42,hh*.13,0,7);g.fill();g.beginPath();g.ellipse(x+hh*.31,hh*.86,hh*.23,hh*.25,0,PI,0);g.fill()}
 if(!dark){g.fillStyle='#14202a';g.fillRect(pad,hh-5,W-pad*2,5)}
 const y0=hh+H*.03,rh=(H*.965-y0)/Math.max(L.length,3);
 L.forEach((t,i)=>{const y=y0+rh*i;if(i){g.fillStyle=doc==='label'?'#00000030':'#c6ccc9';g.fillRect(pad,y,W-pad*2,2)}g.fillStyle=doc==='label'?'#1b1f22':'#2d7f9d';g.beginPath();g.arc(pad+11,y+rh/2,9,0,7);g.fill();words(g,t,pad+44,y+rh*.07,W-pad*2-54,rh*.86,Math.round(W*.05))});
 return L.map((t,i)=>[y0+rh*i,rh])}
X.def('paper',{front:true,place:['shop',{back:4.2}],title:'Papers and labels',idle:'The paperwork that goes with the job. The lines come into view after you answer.',
 build(c){
  const g=new T.Group(),STEEL=['powder',{color:'#20262b'}];g.add(Rig.gear(k=>{k.box('wood',60,1.5,28,0,28.6,1,{r:.25});for(const x of [-26,26])for(const z of [-10,12])k.box(STEEL,1.6,27.8,1.6,x,13.9,z,{r:.2});k.box(STEEL,50,1.4,1.4,0,6,-10,{r:.2})}));
  let jug=null,pen=null;const put=slot(g,see=>{
   const doc=SHEETS[see.doc]?see.doc:'letter',S=SHEETS[doc],W=1200,H=Math.round(W*S.h/S.w);let rows=[];
   const m=Rig.gear(k=>{const refs={},a=k.at(0,S.h/2*Math.cos(.32)+.35,0,[-.32,0,0]),paper=doc==='letter'||doc==='invoice'||doc==='log';
    if(paper){a.box(['paper',{color:'#6e4a2f',rough:.62}],S.w+1.3,S.h+1.9,.24,0,.25,-.2,{r:.12});a.box(['steel',{rough:.3}],4.4,.9,.5,0,S.h/2+.65,.1,{r:.16});a.cyl(['steel',{rough:.3}],.28,4.4,0,S.h/2+1.15,.12,{axis:'x'})}
    else if(doc==='card')a.box(['plastic',{color:'#e9edea',rough:.35}],S.w+.12,S.h+.12,.16,0,0,-.1,{r:.4});
    else{// A label lives on a machine, a sign on a wall.
     a.box(['paint',{color:doc==='sign'?'#4e5a61':/recovery/i.test(see.title||'')?'#e3a612':'#b9bdb4'}],S.w+7,S.h+4,1.2,0,.6,-.75,{r:.7});for(const x of [-1,1])for(const y of [-1,1])a.cyl('chrome',.2,.1,x*(S.w/2-.32),y*(S.h/2-.32),.03,{axis:'z'})}
    a.print(face(W,H,(q,w,h)=>{rows=page(q,w,h,doc,see)},.2,{roughness:.8,color:'#d4d1c8'}),S.w,S.h,0,0,.012);
    const hl=a.at(0,0,.03);hl.group.userData.keep=true;refs.hl=hl.add(new T.PlaneGeometry(1,1),PEN());refs.hl.castShadow=false;refs.hl.visible=false;
    // Another sheet lies over the lines until the answer is in.
    const ch=S.h*(1-S.head),cv=a.at(0,-S.h*S.head/2,.12);cv.group.userData.keep=true;cv.box(paper?['paper',{color:'#cfd8dc'}]:doc==='card'?['cloth',{color:'#4b3324'}]:['paper',{color:'#a98a5f'}],S.w+.3,ch+.1,.09,0,0,0,{r:.04});refs.cover=cv.group;refs.y=cv.group.position.y;return refs});
   const R=m.userData.refs;pen=R.hl;const at=i=>{const [y,h]=rows[i]||rows[0]||[0,1];return[S.h/2-(y+h/2)/W*S.w,h/W*S.w]};m.position.set(0,2.45,.15);
   return{group:m,at,w:S.w/12*1.2,h:S.h/12*1.2,mid:2.45+(S.h/2)/12,
    open(t){const e=ease(clamp(t));R.cover.position.set(e*(S.w*1.08+1.4),R.y-e*.5,.12+Math.sin(e*PI)*1.6);R.cover.rotation.z=-e*.14},
    sweep(t){const [y,h]=at(see.pick||0),w=(S.w*.94)*ease(clamp(t));R.hl.visible=t>0;R.hl.scale.set(Math.max(.01,w),h*.9,1);R.hl.position.set(-S.w*.47+w/2,y,0)}}});
  const view=(p,d,x=0)=>({...frame([x,p.mid,.15],p.w,p.h,-9,17),...(d?{dist:d}:{})});
  return{group:g,home:{at:[0,2.9,.1],yaw:-16,pitch:17,dist:3.6},spot:()=>[.62,3.35,.1],lit:()=>pen?.visible?[pen]:[],
   ask(see,q,b){const p=put(see),sale=see.doc==='invoice';p.open(0);p.sweep(0);if(sale&&!jug){jug=G.jug({name:'R-410A'});jug.position.set(-1.35,2.45,-.35);jug.rotation.y=.35;g.add(jug)}if(jug)jug.visible=sale;
    b.go(520,t=>{p.group.position.set(0,2.45+(1-t)*.5,.15);p.group.rotation.z=(1-t)*.05}).catch(()=>{});return view(p)},
   async tell(see,q,b){const p=put(see);p.group.position.set(0,2.45,.15);p.group.rotation.z=0;p.open(0);p.sweep(0);const near=view(p);await b.fly(near,700);await b.go(950,t=>p.open(t));await b.wait(300);await b.go(750,t=>p.sweep(t));await b.fly({...near,at:[0,p.mid+p.at(see.pick||0)[0]/12*.4,.2],yaw:-3,pitch:18,dist:near.dist*.86},900)}}},
 still(see,told){const L=see.lines||[],h=Math.min(62,250/Math.max(1,L.length));return `<g font-family="Segoe UI,system-ui,sans-serif"><rect x="90" y="40" width="460" height="320" rx="10" fill="#f7f5ee"/><text x="118" y="86" font-size="26" font-weight="800" fill="#14202a">${X.esc(see.title)}</text><path d="M118 102H522" stroke="#14202a" stroke-width="3"/>${told?L.map((t,i)=>`${i===(see.pick||0)?`<rect x="106" y="${112+i*h}" width="428" height="${h-6}" fill="#ffdd3d"/>`:''}<foreignObject x="118" y="${112+i*h}" width="404" height="${h-6}"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 17px/1.2 system-ui;color:#14191d;height:100%;display:flex;align-items:center">${X.esc(t)}</div></foreignObject>`).join(''):'<rect x="104" y="112" width="432" height="234" fill="#cfd8dc"/>'}</g>`}});

/* ---------- level: how deep to recover ---------- */
/** Which column answers it: 0 older machine, 1 newer machine, -1 both. The question names the year, or the vacuum it asks for is in one column only. */
const column=(q,r,need)=>{if(!r||r[1]===r[2])return -1;if(!/%/.test(r[1])){const c=[r[1],r[2]].findIndex(t=>parseFloat(t)===need);return c}const y=+(/\b(19|20)\d\d\b/.exec(q)||[])[0];return y?(y<1994?0:1):-1};
const CUT='Nov. 15, 1993',HG=v=>-.75*PI+PI*1.5*clamp(v/30);
const vacDial=()=>face(900,900,(g,w)=>{const c=w/2,R=w*.47;g.fillStyle='#fbfcfa';g.beginPath();g.arc(c,c,w/2,0,7);g.fill();const ray=(v,a,b,l,col)=>{const f=HG(v)-PI/2;g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.moveTo(c+Math.cos(f)*a,c+Math.sin(f)*a);g.lineTo(c+Math.cos(f)*b,c+Math.sin(f)*b);g.stroke()},word=(t,v,r,px,col)=>{const f=HG(v)-PI/2;font(g,px,750);g.fillStyle=col;g.fillText(t,c+Math.cos(f)*r,c+Math.sin(f)*r)};
 g.textAlign='center';g.textBaseline='middle';g.strokeStyle='#2b9a63';g.lineWidth=26;g.beginPath();g.arc(c,c,R-12,HG(0)-PI/2,HG(30)-PI/2);g.stroke();for(let v=0;v<=30;v++){ray(v,R-28,R-(v%5?48:70),v%5?3:7,'#15191c');if(!(v%5))word(v,v,R-108,54,'#111')}
 // The same vacuum counted the other way, up from nothing: millimeters of mercury absolute.
 g.strokeStyle='#8a5bd0';g.lineWidth=3;g.beginPath();g.arc(c,c,R-172,HG(0)-PI/2,HG(29.92)-PI/2);g.stroke();for(const a of [760,600,400,200,25]){const v=(760-a)/25.4;ray(v,R-172,R-188,5,'#6a3fb5');word(a,v,R-218,29,'#6a3fb5')}
 g.fillStyle='#111';font(g,40,800);g.fillText('in. Hg vacuum',c,c+128);g.fillStyle='#6a3fb5';font(g,30,700);g.fillText('mm Hg absolute',c,c+172)},.28);
X.def('level',{front:true,place:['shop',{back:4.6}],title:'How deep to recover',idle:'The evacuation table and a vacuum gauge. The numbers turn over after you answer.',order:see=>(see.rows||[]).length>1?0:1,
 build(c){
  let pens=[];const g=new T.Group(),dial=Rig.gear(k=>{const refs={},y=44;k.cyl(DARK,9,1,0,.5,0,{bevel:.2});k.cyl('steel',1,y-10,0,(y-10)/2,0);k.cyl('brass',1.3,2.4,0,y-11.6,0,{seg:6});k.cyl(['enamel',{color:'#15181b'}],11.6,3,0,y,0,{axis:'z',bevel:.5,seg:64});k.add(new T.TorusGeometry(11.3,.55,12,72),'chrome',0,y,1.5);k.add(new T.CircleGeometry(11,72),vacDial(),0,y,1.52).castShadow=false;
   const aim=k.at(0,y,1.6);aim.group.userData.keep=true;aim.plate(['plastic',{color:'#e09b17'}],[[-.55,11.1],[.55,11.1],[0,9.5]],.14,0,0,0,{bevel:0});refs.aim=aim.group;
   const nd=k.at(0,y,1.9);nd.group.userData.keep=true;nd.plate(['plastic',{color:'#d8261c'}],[[-.24,-2.6],[.24,-2.6],[.1,9],[-.1,9]],.16,0,0,0,{bevel:0});nd.cyl('chrome',.7,.5,0,0,.1,{axis:'z'});refs.needle=nd.group;return refs}),D=dial.userData.refs;dial.position.set(3.05,0,.35);dial.rotation.y=-.2;g.add(dial);
  let at=0;const set=v=>{at=v;D.needle.rotation.z=-HG(v)},put=slot(g,see=>{
   const rows=see.rows||[],n=rows.length,rh=n>3?7:n>1?9:12,LW=30,CW=17,W=LW+CW*2+3,HH=9,H=HH+n*(rh+1)+3,y0=62,flips=[],lamps=[],inks=[];
   const m=Rig.gear(k=>{for(const x of [-1,1]){k.box(DARK,1.6,y0+1,1.6,x*(W/2-3),(y0+1)/2,-1.4,{r:.2});k.box(DARK,1.8,1.2,18,x*(W/2-3),.6,-1.4,{r:.2})}k.box(['powder',{color:'#141b20'}],W+2,H+1.6,1.4,0,y0-H/2,-1,{r:.5});
    const top=y0-1.6-HH/2,x1=-W/2+LW+1+CW/2,x2=x1+CW+1;k.print(face(900,Math.round(900*HH/(CW*2+1)),(q,w,h)=>{q.fillStyle='#141b20';q.fillRect(0,0,w,h);words(q,'Recovery machine made',0,0,w,h*.42,58,{align:'center',color:'#a9c6d4'});words(q,'Before '+CUT,0,h*.42,w*.49,h*.56,60,{align:'center',color:'#fff',weight:750});words(q,'On or after '+CUT,w*.51,h*.42,w*.49,h*.56,60,{align:'center',color:'#fff',weight:750})}),CW*2+1,HH,(x1+x2)/2,top,-.28);
    rows.forEach((r,i)=>{const y=top-HH/2-(i+.5)*(rh+1),lab=k.at(-W/2+LW/2+.6,y,0);lab.box(DARK,LW,rh,.5,0,0,0,{r:.18});lab.print(face(1100,Math.round(1100*rh/LW),(q,w,h)=>{q.fillStyle='#1d3340';q.fillRect(0,0,w,h);words(q,r[0],36,0,w-60,h,96,{color:'#fff',weight:720})}),LW-.3,rh-.3,0,0,.262);
     const cell=(t,x)=>flip(k,x,y,0,CW,rh,(q,w,h)=>{q.fillStyle='#f2f5f3';q.fillRect(0,0,w,h);words(q,t,20,0,w-40,h,Math.min(118,h*.62),{align:'center',weight:800})});flips.push(cell(r[1],x1),cell(r[2],x2));inks.push([x1,x2].map(x=>{const q=k.at(x,y,.3);q.group.userData.keep=true;const ink=q.add(new T.PlaneGeometry(CW-.3,rh-.3),PEN());ink.castShadow=false;ink.visible=false;return ink}));
     const lp=k.at(0,y,-.1);lp.group.userData.keep=true;lp.box(new T.MeshBasicMaterial({color:AMBER}),W-.4,rh+1,.3,0,0,0,{r:.3}).castShadow=false;lp.group.visible=false;lamps.push(lp.group)});
    return{}});m.position.set(-1.25,0,0);m.rotation.y=.1;
   return{group:m,mid:(y0-H/2)/12,wide:W/12,all:frame([0,(y0-H/2)/12-.2,.2],8.3,H/12+.8,-5,6),turn(t){flips.forEach((f,i)=>f.turn(t*(1+flips.length*.12)-i*.12))},light(i,col=-1){lamps.forEach((l,j)=>l.visible=j===i);inks.forEach((r,j)=>r.forEach((q,k)=>q.visible=j===i&&(col<0||col===k)));pens=inks.flat().filter(q=>q.visible)}}});
  return{group:g,home:{at:[0,3.6,.2],yaw:-14,pitch:8,dist:12.5},enter(){set(0)},spot:()=>[1.35,5.35,.1],lit:()=>pens,
   ask(see,q,b){const p=put(see),a=at;p.turn(0);p.light(-1);D.aim.visible=false;b.go(500,t=>set(mix(a,0,t))).catch(()=>{});return p.all},
   async tell(see,q,b){
    const p=put(see),pick=see.pick||0,loose=/as you can/i.test(see.rows?.[pick]?.[1]||''),need=see.need??0,have=see.have??need,share=/%/.test(see.rows?.[pick]?.[1]||'');p.turn(0);p.light(-1);set(0);D.aim.visible=false;
    await b.fly(frame([-1.25,p.mid,.1],p.wide,p.wide*.5,-1,4),800);const row=see.rows?.[pick]||[],col=column(q?.q||'',row,need);await b.go(1300,t=>p.turn(t),'line');p.light(pick,col);
    // This row is a share of the charge, so the gauge has nothing to add. The sum does.
    if(share){const oz=+(/\bholds? (\d+(?:\.\d+)?) ounces/.exec(q?.q||'')||[])[1];
     return b.panel(oz&&col>=0?[['It holds',oz+' ounces'],['Get out',row[col+1]],['That is',(oz*parseFloat(row[col+1])/100).toFixed(1)+' ounces','','good']]:[['Older machine',row[1]],['Newer machine',row[2],'','good']])}
    await b.wait(1000);
    // The leaking machine has no level of its own, so no mark goes on the dial.
    D.aim.visible=!loose;D.aim.rotation.z=-HG(need);await b.fly({at:[2.6,3.66,.4],yaw:-9,pitch:5,dist:6.4},1000);
    if(loose){await b.go(2200,t=>set(need*ease(t)),'line');b.panel([['Go down to','as low as you can'],['This machine',need+' in. Hg vacuum','any lower, and air and water come in','good']]);await b.wait(1500);await b.fly(p.all,1100);return}
    if(/reads inches of mercury vacuum show/i.test(q?.q||'')){
     const low=b.rig.size()[1]<430,on=(v,r)=>{dial.updateWorldMatrix(true,false);const f=HG(v);return dial.localToWorld(new T.Vector3(Math.sin(f)*r,44/12+Math.cos(f)*r,.18))};D.aim.visible=false;await b.fly({at:[3.02,3.66,.4],yaw:-11,pitch:3,dist:low?4.3:3.5},700);
     await b.go(1700,t=>set(25*ease(t)),'line');const no=b.tag(on(25,.8),'25 inches<b>is not enough</b>',{top:true,dy:46,dx:50});b.panel([['Outer scale','25 in. Hg vacuum','the mistake to watch for','bad']]);await b.wait(2100);no.remove();
     D.aim.visible=true;await b.go(1300,t=>set(mix(25,need,t)));b.tag(on(need,.42),'25 on the purple scale<b>mm Hg absolute</b>',{top:true,dy:low?66:128,dx:low?-50:-70});b.panel([['Purple scale','25 mm Hg absolute'],['Outer scale','about 29 in. Hg vacuum','the same pressure','good']]);return}
    if(need>0)await b.go(1700,t=>set(need*ease(Math.min(1,t*1.15))),'line');set(need);const word=need>25?'25 mm Hg absolute':need?need+' in. Hg vacuum':'0 psig';
    b.panel([['Go down to',word]]);if(have===need){await b.wait(1500);await b.fly(p.all,1100);return}
    await b.wait(900);await b.go(2600,t=>set(mix(need,have,t)));b.panel([['Go down to',word],['Now it reads',have+' in. Hg',have<need?'it drifted back':'deeper than it has to be',have<need?'bad':'good']]);await b.wait(1600);await b.fly(p.all,1100)}}},
 still(see,told){
  // A long cell goes on two lines. With only a row or two there is room for the gauge below.
  const R=see.rows||[],h=Math.min(56,240/Math.max(1,R.length)),pick=see.pick||0,loose=/as you can/i.test(R[pick]?.[1]||''),need=see.need??0,share=/%/.test(R[pick]?.[1]||''),cut=(s,n)=>{if(s.length<=n)return[s];const w=s.split(' ');let i=1,best=1,gap=99;for(;i<w.length;i++){const d=Math.abs(w.slice(0,i).join(' ').length-s.length/2);if(d<gap){gap=d;best=i}}return[w.slice(0,best).join(' '),w.slice(best).join(' ')]},cell=(s,x,y,n,o)=>{const L=cut(s,n),p=L.length>1?15:18;return `<text x="${x}" y="${y-(L.length-1)*8}" font-size="${p}" ${o}>${L.map((l,i)=>`<tspan x="${x}" dy="${i?17:0}">${X.esc(l)}</tspan>`).join('')}</text>`};
  const f=HG(need),gauge=told&&R.length<3&&!share?`<circle cx="320" cy="290" r="86" fill="#fbfcfa" stroke="#8fb9cc" stroke-width="6"/>${[0,5,10,15,20,25,30].map(v=>{const g=HG(v);return `<path d="M${320+Math.sin(g)*82} ${290-Math.cos(g)*82}L${320+Math.sin(g)*72} ${290-Math.cos(g)*72}" stroke="#15191c" stroke-width="3"/><text x="${320+Math.sin(g)*58}" y="${295-Math.cos(g)*58}" font-size="14" font-weight="700" fill="#15191c" text-anchor="middle">${v}</text>`}).join('')}<path d="M320 290L${320+Math.sin(f)*68} ${290-Math.cos(f)*68}" stroke="#d8261c" stroke-width="6" stroke-linecap="round"/><circle cx="320" cy="290" r="7" fill="#333"/><text x="424" y="286" font-size="19" font-weight="700" fill="#ffc759">${loose?'This machine: '+need:need>25?'About 29':need}</text><text x="424" y="310" font-size="17">in. Hg vacuum</text>${need>25?'<text x="424" y="334" font-size="17" fill="#c9a8ff">25 mm Hg absolute</text>':''}`:'';
  return `<g font-family="Segoe UI,system-ui,sans-serif" fill="#edf6fb">${[[306,'Before'],[452,'On or after']].map(([x,t])=>`<text x="${x}" y="44" font-size="15" fill="#a9c6d4">${t}<tspan x="${x}" dy="19">${CUT}</tspan></text>`).join('')}${R.map((r,i)=>`<rect x="40" y="${78+i*h}" width="560" height="${h-6}" rx="6" fill="${told&&i===pick?'#6b4d10':'#1d3340'}"/>${cell(r[0],56,78+i*h+h/2+3,24,'font-weight="600"')}${told?[1,2].map(n=>cell(r[n],n>1?452:306,78+i*h+h/2+3,14,'font-weight="700"')).join(''):''}`).join('')}${gauge}</g>`}});

/* ---------- bars: refrigerants side by side ---------- */
/** Carbon dioxide does not come in a thin throwaway can. It comes in a tall steel cylinder built for its high pressure. */
const co2=()=>Rig.gear(k=>{const s=['paint',{color:'#8d9499',rough:.4,metal:.2,coat:[.3,.3]}],H=16.4;k.lathe(s,[[0,H],[1,H-.05,.1],[1.5,H-.8,.3],[2.9,H-2.5,.9],[3.05,H-3.6,.3],[3.05,.5,.3],[2.7,0,.2],[0,0]],0,0,0,{seg:56});k.cyl('brass',.75,1.5,0,H+.6,0,{bevel:.1});k.cyl('brass',.42,1.7,1.1,H+.75,0,{axis:'x'});k.cyl(['plastic',{color:'#1d2226'}],.95,.55,0,H+1.7,0,{bevel:.12,seg:12});
 const f=Rig.print(900,720,(g,w,h)=>{g.fillStyle='#f6f5ef';g.fillRect(0,0,w,h);g.fillStyle='#3c4a52';g.fillRect(0,0,w,104);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.font='700 50px Inter,Arial,sans-serif';g.fillText('HIGH PRESSURE',w/2,54);g.fillStyle='#12181c';g.font='800 128px Inter,Arial,sans-serif';g.fillText('Carbon',w/2,270);g.fillText('dioxide',w/2,410);g.font='800 110px Inter,Arial,sans-serif';g.fillText('CO₂',w/2,600);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.55}),lw=5/3.07;k.add(new T.CylinderGeometry(3.075,3.075,4,40,1,true,-lw/2,lw),f,0,7.6,0).castShadow=false});
/** Models of single molecules, with the colors and letters of the refrigerants lesson. The bonds keep their real proportions. The balls are smaller than life, so the sticks show.
    Each list starts at a carbon atom: what sits on its four bonds, or on three of them where a second carbon takes the fourth. */
const ATOM={C:[.6,0,'#2b3136','#fff'],H:[.42,1.09,'#f4f6f6','#3a444b'],F:[.56,1.35,'#cdea77','#2d4312'],Cl:[.84,1.76,'#1d9c48','#fff']},
 MADE={'R-12':['CFC','Cl Cl F F'],'R-22':['HCFC','Cl H F F'],'R-134a':['HFC','F F F','F H H']},FOUR=[[-.816,.577,0],[.816,.577,0],[0,-.577,.816],[0,-.577,-.816]],
 atoms=name=>{const [,...on]=MADE[name],two=on.length>1,out=[];on.forEach((list,i)=>{const s=i?1:-1,x=two?s*.765:0;out.push(['C',x,0,0,x,0,0]);list.split(' ').forEach((e,j)=>{const a=(j*120+(i?180:0))*PI/180,d=two?[s*.333,.943*Math.cos(a),.943*Math.sin(a)]:FOUR[j],L=ATOM[e][1];out.push([e,x+d[0]*L,d[1]*L,d[2]*L,x,0,0])})});return out},
 greens=name=>atoms(name).filter(a=>a[0]==='Cl').length;
const BURNS=/^R-(32|454|452B|455|1234|290|600|717|152)/;
X.def('bars',{front:true,place:['shop',{back:4.6}],title:'Refrigerants side by side',idle:'Refrigerants in a row. A column rises behind each one after you answer.',before:q=>q.see.metric==='atoms'?'Refrigerants in a row. A model of what each one is made of comes up after you answer.':'',order:see=>['odp','atoms','gwp'].indexOf(see.metric),
 build(c){
  // The cylinders stand on the floor. The columns rise from a counter behind them, higher than their tops, so not even a sliver hides.
  const g=new T.Group(),TALL=3.2,DECK=1.95,box=new T.BoxGeometry(1.2,1,.72).translate(0,.5,0),flat=c=>new T.MeshBasicMaterial({color:c}),put=slot(g,see=>{
   const items=see.items||[],n=items.length,gap=2.05,wide=n*gap,m=new T.Group(),key=see.metric||'odp',max=Math.max(...items.map(i=>i[key]||0),1e-6);
   m.add(Rig.gear(k=>{k.box(DARK,wide*12+5,DECK*12,13,0,DECK*6,-9,{r:.4});k.box('chrome',wide*12+5.2,.5,.5,0,DECK*12-.25,-2.5,{r:.1});k.box(['powder',{color:'#0f171c'}],wide*12+5,(TALL+.75)*12,1,0,(DECK+(TALL+.75)/2)*12,-15.6,{r:.3});for(const f of key==='atoms'?[]:[.25,.5,.75,1])k.box(['powder',{color:'#486573'}],wide*12-3,.22,.2,0,(DECK+TALL*f)*12,-15);
    items.forEach((it,i)=>k.print(face(560,132,(q,w,h)=>{q.fillStyle='#17242c';q.fillRect(0,0,w,h);words(q,it.name,8,0,w-16,h,104,{align:'center',weight:800,color:'#eef7fb'})},.6),gap*12-1.2,5.4,(i-(n-1)/2)*gap*12,(DECK*12)-3.3,-2.46))}));
   const cols=items.map((it,i)=>{
    const x=(i-(n-1)/2)*gap,j=/carbon dioxide|CO₂|CO2/i.test(it.name)?co2():G.jug({name:it.name,flammable:BURNS.test(it.name)});j.position.set(x,.13,.62);m.add(j);
    const base=Rig.gear(k=>{k.box(DARK,19,1.4,17,0,.7,0,{r:.3})});base.position.set(x,0,.62);m.add(base);
    const lamp=new T.Mesh(new T.BoxGeometry(1.72,.07,1.56),flat(AMBER));lamp.position.set(x,.075,.62);lamp.visible=false;m.add(lamp);
    const mat=new T.MeshStandardMaterial({color:'#4fb0d8',roughness:.25,emissive:'#1c6c92',emissiveIntensity:.6}),bar=new T.Mesh(box,mat);bar.position.set(x,DECK,-.72);bar.castShadow=true;bar.visible=false;m.add(bar);
    const over=new T.Mesh(box,new T.MeshStandardMaterial({color:'#ff6a4d',roughness:.3,emissive:'#8a2412',emissiveIntensity:.7}));over.position.set(x,DECK,-.72);over.scale.set(1.012,1,1.02);over.visible=false;m.add(over);
    return{x,bar,over,lamp,mat,h:TALL*(it[key]||0)/max,v:it[key]||0}});
   const line=new T.Mesh(new T.BoxGeometry(1,.045,.05),flat('#ffd9cf'));line.visible=false;m.add(line);
   // The models stand on the counter and turn slowly. Chlorine has a light of its own.
   const S=4,skin={};let model=[];if(key==='atoms'){for(const e in ATOM)skin[e]=face(512,256,(q,w,h)=>{const [,,c,ink]=ATOM[e];q.fillStyle=c;q.fillRect(0,0,w,h);q.fillStyle=ink;q.textAlign='center';q.textBaseline='middle';font(q,e.length>1?74:82,900);for(const u of [.25,.583,.917])q.fillText(e,u*w,h/2+3)},.12,{roughness:.26});
    skin['?']=face(512,256,(q,w,h)=>{q.fillStyle='#31566a';q.fillRect(0,0,w,h);q.fillStyle='#a9c9d8';q.textAlign='center';q.textBaseline='middle';font(q,120,900);for(const u of [.25,.583,.917])q.fillText('?',u*w,h/2+6)},.12,{roughness:.4});
    model=items.map((it,i)=>{const o=Rig.gear(k=>{k.cyl('steel',.32,17,0,-8.5,0,{seg:20});k.cyl(DARK,3.4,.9,0,-17,0,{bevel:.2,seg:44});const s=k.at(0,1.6,0),t=k.at(0,0,0);s.ball(skin['?'],3.6,0,0,0,{seg:36});s.group.userData.keep=t.group.userData.keep=true;for(const [e,x,y,z,a,b,d] of atoms(it.name)){t.ball(skin[e],ATOM[e][0]*S,x*S,y*S,z*S,{seg:32});if(e!=='C')t.tube(['plastic',{color:'#9aa4aa',rough:.35}],[[a*S,b*S,d*S],[x*S,y*S,z*S]],.13*S,{seg:16})}if(MADE[it.name].length>2)t.tube(['plastic',{color:'#9aa4aa',rough:.35}],[[-.765*S,0,0],[.765*S,0,0]],.13*S,{seg:16});return{turn:t.group,shut:s.group}});o.position.set(cols[i].x,DECK+17.4/12,-.3);m.add(o);return o})}
   return{group:m,cols,max,key,wide,line,model,
    /** One after the other the closed ball goes away and the model opens up. */
    grow(t){model.forEach((o,i)=>{const f=ease(clamp(t*1.6-i*.3)),{turn,shut}=o.userData.refs;turn.visible=f>.01;turn.scale.setScalar(Math.max(.01,f));shut.visible=f<.99;shut.scale.setScalar(Math.max(.01,1-f))})},
    near:frame([0,3.05,0],wide+.4,3.5,-8,5),
    /** Chlorine lights up and the rest steps back. */
    green(t){for(const e in skin)if(e!=='?'){skin[e].emissiveIntensity=e==='Cl'?.12+.75*t:.12*(1-t);skin[e].color.setScalar(e==='Cl'?1:1-.5*t)}},
    all:frame([0,(DECK+TALL)/2+.18,.1],wide+.5,DECK+TALL+.75,-9,6),
    rise(t){cols.forEach((k,i)=>{const f=ease(clamp(t*1.4-i*.4/n));k.bar.visible=t>0&&k.h>.006;k.bar.scale.y=Math.max(.001,k.h*f);k.now=f})},
    light(i){cols.forEach((k,j)=>{k.mat.color.set(j===i?'#ffb52e':'#4fb0d8');k.mat.emissive.set(j===i?'#a86400':'#1c6c92');k.lamp.visible=j===i;k.over.visible=false});if(i<0)line.visible=false},
    limit(v,t){const y=DECK+TALL*v/max;line.visible=t>0;line.scale.x=Math.max(.01,(wide+.2)*ease(t));line.position.set(-(wide+.2)*(1-ease(t))/2,y,-.32);for(const k of cols){k.over.visible=k.v>v&&t>=1;k.over.position.y=y;k.over.scale.y=Math.max(.001,DECK+k.h-y+.004)}return y}}});
  let now=null,spin=.5;c.rig.tick(dt=>{if(!c.rig.calm)spin+=dt*.45;for(const o of now?.model||[])o.userData.refs.turn.rotation.y=Math.sin(spin)*.6});
  return{group:g,home:{at:[0,2.3,.2],yaw:-20,pitch:9,dist:12},spot:()=>[0,1.5,.8],
   ask(see,q,b){const p=now=put(see);p.rise(0);p.grow(0);p.green(0);p.light(-1);return p.all},
   async tell(see,q,b){
    if(see.metric==='atoms'){
     const p=now=put(see),n=see.items.map(i=>greens(i.name)),small=b.rig.size()[0]<560;p.rise(0);p.grow(0);p.green(0);p.light(-1);await b.fly(p.all,500);b.fly(p.near,1700);await b.go(2100,t=>p.grow(t),'line');await b.wait(400);
     b.panel([['Green balls','chlorine','the atom that harms ozone']]);await b.go(900,t=>p.green(ease(t)));
     p.cols.forEach((k,i)=>b.tag([k.x,DECK+2.15,-.3],small?`<b>${MADE[see.items[i].name][0]}</b>`:`${n[i]||'no'} chlorine<b>${MADE[see.items[i].name][0]}</b>`,{cls:small?'':'big',top:true,dy:-8}));return}
    const p=now=put(see),lim=see.limit??(+(/under ([\d,]+)/.exec(q.a?.[q.c]||'')||[])[1]?.replace(',','')||0),warm=p.key==='gwp',word=v=>warm?num(Math.round(v)):String(+v.toFixed(v>.1?2:3)),lb=+(/\bloses ([\d.]+) lb\b/.exec(q?.q||'')||[])[1],hit=p.cols[see.pick];p.rise(0);p.light(-1);await b.fly(p.all,700);
    // The numbers climb with their columns.
    const tags=p.cols.map(k=>b.tag(()=>new T.Vector3(k.x,DECK+Math.max(k.h*(k.now||0),.01),-.36),word(0),{cls:'big',top:true,dy:-9}));
    b.panel([warm?['Warming, pound for pound','CO₂ is 1']:['Ozone damage','R-12 is 1']]);
    await b.go(2000,t=>{p.rise(t);p.cols.forEach((k,i)=>tags[i].set(word(k.v*k.now)))},'line');p.rise(1);p.cols.forEach((k,i)=>tags[i].set(word(k.v)));p.light(see.pick??-1);if(hit)tags[see.pick].el.classList.add('lit');
    if(lim&&lim<p.max){await b.wait(500);let y=0;await b.go(800,t=>{y=p.limit(lim,t)});b.tag([p.wide/2-.1,y,-.3],`Limit<b>${num(lim)}</b>`,{top:true,dy:-26})}
    if(lb&&hit)b.panel([['Each pound warms like',num(hit.v)+' lb of CO₂'],[lb+' lb lost',num(lb*hit.v)+' lb of CO₂','','bad']])}}},
 still(see,told){
  if(see.metric==='atoms'){const I=see.items||[],w=560/Math.max(1,I.length),S=Math.min(30,w*.16),dot=([e,x,y,z],a,b)=>{const [r,,c,ink]=ATOM[e],X0=a+(x+z*.35)*S,Y=b-(y-z*.28)*S;return `<circle cx="${X0}" cy="${Y}" r="${r*S}" fill="${c}" stroke="#0b161d" stroke-width="1.5"/><text x="${X0}" y="${Y+S*.2}" font-size="${S*.56}" font-weight="800" fill="${ink}">${e}</text>`};
   return `<g font-family="Segoe UI,system-ui,sans-serif" text-anchor="middle" fill="#edf6fb">${I.map((it,i)=>{const x=40+w*(i+.5),A=atoms(it.name).sort((p,q)=>p[3]-q[3]),n=greens(it.name);return `${told?A.map(p=>dot(p,x,170)).join('')+`<text x="${x}" y="266" font-size="17">${n||'no'} chlorine</text><text x="${x}" y="298" font-size="28" font-weight="800" fill="#ffc759">${MADE[it.name][0]}</text>`:`<text x="${x}" y="190" font-size="54" font-weight="800" fill="#7c98a6">?</text>`}<text x="${x}" y="352" font-size="22" font-weight="700">${X.esc(it.name)}</text>`}).join('')}<path d="M50 320H590" stroke="#7c98a6" stroke-width="3"/></g>`}
  const I=see.items||[],k=see.metric||'odp',m=Math.max(...I.map(i=>i[k]||0),1e-6),w=520/Math.max(1,I.length);return `<g font-family="Segoe UI,system-ui,sans-serif" text-anchor="middle" fill="#edf6fb">${I.map((it,i)=>{const x=60+w*(i+.5),h=told?230*(it[k]||0)/m:0;return `<rect x="${x-34}" y="${320-h}" width="68" height="${h}" rx="5" fill="${told&&i===see.pick?'#f5b53a':'#4f9fc0'}"/>${told?`<text x="${x}" y="${308-h}" font-size="22" font-weight="800">${num(it[k]||0)}</text>`:''}<text x="${x}" y="352" font-size="19" font-weight="700">${X.esc(it.name)}</text>`}).join('')}<path d="M50 320H590" stroke="#7c98a6" stroke-width="3"/></g>`}});

/* ---------- timeline: dates on a rail ---------- */
X.def('timeline',{front:true,place:['shop',{back:5.2}],title:'The dates',idle:'Dates along a rail, oldest on the left. The signs turn over after you answer.',
 build(c){
  const g=new T.Group(),LONG=8.2,LO=33,HI=61,SW=29,SH=20,tk=new T.BoxGeometry(.22,1,.7);let lit=null;
  const put=slot(g,see=>{
   const M=see.marks||[],n=M.length,a=M[0]?.year??0,z=M[n-1]?.year??1,span=Math.max(1,z-a),xs=[],flips=[],bars=[],lamps=[],yr=M.map(k=>k.year),steps=M.filter(k=>/\d percent/.test(k.text)).length>1,Y=i=>steps||i%2?HI:LO;let glow=null;
   // Room between the signs follows the years, but no two may touch. They take turns, low and high. Shares stand in one row, so the tubes below make a staircase.
   M.forEach((k,i)=>xs.push(steps?i*2.58:i?Math.max(xs[i-1]+1.55,(k.year-a)/span*LONG):0));const long=xs[n-1]||1;xs.forEach((x,i)=>xs[i]=x-long/2);
   const m=Rig.gear(k=>{for(const x of [-1,1])k.box(DARK,3,4,9,x*(long*6+4),2,0,{r:.4});k.box(DARK,long*12+20,2,5,0,5,0,{r:.4});k.box('chrome',long*12+16,.5,.8,0,6.2,0,{r:.2});const ticks=[];for(let y=0;y<=span;y++){let i=0;while(i<n-2&&a+y>M[i+1].year)i++;const f=(a+y-M[i].year)/Math.max(1,(M[i+1]?.year??z)-M[i].year);ticks.push([mix(xs[i],xs[i+1]??xs[i],f)*12,6.7,0])}k.many('steel',tk,ticks);
    // The years light up as they go by.
    const s0=k.at(xs[0]*12,6.7,.9);s0.group.userData.keep=true;s0.add(new T.BoxGeometry(12,.9,.5).translate(6,0,0),new T.MeshBasicMaterial({color:AMBER})).castShadow=false;glow=s0.group;
    M.forEach((q,i)=>{const x=xs[i]*12,y=Y(i);k.cyl('steel',.5,y-14,x,(y-14)/2+6,0);k.ball(['gloss',{color:'#2d7f9d'}],1.15,x,7.1,0);
     flips.push(flip(k,x,y,.6,SW,SH,(c2,w,h)=>{c2.fillStyle='#f2f5f3';c2.fillRect(0,0,w,h);c2.fillStyle='#17506a';c2.fillRect(0,0,w,h*.44);words(c2,String(q.year),0,h*.02,w,h*.42,h*.4,{align:'center',weight:820,color:'#fff'});words(c2,q.text,20,h*.46,w-40,h*.52,h*.205,{align:'center',weight:700,gap:1.1})},(c2,w,h)=>{c2.fillStyle='#5f8496';font(c2,h*.4,800);c2.textAlign='center';c2.textBaseline='middle';c2.fillText('?',w/2,h/2)}));
     const lp=k.at(x,y,.3);lp.group.userData.keep=true;lp.box(new T.MeshBasicMaterial({color:AMBER}),SW+2,SH+2,.3,0,0,0,{r:.4}).castShadow=false;lp.group.visible=false;lamps.push(lp.group);
     // A share gets a glass tube filled to that height.
     const pc=/(\d+) percent/.exec(q.text);if(pc){const s=k.at(x,0,-7);s.cyl('glass',3.4,40,0,26.5,0,{seg:28});const f=s.at(0,6.6,0);f.group.userData.keep=true;f.add(new T.CylinderGeometry(3,3,1,28).translate(0,.5,0),new T.MeshStandardMaterial({color:'#46b5dd',emissive:'#1d6f92',emissiveIntensity:.6,roughness:.2}));f.group.scale.y=.01;bars.push([i,f.group,+pc[1]/100*40])}});return{}});
   const along=f=>{const i=Math.min(n-2,Math.max(0,Math.floor(f))),u=n>1?clamp(f-i):0;return[mix(xs[i],xs[i+1]??xs[i],u),Math.round(mix(yr[i],yr[i+1]??yr[i],u))]};
   return{group:m,xs,yr,n,steps,at:i=>[xs[i],Y(i)/12,0],all:frame([0,2.98,0],long+(steps?3.7:2.75),6,-9,6),flips,grow:steps?.12:.3,
    turn(i,t){flips[i].turn(t);for(const [j,o,h] of bars)if(j===i)o.scale.y=Math.max(.01,h*ease(clamp(t)))},
    /** Let the years run up to sign number f, and say which year that is. */
    run(f){const [x,y]=along(f);glow.visible=f>0;glow.scale.x=Math.max(.001,x-xs[0]);return[x,y]},
    /** The sign that answers it grows and gets a bright edge. The others step back. At the end of the rail it grows inward, so no edge of it leaves the picture. */
    pick(i,t){const g=(this.big||this.grow)*t,over=SW/24*g;flips.forEach((q,j)=>{const on=j===i,x=on?clamp(xs[j],-long/2+over,long/2-over):xs[j];q.group.scale.setScalar(on?1+g:1);q.group.position.x=lamps[j].position.x=x*12;q.group.position.y=lamps[j].position.y=Y(j)+(on&&this.big&&Y(j)===LO?2.5*t:0);q.group.position.z=on?.6+3*t:.6;q.dim(on||i<0?1:1-.5*t);lamps[j].visible=on&&t>0;lamps[j].scale.setScalar(1+g);lamps[j].position.z=.3+3*t});lit=i<0?null:lamps[i]}}});
  const blank=p=>{for(let i=0;i<p.n;i++)p.turn(i,0);p.run(0);p.pick(-1,0)};
  return{group:g,home:{at:[0,2.95,0],yaw:-26,pitch:10,dist:16},spot:()=>[0,.6,.4],lit:()=>lit?[lit]:[],
   ask(see,q,b){const p=put(see);blank(p);return p.all},
   async tell(see,q,b){
    const p=put(see),pick=see.pick||0,small=b.rig.size()[0]<560;p.big=small&&!p.steps?.5:0;blank(p);await b.fly(p.all,700);
    let x=p.xs[0];const clock=b.tag(()=>new T.Vector3(x,.62,.12),String(p.yr[0]),{cls:'big',top:true,dy:42});b.go(620,t=>p.turn(0,t));
    for(let i=1;i<p.n;i++){await b.go(620+Math.min(700,(p.yr[i]-p.yr[i-1])*24),t=>{const [a,y]=p.run(i-1+t);x=a;clock.set(String(y))},'line');b.go(620,t=>p.turn(i,t))}
    await b.wait(700);clock.remove();for(let i=0;i<p.n;i++)p.turn(i,1);
    // How long from one date to the next. Shares have their own tubes to look at.
    // On a phone the buttons stand below the right half, so those counts go above the rail.
    if(!p.steps)for(let i=1,last=-99;i<p.n;i++){const d=p.yr[i]-p.yr[i-1],m=(p.xs[i]+p.xs[i-1])/2,low=!small||m<-.7&&m-last>1.9;if(low)last=m;b.tag([m,.56,.12],d===1?'1 year':d+' years',{top:true,dy:low?38:-8})}
    const [px]=p.at(pick);b.fly({...p.all,at:[px*.03,small?3.2:3,0],yaw:-5,dist:p.all.dist*(small?.97:1.03)},1100);await b.go(1000,t=>p.pick(pick,ease(t)))}}},
 still(see,told){const M=see.marks||[],n=Math.max(1,M.length),w=560/n;return `<g font-family="Segoe UI,system-ui,sans-serif" text-anchor="middle" fill="#edf6fb"><path d="M40 200H600" stroke="#7c98a6" stroke-width="5"/>${M.map((m,i)=>{const x=40+w*(i+.5),lit=told&&i===(see.pick||0);return `<circle cx="${x}" cy="200" r="12" fill="${lit?'#ffc759':'#4f9fc0'}"/>${told?`<text x="${x}" y="170" font-size="27" font-weight="800" fill="${lit?'#ffc759':'#edf6fb'}">${m.year}</text><foreignObject x="${x-w/2+4}" y="224" width="${w-8}" height="110"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 16px/1.25 system-ui;color:#edf6fb;text-align:center">${X.esc(m.text)}</div></foreignObject>`:`<text x="${x}" y="170" font-size="27" font-weight="800" fill="#7c98a6">?</text>`}`}).join('')}</g>`}});
})();
