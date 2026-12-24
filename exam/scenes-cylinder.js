/* Section 608 practice exam, part 8: cylinders. A recovery cylinder on a scale, cut open, and what else its questions need:
   a second one, a throwaway one with a gauge, a small can, four painted ones, and the floor of a van.
   KIND says which question gets which picture. The first pattern that fits the words of the question wins. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
const X=window.ExamScenes,Rig=window.Rig,T=THREE,PI=Math.PI,G=Rig.Gear,H=G.bits,{form}=Rig,{frame,clamp,ease,mix}=X.board,n0=v=>Math.round(v),pct=v=>n0(v*100)+' percent';
/* Pounds in a cubic foot at 77 °F: liquid, and the vapor over it. The level and the scale come from these. */
const RHO={'R-410A':[66.1,4.1],'R-22':[74.3,2.8]};
/* idle: the line under the picture before the answer. fill and note: for the drawing. */
const KIND=[
 {id:'swell',q:/at 80 percent full/i,fill:.8,line:true,note:'Warm liquid takes up more room'},
 {id:'heel',q:/disposable cylinder of an HFC/i,idle:'A disposable cylinder on a scale. The scale says it is almost empty.',fill:.03,note:'The heel is still in there'},
 {id:'sell',q:/different company wants to buy/i,idle:'Two recovery cylinders, with 30 lb of R-22 in each.',fill:.5,note:'For a new owner, it is reclaimed first'},
 {id:'swap',q:/only recovery cylinder has/i,idle:'Your cylinder, with R-22 in it.',fill:.15,note:'R-22 is in this one. Get another'},
 {id:'color',q:/made to hold recovered refrigerant/i,idle:'Four cylinders, painted four ways.',note:'Gray body, yellow top'},
 {id:'room',q:/may hold 40 lb/i,fill:.45,line:true,note:'Full at 66 lb. 66 − 51 = 15 lb'},
 {id:'date',q:/date stamped on the collar/i,idle:'A refillable recovery cylinder. Look for the stamps on its collar.',fill:.35,note:'Tested March 2024. Due again five years later'},
 {id:'van',q:/ride in your van/i,fill:.7,note:'Upright and strapped'},
 {id:'ounces',q:/holds 6 ounces/i,idle:'A recovery cylinder on a scale that is set to ounces.',fill:0,note:'5.4 ÷ 6 = 90 percent'},
 {id:'ship',q:/to a reclaimer\. What has to be on it/i,idle:'A recovery cylinder, ready to go to a reclaimer. Its label faces the wall.',fill:.5,note:'Its name, and a DOT 2.2 label'},
 {id:'burn',q:/R-454B cylinder carries/i,idle:'A cylinder of R-410A and a cylinder of R-454B, before the DOT labels go on.',fill:.5,note:'Green: will not burn. Red: can burn'},
 {id:'pair',q:/sit side by side at 75/i,idle:'A 30 lb cylinder and a 1 lb can, cut open so you can see the liquid.',fill:.7,note:'Both read 79 psig'}],
 kindOf=q=>KIND.find(k=>k.q.test(q?.q||''))||KIND[0];
const NAMES={tankBody:['Recovery cylinder','Made to be refilled, with one kind of refrigerant.'],tankCollar:['Collar','Guards the valves. The empty weight, the water capacity and the test date are stamped into it.'],tankVapor:['Vapor valve','Opens to the top of the cylinder.'],tankLiquid:['Liquid valve','Its tube reaches the bottom.'],dipTube:['Dip tube','Lets the liquid valve reach the bottom.'],tankTag:['Cylinder tag','Says what is inside.'],scalePad:['Refrigerant scale','Weight tells you how much is inside.'],scaleRemote:['Scale handset','Shows the weight.'],scaleZero:['Zero button','Takes the cylinder’s own weight off the reading.'],jug:['Disposable cylinder','Used once, never refilled.'],can:['Small can','Holds about a pound.'],strap:['Strap','Holds the cylinder so it cannot roll or fly.']};
for(const k in NAMES)Rig.PARTS[k]=Rig.PARTS[k]||NAMES[k];
// The second cylinder and the uncut one have the same parts. The four painted ones stay without names: a name would answer the question about color.
for(const n of ['two','whole'])for(const k of ['Body','Collar','Vapor','Liquid','Tag'])Rig.PARTS[n+k]=Rig.PARTS[n+k]||Rig.PARTS['tank'+k];

/** A pressure gauge on a short pipe, for the outlet of a valve. */
const dial=(max,step)=>Rig.gear(k=>{k.tube('brass',[[0,0,0],[1.9,0,0],[1.9,1.5,0]],.2,{bend:.5});const q=k.at(1.9,3.5,.3);return{n:H.gauge(q,1.95,{max,step,tint:'#c92a2a',name:'PRESSURE'})}});
/** A one-pound can with a window in it. */
const small=()=>Rig.gear((k,part)=>{const b=part('can'),wall=[[0,4.9],[.5,4.9],[.62,4.72],[1.22,4.36],[1.32,4.2],[1.32,.2],[1.24,.05],[0,.05]],W=2;
 b.lathe(['paint',{color:'#b7b8ae',rough:.42}],wall,0,0,0,{seg:44,from:W/2,arc:PI*2-W});b.lathe('glass',wall,0,0,0,{seg:24,from:-W/2,arc:W}).renderOrder=5;
 const l=b.add(new T.CylinderGeometry(1.22,1.22,2.2,40),new T.MeshStandardMaterial({color:'#6fc6e6',roughness:.08,transparent:true,opacity:.62,depthWrite:false,emissive:'#1d6f92',emissiveIntensity:.35}),0,1.25,0);l.renderOrder=3;b.cyl('brass',.3,.8,0,5.3,0);b.cyl('brass',.2,.9,.45,5.5,0,{axis:'x'});k.box(['wood',{color:'#7d6243'}],9,10,8,0,-5,0,{r:.15})});
/** The two DOT gas labels, 49 CFR 172.415 and 172.417: a square on its point, green for 2.2 and red for 2.1. */
const diamond=burns=>Rig.print(640,640,(g,w)=>{g.clearRect(0,0,w,w);g.save();g.translate(w/2,w/2);g.rotate(PI/4);g.fillStyle=burns?'#d0211c':'#14804a';g.fillRect(-220,-220,440,440);g.strokeStyle='#fff';g.lineWidth=7;g.strokeRect(-202,-202,404,404);g.restore();g.fillStyle=g.strokeStyle='#fff';
 if(burns){g.beginPath();g.moveTo(320,92);g.bezierCurveTo(338,140,392,160,380,214);g.bezierCurveTo(376,236,352,248,320,248);g.bezierCurveTo(288,248,262,234,262,208);g.bezierCurveTo(262,186,280,180,284,156);g.bezierCurveTo(298,166,302,176,304,188);g.bezierCurveTo(322,160,324,130,320,92);g.fill();g.fillRect(256,258,128,8)}
 else{g.save();g.translate(320,196);g.rotate(-.5);g.beginPath();g.roundRect(-84,-24,136,48,20);g.fill();g.fillRect(50,-10,26,20);g.fillRect(74,-16,10,32);g.restore()}
 g.textAlign='center';g.font='800 50px Inter,Arial,sans-serif';if(burns){g.fillText('FLAMMABLE',320,330);g.fillText('GAS',320,382)}else{g.fillText('NON-FLAMMABLE',320,330);g.fillText('GAS',320,382)}g.font='900 76px Inter,Arial,sans-serif';g.fillText('2',320,520);g.textAlign='left'},{transparent:true,roughness:.5});
/** Part of a van: a ribbed floor, a wall with rails, and a strap. */
const van=()=>Rig.gear((k,part)=>{
 k.box(['rubber',{color:'#24292c',rough:.8}],76,1.2,34,0,.6,0,{r:.2});k.many(['rubber',{color:'#31383c',rough:.75}],form.box(76,.16,.6,.06,1),Array.from({length:15},(_,i)=>[0,1.24,-13+i*2]));
 k.box(['paint',{color:'#7f8a90',rough:.55}],76,54,1.2,0,27,-14,{r:.3});for(const y of [10.4,26]){k.box('galv',76,2,.7,0,y,-13.1,{r:.15});k.many(DARKSLOT,form.box(2.4,.7,.1,.05,1),Array.from({length:14},(_,i)=>[-32.5+i*5,y,-12.72]))}
 for(const x of [-26,26])k.box(['paint',{color:'#6d787e',rough:.55}],3,54,2.2,x,27,-13,{r:.5});
 const s=part('strap'),web=['plastic',{color:'#e8622a',rough:.7}];s.sleeve(web,6.36,1.6,.12,0,10.4,-6.6,{seg:56});for(const d of [-1,1])s.at(d*7.75,10.4,-9.7,[0,-d*.41,0]).box(web,.14,1.6,7,0,0,0,{r:.03});s.box('steel',2.4,2,.9,0,10.4,-.1,{r:.2});s.box(['plastic',{color:'#1b1f22'}],1.5,2.6,.5,0,10.8,.45,{r:.2});return{strap:s.group}});
const DARKSLOT=['plastic',{color:'#15191c'}];

X.def('cylinder',{place:['shop',{back:4.6}],title:'Recovery cylinder',idle:'A recovery cylinder on a scale, cut open so you can see the liquid.',before:q=>kindOf(q).idle,order:see=>see.fill??0,
 build(){
  const g=new T.Group(),sizes=G.cylinder.sizes;sizes.exam=sizes.exam||{...sizes[50],tare:26};   // One question says 26 lb empty, so that is what the stamp says.
  const scale=G.scale(),cyl=G.cylinder({cut:true,size:'exam'}),u=cyl.userData,Y=scale.userData.ports.pad.y,room=u.wc/62.3;g.add(scale,cyl);
  const fillFor=(lb,k='R-410A')=>clamp((lb/room-RHO[k][1])/(RHO[k][0]-RHO[k][1]),0,1),lbIn=f=>room*(f*RHO['R-410A'][0]+(1-f)*RHO['R-410A'][1]),weigh=(lb,note='GROSS',unit='lb')=>scale.userData.set({lb,note,unit});
  /** What only one question needs is built when that question comes up. */
  const have={},need=(k,make)=>{if(!have[k]){have[k]=make();g.add(have[k])}have[k].visible=true;return have[k]},tagOf=o=>{let t=null;o.traverse(x=>{if(/Tag$/.test(x.userData.part||''))t=x});return t};
  const two=()=>need('two',()=>G.cylinder({cut:true,size:'exam',name:'two'})),jug=()=>need('jug',()=>{const j=G.jug({name:'R-410A'});j.position.y=Y;return j}),open=()=>need('open',()=>{const j=G.jug({name:'R-410A',cut:true}),d=dial(400,100);j.position.y=Y;d.position.set(1.3/12,15.3/12,0);j.add(d);j.userData.to=d.userData.refs.n.userData.to;j.userData.set({fill:.03});return j});
  const whole=()=>need('whole',()=>G.cylinder({size:'exam',name:'whole'})),labels=()=>need('labels',()=>{const r=new T.Group,j=[['R-410A',-1.2],['R-454B',.42]].map(([name,x])=>[false,true].map(hot=>{const q=G.jug({name,flammable:hot&&name==='R-454B'});q.position.x=x;r.add(q);return q}));const d=[[-.45,false],[1.17,true]].map(([x,b])=>{const q=Rig.gear(k=>{k.print(diamond(b),8.4,8.4,0,0,0)});q.position.set(x,.36,.3);q.rotation.x=-.12;r.add(q);return q});r.userData={j,d,show(on){j.forEach(p=>p.forEach((q,i)=>q.visible=!!i===on));d.forEach(q=>q.visible=on)}};return r}),row=()=>need('row',()=>{const r=new T.Group;[['#e6e9ea','#c0322b'],[null,null],['#3f7d4d','#3f7d4d'],['#6b4a2f','#22272a']].forEach(([a,b],i)=>{const c=G.cylinder({size:'exam',name:'paint'+i});if(a)c.userData.paint(a,b);r.add(c)});return r});
  const pair=()=>need('pair',()=>{const r=new T.Group,j=G.jug({name:'R-134a',cut:true}),c=small(),d=[dial(200,50),dial(200,50)];j.position.x=-.62;c.position.set(.72,10/12,0);d[0].position.set(1.3/12,15.3/12,0);d[1].position.set(.9/12,5.5/12,0);j.add(d[0]);c.add(d[1]);r.add(j,c);r.userData={j,d};return r}),ride=()=>need('ride',van);
  /** Liquid that stays level while the cylinder tips. It is cut off at a height in the room, not in the cylinder. */
  const slosh=()=>{if(u.slosh)return u.slosh;const I=u.inner,r=I.r-.004,D=.25,p=[];for(let i=0;i<=14;i++){const a=PI/2*i/14;p.push(new T.Vector2(r*Math.sin(a),I.y0+D-D*Math.cos(a)))}for(let i=0;i<=14;i++){const a=PI/2*i/14;p.push(new T.Vector2(r*Math.cos(a),I.y1-D+D*Math.sin(a)))}
   const geo=new T.LatheGeometry(p,64),U={lev:{value:0},rigT:Rig.clock,c:{value:new T.Color('#7fd0ea')}},s=new T.Group;
   for(const [side,order,body] of [[T.BackSide,3,'vec3 b=c*(.3+.07*sin(w.x*21.+rigT*2.1)*sin(w.z*17.-rigT*1.4))+vec3(.7,.9,1.)*.1;gl_FragColor=vec4(b,.8);'],[T.FrontSide,4,'vec3 b=mix(c*.32,c*c*.06,smoothstep(0.,.7,d));b+=(c*.7+.3)*smoothstep(.016,.002,d)*.6;float f=1.-abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(b+vec3(.7,.9,1.)*pow(f,3.)*.3,.72+.2*f);']]){
    const m=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side,uniforms:U,vertexShader:'varying vec3 w,n,e;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 v=viewMatrix*q;e=-v.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*v;}',
     fragmentShader:`uniform float lev,rigT;uniform vec3 c;varying vec3 w,n,e;void main(){float d=lev+sin(w.x*11.+rigT*2.3)*.003-w.y;if(d<0.)discard;${body}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));m.renderOrder=order;m.userData.loose=true;s.add(m)}
   s.userData={U};cyl.add(s);u.slosh=s;return s};
  const base=()=>{for(const k in have)have[k].visible=false;if(u.slosh)u.slosh.visible=false;scale.visible=cyl.visible=true;cyl.position.set(0,Y,0);cyl.rotation.z=0;const t=tagOf(cyl);if(t)t.visible=true;u.set({fill:.35,temp:70,limit:0,liquid:0,vapor:0,stir:0,tag:'R-410A',net:null});weigh(u.tare+lbIn(.35))};
  const FAR={at:[.1,.95,0],yaw:-18,pitch:10,dist:5},NEAR={at:[.12,1,0],yaw:-14,pitch:8,dist:3.7},on=(f,z=.52)=>[0,Y+u.levelAt(f*u.swell(u.now.temp)),z];
  /** The van: how far it has stood up, 0 on its side and 1 upright. */
  const FLOOR=.105,tip=t=>{const a=PI/2*(1-t),R=.511;cyl.rotation.z=-a;cyl.position.set(mix(-.75,0,t),FLOOR+R*Math.sin(a),-.55);const up=FLOOR+u.levelAt(.7),side=FLOOR+R+.32*u.inner.r;slosh().userData.U.lev.value=mix(side,up,ease(t))};

  /* Before the answer. Each gives back the view to look from. */
  const ASK={
   heel(){cyl.visible=false;jug();weigh(2.6,'NET');return frame([.2,.85,0],2.9,2,-16,10)},
   sell(){const b=two();b.position.set(-1.5,0,-.1);b.rotation.set(0,.12,0);for(const o of [cyl,b])o.userData.set({fill:fillFor(30,'R-22'),limit:0,temp:70,tag:'R-22',net:30});weigh(u.tare+30);return frame([-.45,.95,0],4.3,2.5,-10,10)},
   swap(){u.set({fill:fillFor(10,'R-22'),tag:'R-22',net:10});weigh(u.tare+10);return FAR},
   color(){scale.visible=cyl.visible=false;const r=row();r.children.forEach((c,i)=>{c.position.set(-1.98+i*1.32,0,0);c.rotation.y=PI});return frame([0,.9,0],5.6,2.6,-6,10)},
   room(){u.set({fill:fillFor(25)});weigh(51);return FAR},
   ship(){scale.visible=cyl.visible=false;const w=whole();w.rotation.y=PI;w.userData.set({tag:'R-22',net:31});return frame([0,.9,0],3.2,2.2,-14,9)},
   burn(){scale.visible=cyl.visible=false;labels().userData.show(false);return frame([0,.72,0],3.8,2,-6,9)},
   date(){scale.visible=cyl.visible=false;whole().rotation.y=0;return frame([0,.9,0],3.2,2.2,-22,10)},
   ounces(){u.set({fill:0});weigh(5.4/16,'NET','oz');return FAR},
   pair(){scale.visible=cyl.visible=false;const p=pair().userData;p.j.userData.set({fill:.7});for(const d of p.d)d.visible=false;return frame([.05,.85,0],3.4,2.2,-8,9)}};

  /* After it. */
  const TELL={
   async swell(b){
    let share=.35;const at=v=>{share=u.set(v).share;weigh(u.tare+lbIn(u.now.fill));b.panel([['Liquid inside',pct(share),share>.9?'hardly any room left':'',share>.9?'bad':''],['Temperature',n0(u.now.temp)+'°F'],['On the scale',(u.tare+lbIn(u.now.fill)).toFixed(1)+' lb',u.tare+' lb of it is steel']])};
    await b.fly(NEAR);await b.go(2200,t=>at({fill:mix(.35,.8,t),temp:mix(70,77,t),liquid:t<1?1:0,stir:Math.sin(t*PI)}));u.set({limit:.8,liquid:0,stir:0});b.tag(on(.8),'Stop here<b>80 percent</b>',{top:true,dx:92,dy:-34});await b.wait(1100);
    await b.go(2600,t=>at({temp:mix(77,130,t)}));b.tag([-.16,Y+(u.levelAt(.8)+u.inner.y1)/2-.02,.44],'It swelled<b>into this space</b>',{top:true,dx:-100,dy:-34})},
   async heel(b){
    await b.fly(frame([.2,.95,0],2.5,2.1,-12,9));await b.cut(()=>{have.jug.visible=false;open()});const j=have.open;b.mark('want',['jug']);b.tag([.03,Y+.17,.12],'The heel<b>still refrigerant</b>',{top:true,dy:-62,dx:-20});
    await b.go(1300,t=>{const p=201*ease(t);j.userData.to(p);b.panel([['Left inside','2.6 lb'],['R-410A at 70°F',n0(p)+' psig',t>.97?'same as in a full one':'',t>.97?'bad':'']])})},
   async sell(b){
    await b.fly(frame([-.5,1,0],3.7,2.4,-8,9));b.mark('want',['tankBody','twoBody']);b.tag([-1.5,.75,.52],'R-22, 30 lb',{top:true,dy:-30});b.tag([0,Y+.75,.52],'R-22, 30 lb',{top:true,dy:-30});await b.wait(1100);
    b.panel([['To a new owner','reclaimed and tested first','by a certified reclaimer','good'],['Back to the same owner','allowed as it is']])},
   async swap(b){
    const o=two(),A=cyl.position.clone(),left=new T.Vector3(-1.75,0,-.1),right=new T.Vector3(1.95,0,-.6);o.position.copy(left);o.rotation.set(0,.12,0);o.userData.set({fill:0,limit:0,temp:70,tag:'R-410A',net:0});
    await b.fly(frame([.05,1,0],4.9,2.7,-6,10));b.mark('bad',['tankBody']);const old=b.tag([0,Y+.6,.52],'R-22 is in here',{top:true,dy:-40});await b.wait(1500);old.remove();
    const hop=(m,from,to,t)=>{m.position.lerpVectors(from,to,ease(t));m.position.y+=Math.sin(PI*clamp(t,0,1))*.5};await b.go(2600,t=>{hop(cyl,A,right,clamp(t*2,0,1));hop(o,left,A,clamp(t*2-1,0,1));weigh(t<.25?u.tare+10:t<.8?0:u.tare)});
    b.mark('bad',[]);await b.fly(frame([.95,.95,-.2],3.9,2.4,-6,10),900);b.mark('good',['twoBody']);b.tag([0,Y+.75,.52],'Empty, or marked R-410A',{top:true,dy:-44});b.tag([1.95,.55,-.1],'R-22 stays in here',{top:true,dy:-40});b.panel([['R-22 and R-410A mixed','nobody can sort it out on the job','','bad']])},
   async color(b){
    await b.fly(frame([-.55,.95,0],4,2.4,-4,9));b.mark('good',['paint1Body','paint1Collar']);const c=have.row.children[1];await b.wait(700);await b.go(1900,t=>{c.rotation.y=PI*(1-ease(t));c.position.z=.75*ease(t)});await b.fly(frame([-.66,.98,.75],2.7,2,-8,8),1100);
    b.tag([-.86,1.2,1.21],'Yellow top',{top:true,dy:-24,dx:-104});b.tag([-.98,.3,1.17],'Gray body',{top:true,dy:-24,dx:-84});b.panel([['Look for','a DOT mark and a test date','paint alone proves nothing']])},
   async room(b){
    await b.fly(NEAR);b.panel([['On the scale','51 lb']]);await b.wait(900);b.panel([['On the scale','51 lb'],['Steel','26 lb']]);await b.wait(900);u.set({limit:.8});b.tag(on(u.now.fill),'In it now<b>25 lb</b>',{top:true,dx:-96,dy:-26});b.tag(on(.8),'Full<b>40 lb</b>',{top:true,dx:84,dy:-34});
    b.panel([['On the scale','51 lb'],['Steel','26 lb'],['In it now','25 lb'],['Room left','15 lb','40 − 25','good']])},
   async date(b){await b.fly(frame([.02,1.2,.4],.85,.6,-4,7));b.mark('want',['wholeCollar']);b.tag([.12,1.172,.4],'3, then 24<b>tested March 2024</b>',{dy:58,top:true});b.panel([['Last test','March 2024'],['The square between them','the shop that tested it'],['Test it again by','March 2029','commonly every five years','good']])},
   async ship(b){
    const w=have.whole;await b.fly(frame([0,.95,.1],2.7,2.1,-8,8),800);await b.go(1900,t=>{w.rotation.y=PI*(1-ease(t))-.5*ease(t)});b.mark('want',['wholeTag']);b.tag('wholeTag','What is in it<b>R-22, 31 lb</b>',{top:true,dy:-56,dx:-50});await b.wait(900);
    b.tag([.1,.5,.52],'Its DOT label<b>2.2, will not burn</b>',{top:true,dy:-40,dx:74});b.panel([['The name','so they know what is inside','','good'],['The DOT label','so they know the hazard','','good']])},
   async burn(b){
    await b.fly(frame([0,.75,.2],3.4,1.9,-3,8),800);await b.wait(300);await b.cut(()=>have.labels.userData.show(true));b.tag([-1.2,1.5,.1],'R-410A<b>2.2, will not burn</b>',{top:true,dy:-26});await b.wait(700);b.tag([.42,1.5,.1],'R-454B<b>2.1, can burn</b>',{top:true,dy:-26});b.panel([['Green, 2.2','nonflammable gas','','good'],['Red, 2.1','flammable gas','','bad']])},
   async van(b){
    let strap=null;await b.fly(frame([0,.95,-.4],4.4,2.6,-8,10));await b.cut(()=>{strap=ride().userData.refs.strap;strap.visible=scale.visible=false;u.set({fill:0,limit:0});const t=tagOf(cyl);if(t)t.visible=false;slosh().visible=true;tip(0)});
    const old=b.tag([.6,.62,-.5],'Relief valve<b>under liquid</b>',{top:true,dy:-70});b.panel([['On its side','the relief valve sits in liquid','','bad']]);await b.wait(2600);old.remove();
    await b.go(1900,t=>tip(ease(t)));strap.visible=true;await b.fly(frame([0,.88,-.45],3,2,-14,9),900);b.mark('want',['strap']);b.tag([0,1.47,-.5],'Relief valve<b>up in the vapor</b>',{top:true,dy:-24,dx:-116});b.tag([-.42,.98,-.24],'Strap',{top:true,dy:36,dx:-84});b.panel([['Upright and strapped','vapor at the relief valve','','good'],['Collar or cap','guards the valves','','good']])},
   async ounces(b){await b.fly(frame([.3,.95,0],3.1,2.3,-10,9));await b.go(2400,t=>{const oz=5.4*t;weigh(oz/16,'NET','oz');b.panel([['Recovered',oz.toFixed(1)+' oz'],['Share of 6 oz',pct(oz/6),t>.99?'enough when the compressor works':'',t>.99?'good':'']])});b.tag([0,Y+.35,.5],'No liquid to see<b>this little is all vapor</b>',{top:true,dy:-46})},
   async pair(b){
    const p=have.pair.userData;for(const d of p.d){d.visible=true;d.userData.refs.n.userData.to(0)}await b.fly(frame([.1,.95,0],2.9,2.1,-6,8));await b.go(1000,t=>{for(const d of p.d)d.userData.refs.n.userData.to(79*ease(t))});
    b.tag([-.36,1.56,.1],'30 lb cylinder<b>79 psig</b>',{top:true,dy:-46});b.tag([.96,1.5,.1],'1 lb can<b>79 psig</b>',{top:true,dy:62,dx:66});b.panel([['Both','75°F'],['Big cylinder','70 percent liquid']]);await b.wait(700);
    await b.go(3200,t=>{const f=mix(.7,.2,t);p.j.userData.set({fill:f});b.panel([['Both','75°F'],['Big cylinder',pct(f)+' liquid',t>.97?'the needle did not move':'',t>.97?'good':'']])})}};
  return{group:g,home:{at:[.1,.95,0],yaw:-18,pitch:12,dist:6.2},enter:base,spot:()=>[0,Y+.9,.5],
   ask(see,q){base();return ASK[kindOf(q).id]?.()||FAR},
   async tell(see,q,b){base();const k=kindOf(q).id;ASK[k]?.();await TELL[k](b)}}},
 still(see,told,q){
  const k=kindOf(q),say=(t,y=374,c='#edf6fb')=>`<text x="320" y="${y}" fill="${c}" font-size="22" text-anchor="middle">${t}</text>`,jar=(x,w,body,top,edge)=>`<rect x="${x}" y="150" width="${w}" height="180" rx="24" fill="${body}" stroke="${edge}" stroke-width="5"/><path d="M${x+3} 206V174Q${x+3} 153 ${x+24} 153H${x+w-24}Q${x+w-3} 153 ${x+w-3} 174V206Z" fill="${top}"/><rect x="${x+w/2-20}" y="112" width="40" height="36" rx="5" fill="${top}"/>`,wrap=s=>`<g font-family="Segoe UI,system-ui,sans-serif">${s}</g>`;
  if(k.id==='color')return wrap([['#e6e9ea','#c0322b'],['#83898d','#f3ac05'],['#3f7d4d','#3f7d4d'],['#6b4a2f','#22272a']].map(([a,b],i)=>jar(70+i*130,110,a,b,told&&i===1?'#63e6a4':'#0b161f')).join('')+say(told?k.note:'Four cylinders'));
  const f=told?k.fill??.35:.35,y=330-f*230;
  return wrap(`<rect x="230" y="100" width="180" height="230" rx="46" fill="#132e3e" stroke="#c9d6de" stroke-width="7"/>${f>.02?`<path d="M237 ${Math.min(y,316)}H403V${Math.max(290,Math.min(y,316))}Q403 323 366 323H274Q237 323 237 ${Math.max(290,Math.min(y,316))}Z" fill="#46b5dd"/>`:''}<rect x="286" y="62" width="68" height="36" rx="7" fill="#d9a934"/>${told&&k.line?`<path d="M214 146H426" stroke="#ffc759" stroke-width="5" stroke-dasharray="12 8"/><text x="438" y="153" fill="#ffc759" font-size="24" font-weight="700">80 percent</text>`:''}${say(told?k.note:'Recovery cylinder')}`)}});
})();
