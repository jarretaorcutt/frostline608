/* Rig gear: a utility room with cleaners, and the hall outside it. For course/play/whats-in-the-bottle.js. Inches in, feet out.
   const g=Rig.Gear.hazRoom(), S=g.userData;  S.attach(rig) starts the fan.
   The back wall faces +z at z -44. The room runs from x -124 to 62. A wall with a door at x 64, then the hall to x 182.
   S.set({...})   leave out what does not change
     bleach floor mystery win    1 the thing stands on the counter
     acid        [x,y,z] in inches, or null: the big acid cleaner jug
     nums        1 the six parts of the label carry their numbers
     ask         1 a DO NOT USE note stands in front of the bottle with no name     mop  1 the mop is there
     sprays      1 two filled spray bottles stand on the counter, 2 only the second one     labB  1 the new label is on the second one
     label       1 the loose label is out      binder  'counter' | 'rack' | null
     book        1 the open book of data sheets      card  '' or the name of a page, and at  [x,y,z,scale] where it stands
     got         names of the pictures that have been found     names  1 all the names show
     glove goggle   1 the worker has them on        you, mate   [x,z,turn] or null
     pail 1  an open pail    fan 0..3   haze 0..1   gas 0..1      ways 1 marks the four ways in
     drum 0..1   list 1 the new name is on the list      spill 0..1    door 0..1 open
     board 1 the magnet board with an empty label    put   names of the pieces that are on it
   Rig.places.hzCloset   the walls and the floor */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const INK='#14181b',RED='#d01f1a',WHITE='#fbfbf7';

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const fit=(g,t,x,y,wide,px,w=800)=>{font(g,px,w);const k=Math.min(1,wide/g.measureText(t).width);if(k<1)font(g,px*k,w);g.fillText(t,x,y)};
/** Words that wrap. Gives back the next line down. */
const wrap=(g,t,x,y,wide,px,w=600,gap=1.22)=>{font(g,px,w);let line='';for(const q of t.split(' ')){const n=line?line+' '+q:q;if(line&&g.measureText(n).width>wide){g.fillText(line,x,y);y+=px*gap;line=q}else line=n}if(line){g.fillText(line,x,y);y+=px*gap}return y};
/** One hazard picture: a red square on its point with a black sign. s is half its height. Drawn from scratch. */
const pic=(g,x,y,s,kind)=>{g.save();g.translate(x,y);g.scale(s,s);
 g.fillStyle=RED;g.beginPath();g.moveTo(0,-1);g.lineTo(1,0);g.lineTo(0,1);g.lineTo(-1,0);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(0,-.83);g.lineTo(.83,0);g.lineTo(0,.83);g.lineTo(-.83,0);g.fill();g.fillStyle=g.strokeStyle=INK;g.lineCap=g.lineJoin='round';
 const flame=(X,Y,k)=>{g.save();g.translate(X,Y);g.scale(k,k);g.beginPath();g.moveTo(-.1,.46);g.bezierCurveTo(-.5,.34,-.42,-.02,-.2,-.16);g.bezierCurveTo(-.24,.02,-.14,.04,-.12,-.04);g.bezierCurveTo(-.1,-.26,.04,-.36,.0,-.6);g.bezierCurveTo(.22,-.44,.2,-.24,.24,-.08);g.bezierCurveTo(.3,-.12,.3,-.2,.28,-.26);g.bezierCurveTo(.48,-.02,.46,.34,.12,.46);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(-.02,.44);g.bezierCurveTo(-.24,.32,-.12,.14,-.02,-.02);g.bezierCurveTo(.02,.12,.2,.24,.06,.44);g.fill();g.fillStyle=INK;g.restore()};
 const line=(...p)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()},dot=(X,Y,r)=>{g.beginPath();g.arc(X,Y,r,0,7);g.fill()};
 if(kind==='flame'){flame(0,-.06,.98);g.fillRect(-.36,.44,.72,.08)}
 else if(kind==='oxid'){flame(0,-.24,.62);g.lineWidth=.1;g.beginPath();g.arc(0,.2,.2,0,7);g.stroke();g.fillRect(-.32,.45,.64,.07)}
 else if(kind==='excl'){g.beginPath();g.moveTo(-.12,-.56);g.lineTo(.12,-.56);g.lineTo(.07,.2);g.lineTo(-.07,.2);g.fill();dot(0,.4,.11)}
 else if(kind==='gas'){g.save();g.rotate(-.42);g.beginPath();g.moveTo(-.52,-.13);g.quadraticCurveTo(-.6,0,-.52,.13);g.lineTo(.3,.13);g.quadraticCurveTo(.4,.12,.42,.05);g.lineTo(.54,.05);g.lineTo(.54,-.05);g.lineTo(.42,-.05);g.quadraticCurveTo(.4,-.12,.3,-.13);g.fill();g.restore()}
 else if(kind==='bomb'){dot(-.04,.16,.24);g.lineWidth=.07;for(const [a,b,c,d] of [[-.3,-.08,-.44,-.2],[-.12,-.2,-.18,-.42],[.1,-.18,.18,-.44],[.26,-.02,.44,-.16],[.3,.2,.5,.2]])line(a,b,c,d);for(const [a,b,c] of [[-.3,-.3,.05],[.02,-.38,.06],[.34,-.32,.05],[.42,.02,.05],[-.44,.02,.05],[-.36,.3,.05]])dot(a,b,c);g.fillRect(-.4,.42,.74,.06)}
 else if(kind==='skull'){g.lineWidth=.12;line(-.46,.14,.46,.48);line(.46,.14,-.46,.48);for(const [a,b] of [[-.48,.1],[-.5,.2],[.48,.1],[.5,.2],[-.48,.44],[-.42,.53],[.48,.44],[.42,.53]])dot(a,b,.07);g.beginPath();g.ellipse(0,-.2,.31,.32,0,0,7);g.fill();g.fillRect(-.17,0,.34,.2);g.fillStyle='#fff';dot(-.13,-.16,.09);dot(.13,-.16,.09);g.beginPath();g.moveTo(0,-.05);g.lineTo(.045,.03);g.lineTo(-.045,.03);g.fill();for(const X of [-.08,0,.08])g.fillRect(X-.012,.09,.024,.11)}
 else if(kind==='health'){dot(0,-.4,.17);g.beginPath();g.moveTo(-.09,-.28);g.lineTo(.09,-.28);g.quadraticCurveTo(.4,-.2,.42,.02);g.lineTo(.42,.34);g.lineTo(.27,.5);g.lineTo(-.27,.5);g.lineTo(-.42,.34);g.lineTo(-.42,.02);g.quadraticCurveTo(-.4,-.2,-.09,-.28);g.fill();g.fillStyle='#fff';g.beginPath();for(let i=0;i<16;i++){const r=i%2?.08:i%4?.2:.27,a=i/16*PI*2-PI/2;g[i?'lineTo':'moveTo'](Math.cos(a)*r,.1+Math.sin(a)*r)}g.fill()}
 else if(kind==='corr'){g.lineWidth=.05;const tube=(X,Y,a)=>{g.save();g.translate(X,Y);g.rotate(a);g.fillRect(-.2,-.07,.4,.14);g.fillStyle='#fff';g.fillRect(-.14,-.035,.2,.035);g.restore()};tube(-.2,-.42,-.42);tube(.26,-.36,.42);
  for(const [a,b] of [[-.36,-.2],[-.36,-.06],[-.3,-.13],[.44,-.14],[.42,0],[.37,-.08]]){g.beginPath();g.ellipse(a*.92,b,.028,.05,0,0,7);g.fill()}
  g.beginPath();g.moveTo(-.62,.1);g.lineTo(-.42,.1);g.lineTo(-.36,.2);g.lineTo(-.28,.16);g.lineTo(-.22,.1);g.lineTo(-.08,.1);g.lineTo(-.08,.24);g.lineTo(-.48,.24);g.fill();
  g.beginPath();g.moveTo(.06,.3);g.quadraticCurveTo(.1,.14,.3,.14);g.lineTo(.34,.2);g.lineTo(.42,.18);g.lineTo(.46,.12);g.lineTo(.6,.14);g.lineTo(.5,.26);g.lineTo(.2,.38);g.fill();g.fillRect(-.4,.42,.8,.06)}
 g.restore()};
const sheet=(w,h,draw,bg=WHITE)=>Rig.print(w,h,(g,W,H)=>{g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=INK;draw(g,W,H)},{roughness:.62});
/** A small label on a bottle: the name on a color, the word, the picture, what it does. */
P.hzMini=({name,word,pics=[],haz,tint,ink='#fff'})=>sheet(520,560,(g,w,h)=>{g.fillStyle=tint;g.fillRect(0,0,w,186);g.fillStyle=ink;g.textAlign='center';const [a,b]=name.split('|');if(b){fit(g,a,w/2,86,w-36,82,900);fit(g,b,w/2,160,w-36,66,800)}else fit(g,a,w/2,122,w-36,88,900);
 g.fillStyle=INK;if(word){pics.forEach((k,i)=>pic(g,w/2+(i-(pics.length-1)/2)*200,304,102,k));g.fillStyle=word==='DANGER'?RED:INK;fit(g,word,w/2,472,w-50,70,900);g.fillStyle=INK;fit(g,haz,w/2,528,w-40,38,700)}else{fit(g,haz,w/2,330,w-50,52,700)}g.textAlign='left'});
P.hzPic=(kind,name,S)=>sheet(480,590,(g,w)=>{const on=S.now.names||S.now.got.includes(kind);g.fillStyle=on?'#dff0e2':'#ecebe4';g.fillRect(0,0,w,590);pic(g,w/2,238,222,kind);g.fillStyle=on?'#0d5a35':'#b9b8b0';g.fillRect(0,482,w,108);if(on){g.fillStyle='#fff';g.textAlign='center';fit(g,name,w/2,554,w-26,58,800);g.textAlign='left'}});
P.hzRow=(n,t)=>sheet(860,124,(g,w,h)=>{g.fillStyle=n%2?'#eef2f3':'#dfe7ea';g.fillRect(0,0,w,h);g.fillStyle='#1d5a74';g.fillRect(0,0,104,h);g.fillStyle='#fff';g.textAlign='center';font(g,70,900);g.fillText(n,52,87);g.textAlign='left';g.fillStyle=INK;fit(g,t,124,82,w-140,58,700)});
const PAGE={
 s4:['4','First aid',[['Eyes','Rinse with water for several minutes. Contact lenses out, if easy. Keep rinsing.'],['Skin','Wash with plenty of water.'],['Breathed in','Go to fresh air.'],['Swallowed','Rinse your mouth.'],['Poison Control','1-800-222-1222']]],
 s8:['8','What to wear',[['Gloves','Nitrile'],['Eyes','Chemical splash goggles']]],
 s8b:['8','Fresh air, what to wear',[['Air','Exhaust fan on HIGH the whole time'],['Gloves','Nitrile'],['Eyes','Chemical splash goggles']]],
 s7:['7','Storage',[['Keep away from','Bleach. Mixing makes a poison gas.'],['Where','Down low, in a tray, lid tight']]],
 s6:['6','Spills',[['First','Leave. Keep everybody away.'],['Then','Call the trained spill team.'],['Clean up','Trained people only, with the right gear']]]};
P.hzPage=S=>sheet(760,980,(g,w,h)=>{const q=PAGE[S.now.card];if(!q)return;g.fillStyle='#1d5a74';g.fillRect(0,0,w,168);g.fillStyle='#fff';font(g,46,700);g.fillText('SECTION '+q[0],34,62);fit(g,q[1],34,138,w-64,72,900);const [A,B,C,Y]=q[2].length>3?[46,42,22,246]:q[2].length>2?[62,64,34,252]:[88,100,56,290];let y=Y;for(const [a,b] of q[2]){g.fillStyle='#1d5a74';fit(g,a,34,y,w-60,A,900);y+=B*1.18;g.fillStyle=INK;y=wrap(g,b,34,y,w-60,B,700,1.14)+C+A*.2}});
P.hzSign=(t,bg,ink='#fff',w=900,h=200)=>sheet(w,h,(g,W,H)=>{g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';const l=t.split('|'),n=l.length;l.forEach((q,i)=>fit(g,q,W/2,H*(i+.5)/n+H*.02,W-50,H/n*.7,900))},bg);
P.hzList=S=>sheet(760,700,(g,w)=>{g.fillStyle='#1d3440';g.fillRect(0,0,w,122);g.fillStyle='#fff';fit(g,'CHEMICALS IN THIS ROOM',30,84,w-60,60,900);['Plum Creek Bleach','Stonecut Acid Cleaner','Meadow Floor Cleaner','Halyard Floor Stripper','Rill Cutting Fluid'].forEach((t,i)=>{if(i===4&&!S.now.list){g.strokeStyle='#8c959a';g.lineWidth=4;g.beginPath();g.moveTo(40,214+i*112);g.lineTo(w-40,214+i*112);g.stroke();return}if(i===4){g.fillStyle='#ffe07a';g.fillRect(20,136+i*112,w-40,100)}g.fillStyle=INK;fit(g,t,40,206+i*112,w-80,60,700)})});
/** The label for a bottle you fill yourself. */
const shop=(g,w,h)=>{g.fillStyle=WHITE;g.fillRect(0,0,w,h);g.fillStyle='#1f7a4a';g.fillRect(0,0,w,h*.28);g.fillStyle='#fff';g.textAlign='center';fit(g,'Meadow Floor Cleaner',w/2,h*.19,w-30,h*.17,900);pic(g,h*.36,h*.64,h*.31,'excl');g.fillStyle=INK;const x=h*.7+(w-h*.7)/2,W=w-h*.72;fit(g,'WARNING',x,h*.52,W-20,h*.19,900);fit(g,'Badly irritates',x,h*.72,W-24,h*.13,700);fit(g,'your eyes',x,h*.87,W-24,h*.13,700);g.textAlign='left'};
P.hzShop=()=>sheet(700,440,shop);
P.hzPiece=(t,o={})=>sheet(o.w||620,o.h||190,(g,w,h)=>{if(o.pic){pic(g,w/2,h/2,h*.47,o.pic);return}g.fillStyle=o.ink||INK;g.textAlign='center';g.textBaseline='middle';const l=t.split('|');l.forEach((q,i)=>fit(g,q,w/2,h*(i+.5)/l.length+(l.length>1?(l.length/2-i-.5)*h*.12:0)+h*.03,w-34,h/l.length*(l.length>1?.66:.62),o.bold||900));g.textAlign='left'},o.bg||WHITE);
P.hzBlank=()=>sheet(900,960,(g,w,h)=>{g.strokeStyle='#8d9aa0';g.lineWidth=5;g.setLineDash([22,16]);const f=(n,x,y,W,H)=>{g.strokeRect(x,y,W,H);g.fillStyle='#a9b4b8';g.textAlign='center';g.textBaseline='middle';font(g,84,900);g.fillText(n,x+W/2,y+H/2+4)};const u=50,X=q=>(q+9)*u,Y=q=>(9.6-q)*u;f(1,X(-7.9),Y(8.6),15.8*u,3.2*u);f(2,X(0),Y(3.9),8.6*u,2.8*u);f(3,X(0),Y(-.4),8.6*u,3.9*u);f(4,X(-8.5),Y(3.5),7.6*u,7.6*u);g.setLineDash([]);g.textBaseline='alphabetic';g.fillStyle='#5f6d73';font(g,46,700);g.fillText('Label for the spray bottle',w/2,h-52);g.textAlign='left'});

/* the eight pictures and the sixteen sections */
const PICS=[['flame','Flame'],['oxid','Flame over circle'],['excl','Exclamation mark'],['gas','Gas cylinder'],['corr','Corrosion'],['skull','Skull and crossbones'],['health','Health hazard'],['bomb','Exploding bomb']];
const SECT=['Identification','Hazards','What is in it','First aid','Fighting a fire','Spills and leaks','Handling and storage','Limits and what to wear','Look, smell, flash point','What it reacts with','Harm to your health','Harm to nature','Throwing it away','Shipping','Other rules','Date it was revised'];
/* names start with hz so that they never meet the names of other gear */
const N={hzBleach:['Bleach','Plum Creek Bleach. It has its label on.'],hzFloor:['Floor cleaner','Meadow Floor Cleaner, one gallon, with the label of its maker.'],hzMystery:['Yellow spray bottle','No name, no word, no picture.'],hzAsk:['Do not use','A note for everybody, until somebody knows what it is.'],hzWin:['Glass cleaner','A spray bottle with a label.'],hzAcid:['Acid cleaner','Stonecut Acid Cleaner. It takes scale off concrete and burns skin.'],
 hzLblName:['Name','What the chemical is called. The same name is on the list and on the data sheet.'],hzLblPic:['Red picture','Shows the kind of danger.'],hzLblWord:['“DANGER”','The signal word.'],hzLblHaz:['“Burns skin and eyes”','What it can do to you.'],hzLblDo:['Small print in the middle','How to stay safe, what to do if it goes wrong, how to store it and how to get rid of it.'],hzLblWho:['Bottom line','Who made it, with address and phone.'],
 hzSprayA:['Blue spray bottle','You filled it, and you will use it up today.'],hzSprayB:['Red spray bottle','You filled it for the night crew.'],hzLoose:['New label','Name, word, picture and what it does.'],hzBinder:['Data sheet binder','One data sheet for each hazardous chemical in the room.'],hzBook:['Open data sheet','Sixteen sections, always in the same order.'],hzPage:['Page of the data sheet','The part you need right now.'],
 hzShelf:['Shelf','Towels and rolls.'],hzCounter:['Steel counter','A place to work.'],hzStand:['Low stand with a tray','The tray catches a leak.'],hzEyewash:['Eyewash','Push the handle and hold your eyes open in the water.'],hzCabinet:['Flammables cabinet','A steel cabinet for liquids that burn.'],hzList:['Chemical list','Every hazardous chemical in this place, by name.'],
 hzPeg:['Hooks','Gloves and eye protection.'],hzNitrile:['Blue nitrile gloves','A plastic-like glove that many liquids cannot get through quickly.'],hzLeather:['Leather gloves','Good against scrapes. Liquid soaks in.'],hzCotton:['Cotton gloves','They soak up liquid and hold it on your skin.'],hzGoggles:['Splash goggles','They seal against your face all the way around.'],hzGlasses:['Safety glasses','Open at the top and the sides.'],
 hzFan:['Exhaust fan','Pulls the air out of the room.'],hzPail:['Open pail','Halyard Floor Stripper. Its vapor stings.'],hzDrum:['New drum','Rill Cutting Fluid. Nobody here has used it before.'],hzJug:['Tipped pail','It is still running out.'],hzSpill:['Spill','A chemical on the floor.'],hzMop:['Mop and bucket','For water and soap.'],
 hzYou:['You','At work.'],hzMate:['Your coworker','Standing close to the spill.'],hzDoor:['Door to the hall','The way out.'],hzRack:['Holder on the wall','Outside the room, with no lock.'],hzPhone:['Phone','In the hall.'],hzFile:['Locked office cabinet','Only the boss has the key.'],hzHigh:['Shelf up high','You need a ladder to reach it.'],hzPoster:['Eight hazard pictures','The only eight that OSHA requires.'],hzExt:['Fire extinguisher','In the hall by the door.'],
 hzBoard:['Empty label','Waiting for four pieces.'],hzP1:['“Meadow Floor Cleaner”','A piece for the label.'],hzP2:['“WARNING”','A piece for the label.'],hzP3:['“Badly irritates your eyes”','A piece for the label.'],hzP4:['Picture with an exclamation mark','A piece for the label.'],hzP5:['“$12.49”','A price.'],hzP6:['“Smells like pine”','A nice smell.'],hzP7:['“SAFE!”','Just a word.'],
 hzWayEyes:['Eyes','A splash, or vapor.'],hzWayNose:['Nose','You breathe it in.'],hzWayMouth:['Mouth','From your hands to your food.'],hzWaySkin:['Skin','Some of it soaks through.']};
PICS.forEach(([k,n])=>N['hzPic_'+k]=[n,'One of the eight pictures.']);SECT.forEach((t,i)=>N['hzS'+(i+1)]=[`Section ${i+1}: ${t}`,'One of the 16 sections.']);Object.assign(Rig.PARTS,N);

/** A soft cloud. much 0 to 1, up: how far it is pulled to the fan. */
const cloud=(x,y,z,w,h,d,n,color)=>{const q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),r=Rig.rng(31),a=[];g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);for(let i=0;i<n;i++){const s=()=>(r()+r()-1);a.push((x+s()*w)/12,(y+s()*h)/12,(z+s()*d)/12,r())}g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=n;
 const u={much:{value:0},rigT:Rig.clock,tint:{value:new T.Color(color)}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'attribute vec4 a;uniform float much,rigT;varying vec2 u;varying float k;void main(){u=uv*2.-1.;k=smoothstep(a.w-.1,a.w+.1,much*1.2);vec3 p=a.xyz+vec3(sin(rigT*.5+a.w*50.),cos(rigT*.4+a.w*90.),sin(rigT*.45+a.w*70.))*.16;vec4 q=modelViewMatrix*vec4(p,1.);q.xy+=u*(1.+a.w)*.36;gl_Position=projectionMatrix*q;}',
  fragmentShader:'uniform vec3 tint;varying vec2 u;varying float k;void main(){float r=length(u),d=smoothstep(1.,0.,r)*k*.2;if(d<.004)discard;gl_FragColor=vec4(tint,d);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));m.userData={keep:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=9;m.set=v=>{u.much.value=v;m.visible=v>.01};return m};

const pvc=(color,rough=.42)=>['plastic',{color,rough}];
/** A one gallon jug with a flat front. Its foot is at 0. */
const gallon=(q,color,cap,label)=>{q.box(pvc(color),6.4,8.6,4.6,0,4.35,0,{r:1.1,s:4});q.lathe(pvc(color),[[1.05,10.4],[1.15,9.6,.3],[2.4,8.4,.5],[2.4,8]],-.6,0,0,{seg:24});q.cyl(pvc(cap),1.3,1.1,-.6,10.8,0,{seg:24,bevel:.15});q.tube(pvc(color),[[.4,9.4,0],[2.2,10.2,0],[3.1,8.9,0],[3,7.4,0]],.5,{bend:.7,seg:10});q.print(label,5.5,5.9,0,4.2,2.36)};
/** A trigger spray bottle. */
const spray=(q,body,head,o={})=>{q.box(o.clear?['glass',{color:body,clear:.55,rough:.14}]:pvc(body),3.9,6.6,2.7,0,3.35,0,{r:.85,s:4});if(o.liquid)q.box(['gloss',{color:o.liquid,rough:.3}],3.4,4.6,2.2,0,2.7,0,{r:.7,s:3});q.lathe(pvc(body),[[.75,7.9],[.8,7.3,.2],[1.6,6.6,.4],[1.6,6.3]],0,0,0,{seg:20});q.cyl(pvc(head),.95,.9,0,8.2,0,{seg:20,bevel:.12});q.box(pvc(head),1.5,1.5,3.7,0,9.3,.4,{r:.4});q.cyl(pvc('#22282c'),.42,.7,0,9.5,2.5,{axis:'z',seg:12});q.box(pvc('#22282c'),.6,2.3,.5,0,7.9,1.9,{r:.2,rot:[-.35,0,0]})};
/** Splash goggles: a soft frame that goes all the way around, and a clear front. */
const rim=(q,x,y,z,w,h)=>{const a=w/2,b=h/2,c=b*.55,m=pvc('#e8862a',.5),pts=[[-a+c,b],[a-c,b],[a,b-c],[a,-b+c],[a-c,-b],[w*.12,-b],[0,-b*.45],[-w*.12,-b],[-a+c,-b],[-a,-b+c],[-a,b-c],[-a+c,b],[0,b]];q.tube(m,pts.map(p=>[x+p[0],y+p[1],z]),.3,{bend:.4,seg:8});q.box(['glass',{color:'#cfeaf2',clear:.3}],w-.5,h-.5,.2,x,y,z+.12,{r:.08});for(const s of [-1,1])q.box(m,.5,h*.8,1.5,x+s*a,y,z-.8,{r:.2})};
/** Things on a hand or a face, for a person who stands. */
const suit=(man,name)=>{const R={};const q=Rig.gear(k=>{const g=k.at(0,0,0);g.group.userData.keep=true;R.gloves=g.group;const m=pvc('#2f6fd0',.5);for(const s of [-1,1]){const b=g.ball(m,1,s*8.45,32.5,3.5,{seg:16});b.scale.set(1.75,3.5,1.7);b.rotation.x=.34;g.cyl(m,1.95,3.4,s*8.6,36.1,2.2,{rot:[-.34,0,0],seg:18,r2:1.7})}
  const e=k.at(0,0,0);e.group.userData.keep=true;R.goggles=e.group;rim(e,0,63.2,4.9,6.2,2.8);e.tube(['cloth',{color:'#22282c'}],Array.from({length:17},(_,i)=>{const f=(i/16*1.5+.25)*PI*1;const a=PI/2+.62+i/16*(2*PI-1.24);return[Math.cos(a)*3.75,63.4,Math.sin(a)*4.4-.3]}),.34,{soft:true,steps:36,seg:6});
  if(name==='hzYou'){const w=k.at(0,0,0);w.group.userData.keep=true;R.ways=w.group;const m=['enamel',{color:'#ff5a1f',rough:.3}];for(const [n,x,y,z,r] of [['hzWayEyes',1.35,63.3,5.5,.42],['hzWayNose',0,61.5,6,.34],['hzWayMouth',0,60.1,5.3,.34],['hzWaySkin',-1.1,56.9,2.7,.42]])w.part(n,x,y,z).ball(m,r,0,0,0,{seg:14})}});man.add(q);return R};

G.hazRoom=()=>{const R={},g=new T.Group(),S={};S.now={bleach:1,floor:1,mystery:1,win:1,acid:[-80,17,-32],sprays:0,labB:0,label:0,binder:'rack',book:0,card:'',at:[0,36,-30,1],got:[],names:0,glove:0,goggle:0,you:null,mate:null,pail:0,fan:0,haze:0,gas:0,ways:0,drum:0,list:0,spill:0,door:1,board:0,put:[]};
 const now=S.now,pics=PICS.map(([k,n])=>P.hzPic(k,n,S)),page=P.hzPage(S),list=P.hzList(S);
 const room=Rig.gear((k,part)=>{
  const ST='stainless',galv='galv',keep=(n,x=0,y=0,z=0,rot)=>{const q=part(n,x,y,z,rot);q.group.userData.keep=true;R[n]=q.group;return q};
  /* the counter and the shelf over it */
  {const c=part('hzCounter',-20,0,-28);c.box(ST,80,1.6,28,0,35,0,{r:.25});c.box(ST,80,4,1,0,38,-13.6,{r:.2});c.box(ST,76,1.1,22,0,9,-1,{r:.2});for(const x of [-37,37])for(const z of [-11.5,11.5])c.cyl(ST,.85,34,x,17.4,z,{seg:14});
   for(const [x,w,h,col] of [[-26,15,11,'#b58a5a'],[-7,13,9,'#a87f52'],[22,18,12,'#b58a5a']]){c.box(['paper',{color:col}],w,h,14,x,9.6+h/2,-1,{r:.15});c.box(['paper',{color:'#d8c7a6'}],2,h+.1,14.1,x,9.6+h/2,-1,{r:.05})}
   const s=part('hzShelf',-38,62,-38);s.box(['paint',{color:'#d7dbd6'}],44,1.2,11.4,0,0,0,{r:.2});for(const x of [-17,17])s.box(ST,1,7,8,x,-3.6,-1.2,{r:.2});for(const x of [-17,-11.6,-6.2]){s.cyl(['paper',{color:'#efeee8'}],2.6,9,x,5.1,0,{seg:26});s.cyl(['paper',{color:'#9a7b55'}],.8,9.1,x,5.1,0,{seg:14})}s.box(['cloth',{color:'#6f93a8'}],11,5,8,4,3.1,0,{r:.8,s:3});for(const x of [13,18])s.cyl(['paper',{color:'#e9dfc8'}],2.1,4,x,2.6,0,{seg:22})}
  /* eyewash */
  {const e=part('hzEyewash',-108,0,-30);e.cyl('galv',1.5,37,0,18.5,0,{seg:18});e.cyl('galv',5,.8,0,.4,0,{seg:24});e.lathe(['paint',{color:'#f0c21d',rough:.4}],[[6.4,41,.3],[5.6,38,.8],[2,36.4,.4],[0,36.4]],0,0,0,{seg:32});e.lathe(['paint',{color:'#c89d12',rough:.5}],[[0,38.4],[5,39],[6.2,41]],0,0,0,{seg:32});for(const s of [-1,1]){e.cyl('chrome',.4,4,s*2.4,40.4,0,{seg:12});e.ball(pvc('#2a8f57'),1.1,s*2.4,42.8,0,{seg:14})}e.box(['paint',{color:'#1f8a53'}],5,2.4,.6,7.4,40,2,{r:.2});e.tube('galv',[[0,34,-1],[0,34,-13]],1);e.box(['paint',{color:'#1f8a53'}],16.6,10.6,.3,0,60,-13.6,{r:.1});e.print(P.hzSign('EYE|WASH','#1f8a53','#fff',640,400),16,10,0,60,-13.4)}
  /* the low stand with its tray, away from the counter */
  {const s=part('hzStand',-80,0,-32);s.box(['paint',{color:'#3f6f96'}],22,1.4,18,0,14,0,{r:.25});for(const x of [-10,10])for(const z of [-8,8])s.box(['paint',{color:'#3f6f96'}],1.4,13.4,1.4,x,6.7,z,{r:.2});const t=pvc('#20527c');s.box(t,20,.6,16,0,15,0,{r:.1});for(const z of [-8,8])s.box(t,20.6,2.4,.6,0,16,z,{r:.15});for(const x of [-10,10])s.box(t,.6,2.4,16,x,16,0,{r:.15});s.print(P.hzSign('ACID ONLY','#fff',INK,760,190),12,3,0,8.2,9.2);s.box(['paint',{color:'#fff'}],12.4,3.4,.3,0,8.2,9,{r:.05})}
  /* the flammables cabinet, and the list over it */
  {const f=part('hzCabinet',47,0,-34),y=['paint',{color:'#f0be12',rough:.38}];f.box(y,26,42,17,0,23,0,{r:.4});f.box(['paint',{color:'#3a4146'}],24,2,15,0,1,0,{r:.2});for(const s of [-1,1])f.box(y,12.4,38,.8,s*6.4,23,8.8,{r:.2});for(const s of [-1,1])f.box('chrome',.7,5,.9,s*1.5,24,9.6,{r:.2});f.print(P.hzSign('FLAMMABLE|KEEP FIRE AWAY','#f0be12',RED,900,330),21,7.7,0,35,9.3);
   const l=part('hzList',47,64,-43.2);l.box(['paint',{color:'#2b3338'}],25,23,.8,0,0,0,{r:.2});l.print(list,23.6,21.7,0,0,.48)}
  /* the hooks */
  {const p=part('hzPeg',6,58,-43.2);p.box(['paint',{color:'#5e6b71'}],34,23,.9,0,0,0,{r:.2});for(const [x,y] of [[-11,8.6],[0,8.6],[11,8.6],[-6,-2.8],[7,-2.8]])p.cyl('chrome',.25,2.4,x,y,1.4,{axis:'z',seg:8});
   const glove=(n,x,y,m,c)=>{const q=keep(n,x,y,-41.6);for(const s of [-1,1]){const h=q.at(s*1.7,0,s>0?.5:0,[0,0,s*-.08]);h.box(m,2.7,3.4,.9,0,-4.4,0,{r:.42,s:3});for(let i=0;i<4;i++)h.cyl(m,.36,2.7,-1+i*.67,-7,0,{seg:8,bevel:.3});h.cyl(m,.4,2.3,s*1.7,-5,0,{seg:8,bevel:.3,rot:[0,0,s*.6]});h.box(c||m,3,2.6,1,0,-1.7,0,{r:.35})}};
   glove('hzLeather',-5,66.6,['cloth',{color:'#b98243'}],['cloth',{color:'#7a4a22'}]);glove('hzNitrile',6,66.6,pvc('#2f6fd0',.5));glove('hzCotton',17,66.6,['cloth',{color:'#e4e2d8'}],['cloth',{color:'#b43b32'}]);
   const a=keep('hzGoggles',0,51.2,-41);rim(a,0,0,.9,8,3.8);a.tube(['cloth',{color:'#22282c'}],[[-3.9,.4,-.4],[-3,3,-.8],[0,4.2,-.9],[3,3,-.8],[3.9,.4,-.4]],.3,{soft:true,steps:20,seg:6});
   const b=keep('hzGlasses',13,51.4,-41);const fr=pvc('#22282c');for(const s of [-1,1]){b.box(['glass',{color:'#dceef2',clear:.3}],2.9,1.9,.2,s*1.75,0,.8,{r:.1});for(const y of [-1,1])b.box(fr,3.1,.24,.3,s*1.75,y,.8,{r:.08});for(const x of [.3,3.2])b.box(fr,.24,2.1,.3,s*x,0,.8,{r:.08});b.box(fr,.24,.4,3,s*3.3,.6,-.6,{r:.08})}}
  /* the fan */
  {const f=part('hzFan',-80,90,-43);f.box(galv,25,25,2,0,0,0,{r:.3});f.cyl(['enamel',{color:'#0f1316'}],10.4,.8,0,0,1.1,{axis:'z',seg:40});f.ring(galv,10.6,.7,0,0,1.8,{axis:'z',thin:8,seg:40});const t=f.at(0,0,2.4,[PI/2,0,0]),q=t.at(0,0,0);q.group.userData.keep=true;R.blades=q.group;q.add(form.propeller(9.2,1.5,5,{thick:.15}),'aluminum',0,0,0);q.cyl('steel',1.6,1.2,0,0,0,{seg:14});for(const r of [3.6,7,10.2])f.ring(['powder',{color:'#30383d'}],r,.14,0,0,4,{axis:'z',thin:4,seg:30});for(let i=0;i<4;i++)f.cyl(['powder',{color:'#30383d'}],.13,20.6,0,0,4,{rot:[0,0,i*PI/4],seg:4})}
  /* what stands on the counter */
  gallon(keep('hzBleach',-24,35.8,-24),'#eef0ec','#2d57a8',P.hzMini({name:'Plum Creek|BLEACH',word:'DANGER',pics:['corr'],haz:'Burns skin and eyes',tint:'#2d57a8'}));
  gallon(keep('hzFloor',-8,35.8,-24),'#c9dfc4','#1f7a4a',P.hzMini({name:'Meadow|Floor Cleaner',word:'WARNING',pics:['excl'],haz:'Badly irritates your eyes',tint:'#1f7a4a'}));
  spray(keep('hzMystery',6,35.8,-23),'#f3ecc8','#d8d8d2',{clear:1,liquid:'#e3b63a'});
  {const q=keep('hzAsk',6,35.8,-18.6,[-.16,0,0]);q.box(['paper',{color:'#f3d34a'}],7.6,4.2,.12,0,2.15,0,{r:.03});q.print(P.hzSign('DO NOT USE|ASK FIRST','#f3d34a',INK,760,420),7.4,4,0,2.15,.09)}
  {const w=keep('hzWin',-40,35.8,-23);spray(w,'#d8e8ee','#2b8fb5');w.print(P.hzMini({name:'Clearbrook|Glass Cleaner',word:'WARNING',pics:['excl'],haz:'Irritates your eyes',tint:'#2b8fb5'}),3.3,3.9,0,3.1,1.42)}
  {const a=keep('hzSprayA',-4,35.8,-22);spray(a,'#eef3ee','#2463b5')}{const b=keep('hzSprayB',14,35.8,-22);spray(b,'#eef3ee','#c22f28');const l=b.at(0,3.1,1.44);l.group.userData.keep=true;R.labB=l.group;l.print(P.hzShop(),3.5,2.2,0,.2,0)}
  /* the open book */
  {const b=keep('hzBook',-20,37.2,-22,[-.42,0,0]);b.box(['paint',{color:'#8f1f1c'}],20.4,12.6,.5,0,6.4,-.7,{r:.15});for(const s of [-1,1]){b.box(['paper',{color:'#f4f3ec'}],9.6,12,.5,s*4.95,6.4,-.2,{r:.06});b.print(P.hzSign(s<0?'DATA SHEET: Sections 1 to 8':'DATA SHEET: Sections 9 to 16','#f4f3ec',INK,900,130),8.9,1.28,s*4.95,11.6,.1)}b.box(ST,22,1.4,5,0,-.6,-.4,{r:.2});b.box(ST,14,9,.6,0,4,-1.6,{r:.2});
   SECT.forEach((t,i)=>{const c=i<8?-4.95:4.95,y=10.3-(i%8)*1.26;b.part('hzS'+(i+1),c,y,.12).print(P.hzRow(i+1,t),8.9,1.2,0,0,0)});const h=b.at(-4.95,10.3-3*1.26,.1);h.group.userData.keep=true;R.hit=h.group;h.box(['enamel',{color:'#18a45c'}],9.4,1.56,.12,0,0,-.05,{r:.05})}
  {const c=keep('hzPage');c.box(['paint',{color:'#2b3338'}],9.4,12.1,.3,0,6,-.25,{r:.12});c.print(page,8.8,11.35,0,5.9,0);c.box(ST,3.4,1,.7,0,12,0,{r:.2})}
  /* an open pail */
  {const p=keep('hzPail',-52,35.8,-23);p.lathe(pvc('#cdd3d6'),[[5.2,11],[5.4,10.6,.1],[4.7,.3,.3],[0,.3]],0,0,0,{seg:36});p.lathe(pvc('#aab2b6'),[[0,8.4],[4.95,8.4],[5.1,11]],0,0,0,{seg:36});p.cyl(['gloss',{color:'#b8a34f',rough:.15}],4.9,.2,0,8.5,0,{seg:36});p.box(['paint',{color:'#cdd3d6'}],6.6,7,.4,0,5.1,4.8,{r:.1,rot:[.06,0,0]});p.print(P.hzMini({name:'Halyard|Floor Stripper',word:'WARNING',pics:['excl'],haz:'Irritates eyes and lungs',tint:'#7d3f86'}),6.2,6.7,0,5.1,5.06,[-.06+.12,0,0])}
  /* the drum */
  {const d=keep('hzDrum',22,0,14);for(const z of [-13,0,13])d.box('wood',34,3.4,3.4,0,1.7,z,{r:.2});for(let i=0;i<6;i++)d.box('wood',5,.9,30,-14.5+i*5.8,3.9,0,{r:.15});const m=['paint',{color:'#2f5f86',rough:.4}];d.lathe(m,[[0,38.4],[10.6,38.4,.2],[11.4,39.2,.3],[11.4,38,.2],[11.1,28,.2],[11.6,27.4,.2],[11.1,26.8,.2],[11.1,16.4,.2],[11.6,15.8,.2],[11.1,15.2,.2],[11.4,4.8,.3],[0,4.6]],0,0,0,{seg:48});d.cyl(galv,1.5,.9,6,38.9,3,{seg:18});d.cyl(galv,.9,.8,-6.4,38.8,-2,{seg:16});const lw=1.15;d.add(new T.CylinderGeometry(11.72,11.72,14,40,1,true,-lw/2,lw),P.hzMini({name:'Rill|Cutting Fluid',word:'WARNING',pics:['excl'],haz:'Can cause a skin rash',tint:'#2b3338'}),0,21.6,0)}
  /* a spill, the pail that made it, the mop */
  {const s=keep('hzSpill',14,.12,26),pts=[];for(let i=0;i<40;i++){const a=i/40*PI*2,r=1+.13*Math.sin(3*a+1)+.1*Math.sin(5*a)+.06*Math.sin(8*a+2);pts.push([Math.cos(a)*r*27,Math.sin(a)*r*17])}const q=s.plate(['gloss',{color:'#a99437',rough:.08}],pts,.25,0,0,0,{rot:[-PI/2,0,0],bevel:.1});
   const p=keep('hzJug',-12,5.4,24,[0,.25,0]).at(0,0,0,[0,0,-PI/2]);p.lathe(pvc('#cdd3d6'),[[5.2,11],[5.4,10.6,.1],[4.7,.3,.3],[0,.3]],0,-4,0,{seg:36});p.lathe(pvc('#8b9498'),[[0,.8],[4.6,.8],[5.1,11]],0,-4,0,{seg:36});
   const m=keep('hzMop',-30,0,-2);m.box(pvc('#e3b21c'),15,11,11,0,8,0,{r:1.2,s:3});m.box(pvc('#22282c'),12.6,.5,8.6,0,13.4,0,{r:.2});m.box(pvc('#c4991a'),8,5,9.4,2.6,15.6,0,{r:.6});for(const x of [-6,6])for(const z of [-4,4])m.cyl('rubber',1.3,1,x,1.3,z,{axis:'z',seg:14});m.cyl('wood',.55,46,-4.5,33,0,{rot:[0,0,.1],seg:12})}
  /* the door */
  {const d=keep('hzDoor',65.4,0,-5);d.box(['paint',{color:'#7d5a3c',rough:.55}],36,80,1.7,18.4,40.4,0,{r:.2});d.box(ST,.8,4,2.6,34,38,0,{r:.2});for(const s of [-1,1]){d.cyl('chrome',.5,4.4,32,40,s*2.2,{axis:'x',seg:12});d.box(ST,34,9,.2,18.4,5.6,s*.95,{r:.05});d.box(['paint',{color:'#20343f'}],16.4,5.2,.2,18,60,s*.93,{r:.05});d.print(P.hzSign('UTILITY ROOM','#20343f','#fff',900,270),16,4.8,18,60,s*1.06,s<0?[0,PI,0]:undefined)}}
  /* the hall: eight pictures, the holder, the phone, a locked cabinet, a shelf up high, an extinguisher */
  {const b=part('hzPoster',134,75,-43.2);b.box(['paint',{color:'#20343f'}],43,26.4,.8,0,0,0,{r:.2});PICS.forEach(([k,n],i)=>{b.part('hzPic_'+k,-15.45+(i%4)*10.3,i<4?6.4:-6.4,.5).print(pics[i],9.6,11.8,0,0,0)});
   const r=part('hzRack',114,0,-43);const w=['paint',{color:'#e8b820',rough:.4}];r.box(w,14.6,18,.8,0,47,.2,{r:.2});r.box(w,14.6,8,.8,0,42,5.8,{r:.2});for(const s of [-1,1])r.box(w,.8,8,6,s*7,42,3,{r:.2});r.box(w,14.6,.8,6,0,38.4,3,{r:.2});r.print(P.hzSign('DATA|SHEETS','#e8b820',INK,700,250),13,4.6,0,58.6,.9);r.box(w,14,5.4,.6,0,58.6,.4,{r:.15});
   const p=part('hzPhone',135,0,-43);p.box(['paint',{color:'#1d4f6c'}],13,17,.8,0,48,.2,{r:.2});p.box(pvc('#e9e8e0'),8.4,9.4,2.2,0,46.4,1.5,{r:.5});p.box(pvc('#d6d5cc'),2.6,8.8,2,-2.7,46.4,3.3,{r:.8,s:3});for(let i=0;i<12;i++)p.box(pvc('#3a4146'),1,.8,.5,.6+(i%3)*1.3,48.6-Math.floor(i/3)*1.25,2.7,{r:.12});p.print(P.hzSign('CALL FOR HELP','#1d4f6c','#fff',760,180),12,2.8,0,54.4,.7);
   const f=part('hzFile',168,0,-30),c=['paint',{color:'#8c979b',rough:.45}];f.box(c,19,52,25,0,26.4,0,{r:.4});for(const y of [10,26.6,43]){f.box(c,17.4,15.2,.8,0,y,12.7,{r:.3});f.box('chrome',5,.7,1,0,y+3.6,13.6,{r:.2})}f.box('steel',1.2,38,.6,6.6,29,13.6,{r:.1});f.box('brass',2.8,2.4,1.1,6.6,47.6,14.4,{r:.3});f.ring('steel',.9,.22,6.6,49.2,14.4,{axis:'z',thin:8,seg:18});f.print(P.hzSign('OFFICE. LOCKED.','#fff',INK,760,170),9,2,-2.6,38,13.2);
   const h=part('hzHigh',134,95,-38);h.box(['paint',{color:'#d7dbd6'}],40,1.2,11.4,0,0,0,{r:.2});for(const x of [-16,16])h.box(ST,1,5,8,x,-3,-1.2,{r:.2});for(const [x,W,H,q] of [[-12,11,8,'#a87f52'],[12,13,10,'#b58a5a']])h.box(['paper',{color:q}],W,H,10,x,.6+H/2,0,{r:.15});
   const e=part('hzExt',151,34,-41);e.lathe(['gloss',{color:'#c41a1f',rough:.3}],[[0,15],[1,14.8,.3],[2.5,13.4,1],[2.6,.5,.5],[0,.2]],0,0,1,{seg:30});e.cyl('chrome',.9,1,0,15.4,1,{seg:16});e.box(pvc('#22282c'),1.2,.8,4.6,0,16.8,2,{r:.2});e.tube('rubber',[[1,15.6,1],[3.4,14,1.6],[3.2,7,2]],.4,{bend:1.4,seg:8})}
  /* the magnet board with the empty label */
  {const b=keep('hzBoard',0,0,-31);b.box(['paint',{color:'#33434b',rough:.5}],52,24,.9,-28.4,48.6,-.8,{r:.3});b.box(ST,54,1,5,-28.4,36.2,0,{r:.2});b.print(P.hzBlank(),18,19.2,-44,48.6,.05);
   const M={hzP1:['Meadow Floor Cleaner',15,2.8,-16.4,58.2,-44,55.6,{w:1000,h:187,bg:'#1f7a4a',ink:'#fff'}],hzP2:['WARNING',8.2,2.5,-10,53.2,-39.7,51.1,{w:640,h:195}],hzP3:['Badly irritates|your eyes',8.2,3.6,-22,47.6,-39.7,46.3,{w:640,h:281,bold:800}],hzP4:['',7.2,7.2,-22,41,-48.7,48.3,{w:480,h:480,pic:'excl'}],hzP5:['$12.49',7,2.5,-22,53.2,0,0,{w:560,h:200,bg:'#f3d34a'}],hzP6:['Smells|like pine',8.2,3.6,-10,47.6,0,0,{w:640,h:281,bg:'#d8ead2',bold:800}],hzP7:['SAFE!',8.2,3.2,-10,41.6,0,0,{w:640,h:250,bg:'#cfe4f2'}]};R.M=M;
   for(const n in M){const [t,w,h,x,y,,,o]=M[n],q=keep(n,x,y,-30.9);q.box(['paper',{color:o.bg||WHITE}],w,h,.2,0,0,0,{r:.04});q.print(P.hzPiece(t,o),w,h,0,0,.12)}}
 },{});g.add(room);S.refs=R;S.root=room.children[0];

 /* the things a student carries stand in the room itself, in feet */
 const own=(name,build)=>{const q=Rig.gear(build);q.name=name;q.userData.part=name;q.userData.keep=true;q.traverse(m=>{if(m!==q)m.userData.keep=m.userData.keep||false});g.add(q);return q};
 S.acid=own('hzAcid',(k,part)=>{const b=pvc('#d9dcdb',.4);k.box(b,12.6,14.6,9,0,7.4,0,{r:1.2,s:4});k.lathe(b,[[1.6,17],[1.7,15.8,.3],[3,14.6,.4],[3,14]],-3,0,0,{seg:28});k.cyl(pvc('#b3201b'),2,1.5,-3,17.4,0,{seg:28,bevel:.2});k.tube(b,[[-.4,14.4,0],[.2,17,0],[4.4,17,0],[5,14.2,0]],.75,{bend:1.1,seg:12});k.box(['paper',{color:WHITE}],11.4,13,.2,0,7.4,4.5,{r:.05});
  const L=(n,x,y,w,h,m)=>part(n,x,y,4.66).print(m,w,h,0,0,0);
  L('hzLblName',0,12.75,11,1.95,sheet(1100,195,(g,w,h)=>{g.fillStyle='#fff';g.textAlign='center';fit(g,'Stonecut Acid Cleaner',w/2,137,w-50,112,900);g.textAlign='left'},'#b3201b'));
  L('hzLblPic',-3.4,9.4,4.2,4.2,sheet(460,460,(g,w)=>pic(g,w/2,w/2,222,'corr')));
  L('hzLblWord',2.1,10.75,6.4,1.5,sheet(700,164,(g,w,h)=>{g.fillStyle=RED;g.textAlign='center';fit(g,'DANGER',w/2,138,w-40,150,900);g.textAlign='left'}));
  L('hzLblHaz',2.1,8.55,6.4,2.5,sheet(700,273,(g,w)=>{g.textAlign='center';fit(g,'Severe skin burns',w/2,106,w-30,84,800);fit(g,'and eye damage',w/2,212,w-30,84,800);g.textAlign='left'}));
  L('hzLblDo',0,4.65,11,4.7,sheet(1100,470,(g,w)=>{let y=48;for(const [a,b] of [['Stay safe:','Wear gloves, goggles, a face shield and an apron. Do not breathe the mist. Wash after use.'],['If it goes wrong:','Eyes or skin: rinse with water, take off wet clothes. Swallowed: rinse mouth, do not throw up. Call a doctor or Poison Control now.'],['Store:','Locked up, away from bleach.'],['Get rid of it:','At a hazardous waste site.']]){font(g,38,900);g.fillStyle=RED;g.fillText(a,30,y);const d=g.measureText(a).width+14;g.fillStyle=INK;font(g,36,600);const f=b.split(' ');let line='',X=30+d,first=true;for(const q of f){const n=line?line+' '+q:q;if(X+g.measureText(n).width>w-24){g.fillText(line,X,y);y+=44;X=30;line=q}else line=n}g.fillText(line,X,y);y+=54}}));
  const nb=k.at(0,0,4.85);nb.group.userData.keep=true;R.nums=nb.group;[[-6.5,12.75],[6.6,10.75],[6.6,8.5],[-6.5,9.4],[-6.5,4.65],[-6.5,1.7]].forEach(([x,y],i)=>{nb.cyl(['enamel',{color:'#0f7a4b',rough:.5}],.8,.16,x,y,0,{axis:'z',seg:28});nb.print(P.hzSign(''+(i+1),'#0f7a4b','#fff',200,200),.95,.95,x,y,.1)});
  L('hzLblWho',0,1.6,11,1.1,sheet(1100,110,(g,w)=>{g.fillStyle='#33434b';fit(g,'Stonecut Example Co., 100 Sample St, Anytown, NV 89000. 775-555-0100',24,72,w-48,40,700)},'#e9ecea'))});
 S.binder=own('hzBinder',k=>{const m=['paint',{color:'#b3241f',rough:.45}];k.box(m,11.4,12,.4,0,6,1.6,{r:.12});k.box(m,11.4,12,.4,0,6,-1.6,{r:.12});k.box(m,.4,12,3.4,-5.6,6,0,{r:.12});k.box(['paper',{color:'#efeee6'}],10.2,11,2.6,.3,6,0,{r:.05});k.print(P.hzSign('SAFETY|DATA|SHEETS','#fff',INK,760,640),8,6.8,.3,6.8,1.84)});
 S.loose=own('hzLoose',k=>{k.box(['paper',{color:WHITE}],7.4,4.65,.12,0,0,0,{r:.03});k.print(P.hzShop(),7.2,4.5,0,0,.08)});

 const man=(name,o)=>{const m=new T.Group();m.name=name;m.userData.part=name;m.userData.keep=true;m.add(G.person({pose:'stand',sit:false,fine:.62,...o}));m.suit=suit(m,name);g.add(m);return m};
 const you=man('hzYou',{color:'#3f7f8c',pants:'#38424a',hair:'#2a211b',cut:'short',skin:'#b98560'}),mate=man('hzMate',{color:'#b5653a',pants:'#3c4650',hair:'#4a3326',cut:'bob',skin:'#e0b896'});
 const haze=cloud(-50,58,-14,44,24,24,260,'#d8d2a4'),gas=cloud(-16,48,-20,26,15,14,170,'#b9d13a');g.add(haze,gas);

 let shown='';const see=(o,v)=>{o.visible=!!v};
 S.set=(v={})=>{Object.assign(now,v);
  see(R.hzBleach,now.bleach);see(R.hzFloor,now.floor);see(R.hzMystery,now.mystery);see(R.hzWin,now.win);see(R.hzSprayA,now.sprays===1);see(R.hzSprayB,now.sprays);see(R.labB,now.labB);see(S.loose,now.label);see(R.hzBook,now.book);see(R.hit,now.book>1);
  see(S.acid,now.acid);if(now.acid)S.acid.position.set(...now.acid.map(q=>q/12));
  R.hzFloor.position.x=now.sprays?-22:-8;see(R.nums,now.nums);see(S.binder,now.binder);if(now.binder){const p=now.binder==='rack'?[114,38.8,-39.6]:Array.isArray(now.binder)?now.binder:[88,30,-10];S.binder.position.set(...p.map(q=>q/12))}
  S.loose.position.set(-26/12,51.5/12,-16/12);
  see(R.hzPage,now.card);R.hzPage.position.set(now.at[0],now.at[1],now.at[2]);R.hzPage.scale.setScalar(now.at[3]||1);R.hzPage.rotation.x=-.1;
  see(R.hzNitrile,!now.glove);see(R.hzGoggles,!now.goggle);
  for(const [m,p] of [[you,now.you],[mate,now.mate]]){see(m,p);if(p){m.position.set(p[0]/12,0,p[1]/12);m.rotation.y=(p[2]||0)*PI/180}}
  see(you.suit.gloves,now.glove);see(you.suit.goggles,now.goggle);see(you.suit.ways,now.ways);see(mate.suit.gloves,1);see(mate.suit.goggles,1);
  see(R.hzPail,now.pail);haze.set(now.haze);gas.set(now.gas);
  see(R.hzDrum,now.drum>.01);R.hzDrum.position.z=14+(1-now.drum)*90;
  see(R.hzSpill,now.spill>.01);R.hzSpill.scale.set(Math.max(.01,now.spill),1,Math.max(.01,now.spill));see(R.hzJug,now.spill>.01);see(R.hzMop,now.mop);see(R.hzAsk,now.ask);
  R.hzDoor.rotation.y=-(1-now.door)*PI/2;
  see(R.hzBoard,now.board);for(const n in R.M){const q=R[n],m=R.M[n],on=now.put.includes(n);see(q,now.board);q.position.set(on?m[5]:m[3],on?m[6]:m[4],on?-30.7:-30.6)}
  const key=[now.got,now.names,now.card,now.list].join('|');if(key!==shown){const [a,b,c]=[[now.got,now.names].join(),now.card,now.list];if(S.k1!==a){S.k1=a;pics.forEach(m=>m.userData.redraw())}if(S.k2!==b){S.k2=b;page.userData.redraw()}if(S.k3!==c){S.k3=c;list.userData.redraw()}shown=key}
  return S};
 let spin=0;S.attach=rig=>{rig.tick(dt=>{spin+=(now.fan*7-spin)*Math.min(1,dt*1.8);if(spin>.05)R.blades.rotation.y+=dt*spin});return S};
 Object.assign(g.userData,S);const U=g.userData;U.now=now;U.set=S.set;S.set();return g};

/* ---------- the walls ---------- */
Rig.places=Rig.places||{};
Rig.places.hzCloset=(rig,o)=>{
 const L=lampSet(),root=new T.Group(),K=Rig.LOOKS.shopEvening,Pl={L,pieces:[],group:root,night:.42,look:{...K,exposure:1.12,hemi:['#c9d8e2','#4b4a45',.95]}};root.scale.setScalar(1/12);const F=n=>n/12,H=176,Z=-44;
 L.uHub.value.set(F(20),F(150),F(0));L.uPool.value.set(9,30,.55);L.uDeep.value.set(24,90);L.uHaze.value.set('#59656a');
 const lamp=(i,x,y,z,c,k,f)=>{if(!L.uLp.value[i])return;L.uLp.value[i].set(F(x),F(y),F(z),f);const q=new T.Color(c).multiplyScalar(k);L.uLc.value[i].set(q.r,q.g,q.b)};lamp(0,-60,116,30,'#fff1dc',1.7,.5);lamp(1,130,116,30,'#fff1dc',1.7,.5);
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0});return q},mat=()=>pileMat(L);
 const wall=(name,box,f)=>{const S=pile(name.length*7+3);f(S);return piece(name,box,S.mesh(mat))},pt={is:'paint',bev:.1,vary:0};
 wall('floor',null,S=>{for(let x=-196;x<260;x+=24)for(let z=-44;z<172;z+=24)S.box(x+.12,x+23.88,-1,0,z+.12,z+23.88,((x+z)/24&1)?'#7f8b8c':'#8a9596',{is:'coat',bev:.06,vary:.03});S.box(-420,460,-3,-.6,-44,420,'#5e6869',{is:'concrete',bev:0})});
 wall('back',null,S=>{S.box(-128,64,0,H,Z-5,Z,'#8fa3a4',pt);S.box(64,260,0,H,Z-5,Z,'#b0a58e',pt);S.box(-128,62,0,5,Z,Z+.8,'#4c5a5e',pt);S.box(67,260,0,5,Z,Z+.8,'#5c5344',pt)});
 wall('left',[-130,-124,0,H,Z,120],S=>{S.box(-130,-124,0,H,Z-5,120,'#849899',pt);S.box(-124,-123.2,0,5,Z,120,'#4c5a5e',pt)});
 wall('between',[61,67,0,H,Z,-6],S=>{S.box(62,66,0,H,Z,-6,'#99a9a6',pt)});
 wall('over',[61,67,83,H,-8,40],S=>{S.box(62,66,84,H,-6,38,'#99a9a6',pt)});
 wall('post',[61,67,0,H,32,44],S=>{S.box(61.4,66.6,0,84,33,38,'#6d5038',pt)});
 return Pl};
})();
