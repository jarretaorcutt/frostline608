/* Frostline 608: the town in the menu. This one small file is all the menu brings.

   town=City.show(box,{places,here,next,go,calm,still,words,doors})    draws the town into box and gives back {stop(), back(), open(place), hold(on)}
        places  [{h,t,say,state,part}]: address, name, one sentence, '' or 'open' or 'done', how much of it is done (0 to 1)
        here, next  addresses: where the student is, and what comes next        go(h)  opens a page
        calm    true: nothing moves and nothing flies                           still  the picture that is already in the box
        wait    true: a small device or a slow line. The still picture stays, and a button (words.alive) brings the living town
        words   every other word on the picture. A word that is not there is simply not shown, so nothing here has to be translated
        doors   {lessons,exam,work,lab,teach}, each {t,say,h}: where the long lists of the trade school are. Its card shows these doors, not the lists
   hold(true) keeps the living town still, for a page with another moving picture in view
   back() closes an open card, or goes back to the whole town after somebody has moved it, and says true if it did. So Escape does that first and closes the menu after that.

   What happens: the still picture is there at once, with its names, its cards and its keyboard. Behind it the living town loads (vendor/three.js, rig/, city/), opens
   on the very same camera and takes over without a jump. Without WebGL, or without those files, the still picture simply stays and everything still works.
   The same on a computer that would stand still under the town: one that draws with its processor, or needs more than 150 ms for a picture. It is found out before the town is shown, it is watched
   afterwards, and the answer is kept until the tab is closed (sessionStorage). ?rigq=... or ?alive=1 in the address brings the living town anyway: that is for tests. */
(function(){
'use strict';
const ROOT=(document.currentScript?.src||'').replace(/[^/]*$/,''),PI=Math.PI,RAD=PI/180,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;

/* ---------- which pages live in which place. The first one is the door: its name and sentence stand for the place. Anything not listed is found at the trade school. ---------- */
const PAGES={
 trade:['course/','exam.html','design.html','bench.html','simulator.html#guided','simulator.html#pt','simulator.html#inside','simulator.html#controls','simulator.html#ai','instructor.html','class.html','paper.html'],
 house:['system.html#house','course/loads.html','course/heating.html','course/water-heater.html','course/airflow.html'],
 fault:['faults.html','course/charging.html','course/superheat.html'],
 service:['simulator.html#calls','bench.html','course/recovery.html','course/vehicles.html'],
 kitchen:['system.html#kitchen','course/airflow.html'],
 main:['system.html#all'],
 school:['system.html#school','course/chillers.html','course/boilers.html','course/evaporative.html'],
 hospital:['system.html#hospital','system.html#hospital?inside=1','course/filters.html','course/moist-air.html'],
 shop:['system.html#shop','system.html#park','course/lab-safety.html','course/tubing.html'],
 cold:['system.html#cold','course/walk-ins.html'],
 data:['system.html#data?climate=reno&grid=local','system.html#data?climate=reno&grid=local&inside=1','data-center.html'],
 sub:['course/electricity.html','data-center.html'],
 mine:['system.html#mine','system.html#mine?inside=1'],
 library:['library.html','sources.html','skills.html','report.html']};
/* What people come to see keeps its name when there is not room for all of them. */
const BEST={mine:50,data:45,hospital:42,trade:38,house:30,school:28,fault:24};
/* The trade school holds most of the pages. Its card shows one door for each kind (o.doors), and these are the pages behind it. */
const GROUPS=[['lessons',/^course\//],['exam',/^exam\.html/],['work',/^(simulator|bench)\.html/],['lab',/^design\.html/],['teach',/^(instructor|schools|class|paper|demo)\.html/]];
/* ---------- the places. Feet, x east, z south. at: where the line of a label ends. body: x0 x1 z0 z1 height, what a label must not hide. lot: what a tap hits. door: where the student stands. rank: who gives way when there is no room. ---------- */
const PLACES=[
 {id:'trade',rank:9,at:[20,32,60],body:[-160,160,-165,120,30],lot:[-168,328,-180,207],door:[11,165]},{id:'mine',rank:9,at:[-236,436,-842],body:[-392,268,-834,-830,430],lot:[-392,268,-1130,-560],door:[215,-912]},{id:'hospital',rank:8,at:[-548,46,-360],body:[-668,-396,-430,-254,46],lot:[-980,-366,-480,-220],door:[-590,-200]},
 {id:'school',rank:8,at:[-640,34,95],body:[-744,-500,40,150,30],lot:[-792,-421,-180,207],door:[-405,60]},{id:'data',rank:8,at:[500,24,-334],body:[322,650,-390,-280,22],lot:[272,664,-440,-220],door:[440,-200]},{id:'house',rank:7,at:[-338,18,608],body:[-364,-312,582,640,22],lot:[-392,-286,562,690],door:[-332,548]},
 {id:'fault',rank:6,at:[-262,18,488],body:[-288,-236,464,520,22],lot:[-322,-202,430,534],door:[-262,541]},{id:'cold',rank:6,at:[690,28,28],body:[570,812,-30,82,26],lot:[494,834,-30,207],door:[690,222]},{id:'shop',rank:5,at:[470,28,-112],body:[368,572,-166,-58,26],lot:[362,560,-180,40],door:[470,-192]},
 {id:'library',rank:5,at:[-258,40,48],body:[-312,-206,6,92,36],lot:[-318,-202,-20,200],door:[-258,222]},{id:'kitchen',rank:4,at:[212,16,170],body:[182,242,140,200,16],lot:[182,243,118,207],door:[212,222]},{id:'main',rank:4,at:[-20,28,290],body:[-166,150,256,330,26],lot:[-168,150,253,371],door:[-20,238]},
 {id:'service',rank:3,at:[288,18,170],body:[250,324,140,200,18],lot:[250,326,118,207],door:[288,222]},{id:'sub',rank:3,at:[752,46,-336],body:[684,822,-396,-272,46],lot:[668,834,-440,-220],door:[752,-212]}];
/* ---------- the whole town, for a box of any shape. Four cameras, from a phone to a flat strip, and a blend of two of them in between. Every place is in all of them.
   Turning the head less and stepping back more would make a flat box look flat, so the flat ones look from lower down. ---------- */
const EYES=[[.462,{x:36,y:20,z:-150,yaw:-9,pitch:47,dist:3900,fov:49,rise:.03}],[1.3,{x:-8,y:20,z:111,yaw:-26.9,pitch:23.1,dist:2858,fov:25.6,rise:.057}],[1.78,{x:-95,y:20,z:-31,yaw:-21.9,pitch:20.6,dist:1778,fov:38.1,rise:.068}],[2.45,{x:-54,y:20,z:63,yaw:-22.7,pitch:17.4,dist:2175,fov:27.75,rise:.06}],[3.36,{x:-72,y:20,z:160,yaw:-22.2,pitch:13.4,dist:2306,fov:22.7,rise:.067}]];
const wider=(fov,f)=>2*Math.atan(Math.tan(fov*RAD/2)*f)/RAD;
function eye(w,h){const A=w/h,n=EYES.length-1;if(A<=EYES[0][0])return{...EYES[0][1],fov:wider(EYES[0][1].fov,EYES[0][0]/A)};if(A>=EYES[n][0])return{...EYES[n][1]};let i=1;while(EYES[i][0]<A)i++;const [a,p]=EYES[i-1],[b,q]=EYES[i],t=(A-a)/(b-a),o={};for(const k in p)o[k]=k==='dist'?Math.exp(mix(Math.log(p[k]),Math.log(q[k]),t)):mix(p[k],q[k],t);return o}
/* The still pictures: file, shape (width by height) and the camera they were taken with. */
// Each still picture names its camera by the shape of its box, never by its place in the list above.
const cam=a=>EYES.find(e=>e[0]===a)[1],STILLS={desk:{pic:'assets/city.webp',shape:1366/621,...cam(2.45),fov:wider(cam(2.45).fov,2.45*621/1366)},phone:{pic:'assets/city-phone.webp',shape:1.3,...cam(1.3)},strip:{pic:'assets/city-strip.webp',shape:3.36,...cam(3.36)}};
/** The camera that shows what a still picture shows in this box. The picture fills the box (object-fit: cover), so a flatter box cuts it at the top and at the bottom. keep: how much of that at the top. */
function same(e,w,h,keep){const f=Math.min(1,e.shape*h/w),t=Math.tan(e.fov*RAD/2);return{x:e.x,y:e.y,z:e.z,yaw:e.yaw,pitch:e.pitch,dist:e.dist,fov:wider(e.fov,f),rise:e.rise+(1-f-2*(1-f)*keep)*t}}
/** Where a point of the town falls in the box. The same sum the graphics card does, so names can stand on the still picture too. */
function lens(v,w,h){const y=v.yaw*RAD,p=v.pitch*RAD,c=Math.cos(p),s=Math.sin(p),sy=Math.sin(y),cy=Math.cos(y),E=[v.x+sy*c*v.dist,v.y+s*v.dist,v.z+cy*c*v.dist],t=Math.tan(v.fov*RAD/2);
 return(X,Y,Z)=>{const a=X-E[0],b=Y-E[1],d=Z-E[2],f=-(a*sy*c+b*s+d*cy*c),nx=(a*cy-d*sy)/(f*t*w/h),ny=((-a*sy*s+b*c-d*cy*s)/f-v.rise)/t;return{x:(nx*.5+.5)*w,y:(.5-ny*.5)*h,on:f>1&&Math.abs(nx)<1.02&&Math.abs(ny)<1.02,z:f>1?.5:2}}}

/* ---------- the look. Colors are the menu's own (SEAM.md), with the same values behind them where the menu is not there. ---------- */
const TICK=`{content:'';display:inline-block;width:13px;height:13px;margin:0 6px -2px 0;border-radius:50%;background:var(--mn-good,#68edb0) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M3 6.3l2 2 4-4.4' fill='none' stroke='%2306131c' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/12px}`,CSS=`
.city-own{background:#07121b}.city-box{position:relative;overflow:hidden;color:var(--mn-ink,#dfeaf1);font:400 .8125rem/1.35 var(--mn-sans,'Segoe UI',system-ui,-apple-system,sans-serif);-webkit-tap-highlight-color:transparent}
.city-box *{box-sizing:border-box}
/* Everything somebody reads is in rem, so it grows with the text size of the browser. The names stop growing where they would cover the town. */
.city-still{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.city-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .6s;touch-action:pan-y;outline:none}.city-live .city-canvas{opacity:1}
.city-lay{position:absolute;inset:0;overflow:hidden;pointer-events:none}/* The names lie over the dark edge that the menu draws on the picture. The box itself has no z-index, or the menu's next tiles would lie over the open card. */
.city-lay{z-index:1;transition:opacity .16s}.city-go{opacity:0}.city-go .city-tag{pointer-events:none}.city-lay svg.city-lead{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.city-tag{position:absolute;left:0;top:0;pointer-events:auto;cursor:pointer;padding:9px 2px;margin:0;border:0;background:none;color:inherit;font:inherit;text-align:left;white-space:nowrap;visibility:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.city-tag span{display:block;background:rgba(9,24,36,.90);box-shadow:inset 0 0 0 1px rgba(150,185,205,.34);border-radius:8px;padding:4px 10px 5px}
.city-tag b{display:block;color:var(--mn-white,#fff);font:650 clamp(13px,.8125rem,19px)/1.3 var(--mn-head,var(--mn-sans,'Segoe UI',system-ui,sans-serif))}.city-tag i{display:block;font:400 clamp(12px,.75rem,17px)/1.3 inherit;font-style:normal;color:var(--mn-mist,#a9c0cf)}
:is(.city-small,.city-flat) .city-tag b{font-size:clamp(12px,.75rem,16px)}:is(.city-small,.city-flat) .city-tag span{padding:2px 7px 3px;border-radius:7px}.city-small .city-tag i s,.city-tag i em{display:none}.city-small .city-tag i em{display:inline;font-style:normal}.city-tag i s{text-decoration:none}
.city-small .city-tag:is(.city-here,.city-next) span{display:flex;gap:6px;align-items:baseline}
.city-tag i.city-what{color:var(--mn-mist,#a9c0cf)!important}.city-small .city-tag.city-next:has(.city-what) span{display:block}.city-small .city-here .city-what{display:none}.city-small .city-next:not(.city-here):has(.city-what) i:not(.city-what){display:none}
.city-ask{position:absolute;z-index:3;display:grid;min-width:170px;max-width:calc(100% - 16px);padding:8px;border-radius:13px;background:var(--mn-glass,#0b1c29);box-shadow:inset 0 0 0 1px var(--mn-edge,#41667c),0 14px 34px #000a}.city-ask[hidden]{display:none}.city-ask p{margin:2px 10px 6px;color:var(--mn-mist,#a9c0cf);font-size:.8125rem}
.city-ask button{min-height:46px;padding:8px 12px;border:0;border-top:1px solid var(--mn-line,#21404f);background:none;color:var(--mn-white,#fff);font:600 .95rem/1.25 var(--mn-sans,'Segoe UI',system-ui,sans-serif);text-align:left;cursor:pointer}.city-ask button:focus-visible{outline:3px solid var(--mn-focus,#ffb648);outline-offset:-2px;border-radius:9px}
/* A place whose name finds no room is a dot, and the dot is big enough for a thumb. */
.city-tag.city-dot{padding:15px}.city-tag.city-dot span{width:10px;height:10px;margin:2px;padding:0;border-radius:50%;background:#eaf4f9;box-shadow:0 0 0 3px rgba(9,24,36,.9),0 0 0 4px rgba(170,205,225,.55)}.city-tag.city-dot :is(b,i){display:none}
.city-tag.city-next span{box-shadow:inset 0 0 0 1.5px var(--mn-amber,#ffc759)}.city-tag.city-next i{color:var(--mn-amber,#ffc759)}.city-tag.city-here span{box-shadow:inset 0 0 0 1.5px var(--mn-cold,#55eafa)}.city-tag.city-here i{color:var(--mn-cold,#55eafa)}/* The same white light as on the path and in the search. */
.city-tag.city-here i::before{content:'';display:inline-block;width:9px;height:9px;margin:0 7px 0 2px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px #0d3c4a,0 0 10px 3px #55eafa99}
.city-tag.city-done b::before${TICK}
.city-tag.city-hot span{background:rgba(18,42,57,.97);box-shadow:inset 0 0 0 1.5px var(--mn-amber,#ffc759)}.city-tag.city-focus span{outline:3px solid var(--mn-focus,#ffb648);outline-offset:2px}
.city-note{position:absolute;left:0;top:0;font-size:clamp(12px,.75rem,16px);line-height:1.35;color:#e6d8c2;text-shadow:0 0 4px #08131d,0 0 9px #08131d,0 0 2px #08131d;white-space:nowrap;visibility:hidden}.city-note b{display:block;color:#fbeed9}.city-note.city-plate{padding:6px 10px 7px;border-radius:8px;background:rgba(9,24,36,.88)}.city-note.city-cool{color:#a8e2ff;font-weight:600}.city-note.city-warm{color:#ffc48a;font-weight:600}
.city-list{position:absolute;left:0;top:0;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset(50%);list-style:none;white-space:nowrap}
.city-card{position:absolute;z-index:2;right:14px;top:14px;width:min(21.9rem,44%);max-height:calc(100% - 84px);display:flex;flex-direction:column;background:var(--mn-glass,#0b1c29);box-shadow:inset 0 0 0 1px var(--mn-edge,#41667c),0 18px 44px rgba(0,6,12,.6);border-radius:14px;overflow:hidden}
.city-card[hidden]{display:none}
.city-small .city-card{position:fixed;left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:min(58vh,440px)}
/* A phone on its side, or a page at 200 percent: the box is too low for a card, so the card takes the right side of the window, from the bar down to the edge. */
.city-side .city-card{left:auto;top:calc(var(--mn-bar,0px) + 8px);width:min(25rem,58vw);max-height:none}
.city-top{position:absolute;z-index:1;right:12px;top:10px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:70%}.city-top>[hidden]{display:none}.city-top button{min-height:40px;padding:8px 14px;border:0;border-radius:10px;background:var(--mn-raise,#122a39);box-shadow:inset 0 0 0 1px var(--mn-edge,#41667c),0 6px 18px rgba(0,6,12,.5);color:var(--mn-white,#fff);font:600 .875rem/1.25 var(--mn-sans,'Segoe UI',system-ui,sans-serif);cursor:pointer}.city-top button:hover{background:#1a394b}.city-top button:focus-visible{outline:3px solid var(--mn-focus,#ffb648);outline-offset:2px}
.city-how{margin:0;padding:7px 12px;border-radius:9px;background:rgba(9,24,36,.92);box-shadow:inset 0 0 0 1px rgba(150,185,205,.34);font-size:.8125rem;color:var(--mn-ink,#dfeaf1)}
.city-street{position:absolute;left:0;top:0;transform-origin:0 0;font:600 64px/1 var(--mn-head,var(--mn-sans,'Segoe UI',system-ui,sans-serif));letter-spacing:.05em;color:#dfe9ef;opacity:.86;white-space:nowrap;text-shadow:0 0 7px #0a141c,0 0 14px #0a141c,0 0 3px #0a141c}.city-street.city-water{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:400;color:#8fd0ea}
.city-board{position:absolute;left:0;top:0;transform-origin:0 0;font:700 64px/1 var(--mn-head,var(--mn-sans,'Segoe UI',system-ui,sans-serif));letter-spacing:.06em;white-space:nowrap}
.city-key{position:absolute;left:12px;top:10px;padding:6px 10px 7px;border-radius:9px;background:rgba(9,24,36,.55);display:flex;align-items:flex-end;gap:14px;font-size:clamp(12px,.75rem,16px);line-height:1;color:#c3d3dd;text-shadow:0 0 4px #08131d}.city-key .city-rule{border:1px solid #c3d3dd;border-top:0;height:5px;margin-top:5px}.city-key svg{width:24px;height:32px;display:block}.city-small .city-key{display:none}
@media (prefers-reduced-motion:reduce){.city-canvas,.city-lay{transition:none}}
@media (forced-colors:active){.city-tag span,.city-card{border:1px solid CanvasText;background:Canvas}}`;
/* A card is made of headings, links and lists, and every page has rules of its own for those. So the inside of a card stands in a shadow root, where they do not reach. */
const CARD=`*{box-sizing:border-box}
.city-ok::before${TICK}
header{display:grid;grid-template-columns:1fr 44px;padding:12px 6px 8px 16px}h3{margin:0;align-self:center;color:var(--mn-white,#fff);font:750 1.1875rem/1.2 var(--mn-head,var(--mn-sans,'Segoe UI',system-ui,sans-serif));letter-spacing:-.01em}
h3:focus{outline:none}header p{grid-column:1/-1;margin:2px 10px 0 0;color:var(--mn-mist,#a9c0cf);font-size:.875rem}header p.city-cut{margin-top:6px;font-size:.8125rem;color:var(--mn-ink,#dfeaf1)}p.city-cut em{color:#8fd8ff}p.city-cut em+em{color:#ffc48a}header em{font-style:normal;color:var(--mn-cold,#55eafa)}header em.city-next{color:var(--mn-amber,#ffc759)}
.city-shut{width:44px;height:44px;border:0;border-radius:10px;background:none;color:var(--mn-ink,#dfeaf1);cursor:pointer;display:grid;place-items:center}.city-shut:hover{background:var(--mn-raise,#122a39)}
ul{list-style:none;margin:0;padding:2px 10px 12px;overflow:auto;overscroll-behavior:contain}a{display:block;min-height:44px;font-weight:400;padding:8px 10px;margin-top:4px;border-radius:10px;color:var(--mn-ink,#dfeaf1);text-decoration:none}a b{display:block;color:var(--mn-white,#fff);font-weight:600;font-size:.90625rem;line-height:1.3}a small{display:block;font-size:.8125rem;color:var(--mn-mist,#a9c0cf);line-height:1.35}
small em{font-style:normal;color:var(--mn-teal,#7be3f1)}small em.city-next{color:var(--mn-amber,#ffc759)}
a:hover{background:var(--mn-raise,#122a39)}li:first-child a{background:var(--mn-raise,#122a39);box-shadow:inset 0 0 0 1px var(--mn-edge,#41667c)}a[aria-current]{box-shadow:inset 0 0 0 1.5px var(--mn-cold,#55eafa)}:is(a,button):focus-visible{outline:3px solid var(--mn-focus,#ffb648);outline-offset:-2px}
.city-part{display:block;height:4px;border-radius:2px;margin-top:6px;background:#ffffff1f}.city-part i{display:block;height:100%;border-radius:2px;background:var(--mn-cold,#55eafa)}
.city-list{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`;
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e},esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Several short texts in one line, each with exactly one full stop. */
const line1=list=>list.filter(Boolean).map(s=>{s=String(s).trim();return/[?!]$/.test(s)?s:s.replace(/[.\s]+$/,'')+'.'}).join(' ');
const say=(s,o={})=>String(s||'').replace(/\{(\w+)\}/g,(m,k)=>k in o?o[k]:m),over=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
/* Does the line from a to b run through this box? */
const cuts=(ax,ay,bx,by,r)=>{let t0=0,t1=1;for(const [p,q] of [[ax-bx,ax-r.x],[bx-ax,r.x+r.w-ax],[ay-by,ay-r.y],[by-ay,r.y+r.h-ay]]){if(!p){if(q<0)return false;continue}const t=q/p;if(p<0){if(t>t1)return false;if(t>t0)t0=t}else{if(t<t0)return false;if(t<t1)t1=t}}return true};
const inside=(x,y,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i].y>y)!==(q[j].y>y)&&x<(q[j].x-q[i].x)*(y-q[i].y)/(q[j].y-q[i].y)+q[i].x)c=!c;return c};

/* ---------- bring the living town, once. Only what is missing, and what the page is loading already (the front page's machine needs the same three first) is waited for. The order counts: trade makes City.bits for main, kitchen, service and cold, hospital makes City.deck, homes makes City.yard for house and fault. ---------- */
const FILES=[['vendor/three.js',()=>typeof THREE!=='undefined'],['rig/skin.js',()=>window.Rig?.noise],['rig/post.js',()=>window.Rig?.finish],['rig/pace.js',()=>window.Rig?.pace],['city/light.js',()=>window.CityLight],['city/kit.js',()=>City.parts],['city/land.js',()=>City.land],['city/borrow.js',()=>window.CityBorrow],['city/life.js',()=>City.life],...['trade','main','kitchen','service','cold','hospital','school','library','homes','house','fault','shop','data','sub','mine'].map(n=>['city/places/'+n+'.js',()=>City.place?.[n]]),['city/town.js',()=>City.mount]];
let coming=null;const bring=()=>coming||(coming=Promise.all(FILES.filter(([,have])=>!have()).map(([f])=>new Promise((ok,no)=>{const old=[...document.scripts].find(s=>s.src===ROOT+f&&!s.dataset.on),s=old||document.createElement('script');s.addEventListener('load',()=>{s.dataset.on=1;ok()});s.addEventListener('error',()=>no(new Error('did not load: '+f)));if(!old){s.src=ROOT+f;s.async=false;document.head.append(s)}}))).catch(e=>{coming=null;throw e}));
let kept=null,building=null;   // a town that was closed waits here, so it opens again at once. While it is being built, every opening waits for the same one.
let front=null,left=null;      // the box that is open now, and the card that was open when the last one was closed
const MUST=/[?&](rigq=|alive=1)/.test(globalThis.location?.search),KEY='frostline608.town',told=v=>{try{if(v===undefined)return sessionStorage.getItem(KEY);v?sessionStorage.setItem(KEY,v):sessionStorage.removeItem(KEY)}catch{return null}};
/* Between two pieces of the building the page gets to answer first. Nothing is built while the menu is closed, while the town is out of sight, or right after a press or a key. On a slow computer it also waits while a card is open. */
let mark=0,since=0,nudge=null;const later=ms=>new Promise(r=>setTimeout(r,ms)),rest=async()=>{const n=performance.now();rest.worst=Math.max(rest.worst,n-mark);if(n-mark>300)rest.long++;if(n-since<10){mark=n;return}await later(0);for(;;){const f=front;if(!f||!f.seen||(rest.worst>90&&f.open())){await new Promise(r=>nudge=r);continue}const t=f.touched+350-performance.now();if(t>0){await later(t);continue}break}mark=since=performance.now()};rest.worst=rest.long=0;rest.again=()=>{mark=since=performance.now()};
/* A look at the graphics before anything is loaded. A computer without a graphics chip draws the town with its processor: one picture every two seconds, and the page does not answer in between. It says so in the name of its renderer.
   Without a range of light above white the far lamps turn into solid blobs. The still picture is the better one on both. */
const SOFT=/swiftshader|llvmpipe|softpipe|software|basic render/i,chip=()=>{try{const g=document.createElement('canvas').getContext('webgl2'),x=g?.getExtension('WEBGL_debug_renderer_info'),why=!g||!g.getExtension('EXT_color_buffer_float')?'none':SOFT.test(String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)))?'soft':'';g?.getExtension('WEBGL_lose_context')?.loseContext();return why}catch{return'none'}};
const build=o=>building||(building=(async()=>{const bad=o.must?'':chip();if(bad)throw Object.assign(new Error('the still picture is the better one here: '+bad),{why:bad});await bring();rest.again();rest.worst=rest.long=0;let why='';const t=await City.mount({only:o.only,must:o.must,rest,front:()=>front?.box,why:w=>why=w});if(!t)throw Object.assign(new Error('the still picture is the better one here: '+why),{why});kept=t})().finally(()=>building=null));

function show(box,o={}){
 if(!document.getElementById('city-css')){const s=el('style');s.id='city-css';s.textContent=CSS;document.head.append(s)}
 const W=o.words||{},pages=o.places||[],less=matchMedia('(prefers-reduced-motion: reduce)');let calm=!!o.calm||less.matches;const by=Object.fromEntries(pages.map(p=>[p.h,p])),st={open:null,hot:null,focus:null,ring:false},was={};let town=null,gone=false,point=null,W0=0,H0=0;
 /* The pages of a place, in the order of the table. A name that ends in / or has no # stands for all pages that start with it. */
 const own=id=>{const out=[];for(const k of PAGES[id])for(const p of pages)if((p.h===k||(/\/$|^[\w-]+\.html$/.test(k)&&p.h.startsWith(k)))&&!out.includes(p))out.push(p);return out},has=Object.fromEntries(PLACES.map(p=>[p.id,own(p.id)])),home=h=>h?(h.startsWith('course/')?null:PLACES.map(p=>p.id).find(id=>PAGES[id][0]===h)||PLACES.map(p=>p.id).find(id=>PAGES[id].includes(h)))||(by[h]?'trade':null):null;
 for(const p of pages)if(!PLACES.some(q=>has[q.id].includes(p)))has.trade.push(p);
 const now=home(o.here),next=home(o.next),lessons=pages.filter(p=>p.h.startsWith('course/')),learnt=lessons.filter(p=>p.state==='done').length,finished=id=>id==='trade'?lessons.length>0&&learnt===lessons.length:by[PAGES[id][0]]?.state==='done',name=id=>W.places?.[id]||(id==='trade'?(by[o.next]||by[o.here])?.t:id==='sub'?'':has[id][0]?.t)||'',line=id=>W.lines?.[id]?W.lines[id]:id==='trade'?(W.lessons&&lessons.length?say(W.lessons,{n:learnt,all:lessons.length}):''):by[PAGES[id][0]]?.say||'';
 const seen=PLACES.filter(p=>name(p.id));

 /* ---------- what is in the box ---------- */
 const mine=box.classList.contains('city-box')?[]:['city-box'];box.classList.add('city-box');if(getComputedStyle(box).position==='static'||box.slot)box.style.position=box.slot?'absolute':'relative';
 let still=o.still||null,ours=null;const small=()=>W0<=760||H0>0&&H0<260;   // 760 is where the menu goes over to its phone form
 if(!still){ours=still=el('img','city-still');still.alt='';box.append(still);box.classList.add('city-own')}
 const lay=el('div','city-lay'),lead=document.createElementNS('http://www.w3.org/2000/svg','svg');lead.setAttribute('class','city-lead');lay.setAttribute('aria-hidden','true');lay.append(lead);
 const list=el('ul','city-list'),card=el('section','city-card'),page=card.attachShadow({mode:'open'});card.hidden=true;if(W.map)list.setAttribute('aria-label',W.map);const tags={},knobs={},top=el('div','city-top'),whole=el('button','',esc(W.back)),alive=el('button','',esc(W.alive)),how=el('p','city-how',esc(W.keys));how.id='city-how';for(const e of [whole,alive]){e.type='button';e.hidden=true}how.hidden=true;top.append(whole,alive,how);
 for(const p of seen){const d=finished(p.id),h=p.id===now,n=p.id===next&&next!==now,brief=t=>`<s>${esc(t)}</s>`,more=h&&W.here?brief(W.here)+`<em>${esc(W.brief?.here)}</em>`:n&&W.next?brief(W.next)+`<em>${esc(W.brief?.next||W.next)}</em>`:'';
  const t=tags[p.id]=el('div','city-tag'+(d?' city-done':'')+(h?' city-here':'')+(n?' city-next':''),`<span><b>${esc(name(p.id))}</b>${more?`<i>${more}</i>`:''}${p.id==='trade'&&W.trade?`<i class="city-what">${esc(W.trade)}</i>`:''}</span>`);t.title=name(p.id);t.onclick=()=>open(p.id);t.onpointerdown=e=>{if(town?.grab){e.preventDefault();town.grab(e,p.id)}};t.onpointerenter=()=>hover(p.id);t.onpointerleave=()=>hover(null);lay.append(t);
  const li=el('li'),b=knobs[p.id]=el('button','',esc(line1([name(p.id),line(p.id),h&&W.here,n&&W.next,d&&W.done])));b.type='button';b.tabIndex=-1;b.onclick=()=>open(p.id,true);b.onfocus=e=>{st.focus=p.id;st.ring=b.matches(':focus-visible');if(W.keys&&!list.contains(e.relatedTarget))b.setAttribute('aria-describedby','city-how');for(const k in knobs)knobs[k].tabIndex=k===p.id?0:-1;hover(p.id)};b.onblur=()=>{st.focus=null;st.ring=false;b.removeAttribute('aria-describedby');hover(null)};li.append(b);list.append(li)}
 (knobs[now]||knobs[seen[0]?.id]||{}).tabIndex=0;
 const note=W.cut?el('div','city-note city-plate',`<b>${esc(W.cut[0])}</b>${esc(W.cut[1]||'')}`):null,depth=(W.depth||[]).map(t=>el('div','city-note',esc(t))),air=(W.air||[]).map((t,i)=>el('div','city-note '+(i?'city-warm':'city-cool'),esc(t)));lay.append(...[note,...depth,...air].filter(Boolean));box.append(lay,list,top,card);

 /* ---------- one step puts every word in its place ---------- */
 let dry=false;const size=new Map(),dim=e=>{let s=size.get(e);const k=small()?2:H0<500?1:0;if(!s||s.k!==k){s={k,w:e.offsetWidth,h:e.offsetHeight};size.set(e,s)}return s},hide=e=>{if(!dry)e.style.visibility='hidden'},put=(e,x,y)=>{if(dry)return;e.style.visibility='visible';e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`};
 /* Names are set one after the other, so whoever comes first takes the good spot. Once for every size of the box, six orders are tried on the view the town rests in, without showing anything. The one that hides the fewest names and needs the shortest lines stays. */
 function words(){
  W0=box.clientWidth;H0=box.clientHeight;if(!W0||!H0)return;const sm=small();box.classList.toggle('city-small',sm);box.classList.toggle('city-side',sm&&innerWidth>innerHeight);box.classList.toggle('city-flat',!sm&&H0<500);
  whole.hidden=!(W.back&&town?.moved&&!st.open);alive.hidden=!(W.alive&&!town&&!building&&/^(busy|slow|wait)$/.test(st.why||'')&&!st.open);how.hidden=!(W.keys&&st.ring&&st.focus&&!st.open);
  if(town?.flying==='fly'){lay.classList.add('city-go');town.paint(card.hidden?[]:[lid()],st.open);return}lay.classList.remove('city-go');const k=W0+'x'+H0+(st.flat?'f':'');if(k!==st.shape&&card.hidden){st.shape=k;const keep=point;let least=1e9,pick=0;dry=true;point=lens(st.flat?shot():eye(W0,H0),W0,H0);for(let i=0;i<6;i++){st.order=i;const c=settleAll();if(c<least-12){least=c;pick=i}}dry=false;point=keep;st.order=pick}settleAll()}
 function settleAll(){
  let sum=0;const w=W0,h=H0,sm=small(),flat=!sm&&h<500;if(!town&&!dry)point=lens(shot(),w,h);
  const used=[],solid={},lines=[],low=sm?34:58;if(!card.hidden){const c=lid();used.push({x:c.x-6,y:c.y-6,w:c.w+12,h:c.h+12})}if(!sm)used.push({x:0,y:0,w:150,h:58});if(!dry&&top.offsetHeight)used.push({x:w-12-top.offsetWidth-4,y:0,w:top.offsetWidth+16,h:top.offsetHeight+16});
  for(const p of PLACES){const [a,b,c,d,t]=p.body,X=[],Y=[];let bad=false;for(const x of [a,b])for(const z of [c,d])for(const y of [p.id==='mine'?4:0,t]){const q=point(x,y,z);if(q.z>=1)bad=true;X.push(q.x);Y.push(q.y)}if(bad)continue;const x=Math.min(...X),y=Math.min(...Y),W1=Math.max(...X)-x,H1=Math.max(...Y)-y;solid[p.id]={x:x+W1*.05,y:y+H1*.05,w:W1*.9,h:H1*.9}}
  // The headframe stands on top of the mine and is what people know a mine by, so no name may stand on it. Nor on the flag of the trade school, where the flag is large.
  // With a card open the place it is about fills the picture. A name of somewhere else on top of it would be read as its name.
  const own2=town&&st.open&&st.open!=='mine'&&solid[st.open];if(own2)used.push(own2);
  const bare=[[-150,430,-846,117,22,0],[61,37,163,9,6,30]].map(([X,Y,Z,tall,half,least])=>{const a=point(X,Y,Z),b=point(X,Y+tall,Z),H1=Math.abs(b.y-a.y),k=H1/tall*half,x=Math.min(a.x,b.x)-k;return(a.on||b.on)&&H1>least?{x,y:Math.min(a.y,b.y),w:Math.max(a.x,b.x)+k-x,h:H1}:null}).filter(Boolean);
  // The mine explains itself, but only from near or when somebody asks: how deep, where the air goes, and that the picture is squeezed.
  const M=solid.mine,near=M&&(st.open==='mine'||!st.open&&M.h>300&&M.x>-M.w*.1&&M.x+M.w<w*1.05),behind=q=>Object.keys(solid).some(k=>{const b=solid[k];return k!=='mine'&&q.x>b.x-8&&q.x<b.x+b.w+8&&q.y>b.y-6&&q.y<b.y+b.h+6});const marks=()=>{depth.forEach((e,i)=>{const q=point([222,216,190,222][i],[327,227,127,27][i],-828);if(!near||M.h/4<26||!q.on||behind(q)){hide(e);return}const s=dim(e),r={x:q.x+5,y:q.y-s.h/2,w:s.w,h:s.h};if(used.some(u=>over(u,r))){hide(e);return}used.push(r);put(e,r.x,r.y)});
  air.forEach((e,i)=>{const q=point(i?66:-168,392,-828),k=point(i?166:-68,392,-828);if(st.open!=='mine'||!q.on||k.x-q.x<74){hide(e);return}const s=dim(e),r={x:i?q.x:q.x-s.w,y:q.y-s.h/2,w:s.w,h:s.h};used.push(r);put(e,r.x,r.y)});};if(st.open==='mine')marks();
  /* Every spot above, beside and below a place costs something: the way there, and above all any building it would hide. A name that stands nearer to another building than to its own costs more, and so does a line across a building or across another line. Spots that touch another word are out. The cheapest one wins. With a card open, a place that is half outside the picture keeps its name only if there is room close to it: no long lines. */
  const rankOf=id=>PLACES.find(p=>p.id===id)?.rank||0,thread=(r,a)=>{const above=r.y+r.h<=a.y,below=r.y>=a.y;return[above||below?clamp(a.x,r.x+8,r.x+r.w-8):r.x>a.x?r.x:r.x+r.w,above?r.y+r.h:below?r.y:clamp(a.y,r.y+4,r.y+r.h-4),a.x,a.y]},side=(a,b,c,d,x,y)=>(c-a)*(y-b)-(d-b)*(x-a),crossing=(p,q)=>side(p[0],p[1],p[2],p[3],q[0],q[1])*side(p[0],p[1],p[2],p[3],q[2],q[3])<0&&side(q[0],q[1],q[2],q[3],p[0],p[1])*side(q[0],q[1],q[2],q[3],p[2],p[3])<0;
  const settle=(e,id,anchor,own1,must,only)=>{const s=dim(e),pad=e.classList.contains('city-tag')?9:0,W1=s.w-(pad?4:0),H1=s.h-2*pad,a=point(...anchor),b=own1||{x:a.x-1,y:a.y-1,w:2,h:2};if(!only&&(!a.on||a.y>h-low+30||own2&&a.x>own2.x&&a.x<own2.x+own2.w&&a.y>own2.y&&a.y<own2.y+own2.h)){hide(e);if(!dry)was[id]=null;return 0}
   let best=null,cost=1e9;const spots=[];if(!only)for(const dy of [6,14,24,36,50,66,84,104])for(const k of [0,-.35,.35,-.7,.7,-1.05,1.05,-1.5,1.5])spots.push([a.x-W1/2+k*Math.max(W1,64),Math.min(b.y,a.y)-dy-H1,dy*.85+Math.abs(k)*24]);for(const dy of only?[.5,.36,.9,.75]:[.5,.2,.8])for(const g of [10,26])spots.push([b.x-W1-g,b.y+b.h*dy-H1/2,only?g:26+g],[b.x+b.w+g+(only?64:0),b.y+b.h*dy-H1/2,only?g+8:26+g]);if(!only)for(const k of [0,-.35,.35,-.7,.7])spots.push([a.x-W1/2+k*Math.max(W1,64),b.y+b.h+5,48+Math.abs(k)*24]);
   for(let i=0;i<spots.length;i++){const [x,y,c0]=spots[i],r={x,y,w:W1,h:H1};if(x<6||x+W1>w-6||y<6||y+H1>h-low)continue;const g={x:x-4,y:y-4,w:W1+8,h:H1+8};if(used.some(u=>over(u,g)))continue;const L1=only?null:thread(r,a);if(L1&&used.some(u=>cuts(...L1,u))||lines.some(l=>cuts(l[0],l[1],l[2],l[3],g)))continue;let c=c0;if(L1&&st.open&&town&&Math.hypot(L1[2]-L1[0],L1[3]-L1[1])>60)continue;if(L1){for(const l of lines)if(crossing(L1,l))c+=sm?70:130;{const X=x+W1/2,Y=y+H1/2,near=b=>Math.hypot(Math.max(0,b.x-X,X-b.x-b.w),Math.max(0,b.y-Y,Y-b.y-b.h)),mine=near(b);for(const k in solid)if(k!==id&&k!=='mine'&&near(solid[k])<mine-2){c+=sm?26:90;break}}for(const k in solid)if(k!==id&&k!=='mine'&&cuts(...L1,solid[k]))c+=sm?46:130}for(const k in solid)c+=over(solid[k],r)/(W1*H1)*(k==='mine'?260:k===id?520:380);for(const m of bare)if(over(m,r))c+=60;if(!dry&&!only&&was[id]===i)c-=16;if(c<cost){cost=c;best={r,i}}}
   if(!best||(!must&&cost>(sm&&BEST[id]?260:sm?120:215))){hide(e);if(!dry)was[id]=null;return 260+rankOf(id)*45+(sm&&BEST[id]?400:0)}if(!dry)was[id]=best.i;const r=best.r;used.push(r);put(e,r.x-(pad?2:0),r.y-pad);if(!only)lines.push([...thread(r,a),id===now]);if(!dry)held.set(e,{dx:r.x-(pad?2:0)-a.x,dy:r.y-pad-a.y,at:anchor,r:{x:r.x-a.x,y:r.y-a.y,w:r.w,h:r.h},thread});return cost};
  const lit=p=>p.id===st.focus&&st.ring||p.id===st.hot||p.id===st.open,weight=p=>(p.id===now?90:0)+(p.id===next&&!(sm&&st.order)?60:0)+(sm&&st.order&&BEST[p.id]?40:BEST[p.id]||0)+(lit(p)?80:0),then=[p=>p.rank,p=>-p.rank,p=>-p.at[2],p=>p.at[2],p=>p.at[0],p=>-p.at[0]][st.order||0];
  const lost=[];for(const p of [...seen].sort((a,b)=>weight(b)-weight(a)||then(b)-then(a))){const t=tags[p.id];t.classList.remove('city-dot');t.classList.toggle('city-hot',p.id===st.hot&&p.id!==st.focus||p.id===st.open);t.classList.toggle('city-focus',p.id===st.focus&&st.ring);
   // The living town flies to the open place, so it needs no name there. On the still picture the name is all that says which building the card is about.
   if(p.id===st.open&&town){hide(t);continue}const c=settle(t,p.id,p.at,solid[p.id],p.id===st.open||(p.id===now||p.id==='mine')&&!st.open||lit(p));sum+=c;if(c>=260)lost.push(p)}
  // Whoever found no room gets a dot at his place, or as near to it as another word lets it.
  if(!dry&&!st.open)for(const p of lost){const a=point(...p.at);if(!a.on||a.y>h-20||a.y<20)continue;const D=12;for(const [k,n] of [[0,1],[15,8],[26,8],[38,12],[52,12]]){let done=false;for(let i=0;i<n&&!done;i++){const f=i/n*2*PI-PI/2,x=a.x+Math.cos(f)*k,y=a.y+Math.sin(f)*k,g={x:x-D,y:y-D,w:2*D,h:2*D};if(x<18||x>w-18||y<18||y>h-16||used.some(u=>over(u,g)))continue;const e=tags[p.id];e.classList.add('city-dot');used.push({x:x-15,y:y-15,w:30,h:30});put(e,x-22,y-22);if(k>13)lines.push([x,y,a.x,a.y,false]);done=true}if(done)break}}
  if(st.open!=='mine')marks();if(note)near?settle(note,'note',[-62,215,-830],M,st.open==='mine',true):hide(note);
  if(dry)return sum;let s='';for(const [a,b,c,d,big] of lines)s+=`<path d="M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}" stroke="${big?'#8fe9f7':'#d5e2ea'}" stroke-opacity=".8" stroke-width="${big?1.5:1}"/><circle cx="${c.toFixed(1)}" cy="${d.toFixed(1)}" r="${big?3:2.2}" fill="${big?'#c9f7ff':'#e6eff4'}"/>`;lead.innerHTML=s;town?.paint?.(used,st.open)}
 /* The first small move, when the living town takes over from the still picture: every name stays where it is beside its building, or they would hop about. */
 const held=new Map(),hold=()=>{let s='';for(const [e,h] of held){if(e.style.visibility!=='visible'||e.classList.contains('city-dot'))continue;const a=point(...h.at);put(e,a.x+h.dx,a.y+h.dy);const [x,y,c,d]=h.thread({x:a.x+h.r.x,y:a.y+h.r.y,w:h.r.w,h:h.r.h},a);s+=`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}" stroke="#d5e2ea" stroke-opacity=".8"/><circle cx="${c.toFixed(1)}" cy="${d.toFixed(1)}" r="2.2" fill="#e6eff4"/>`}lead.innerHTML=s};
 const lid=()=>{const a=box.getBoundingClientRect(),b=card.getBoundingClientRect();return{x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height}},again=()=>{size.clear();st.seen='';words()};

 /* ---------- hover, tap, card ---------- */
 const hover=id=>{if(st.hot===id)return;st.hot=id;town?.point_at(id);if(!town?.running)words()};
 /** Which place is under this spot. Walls and roofs first, the nearest one wins, then the lots on the ground. */
 const pick=(x,y)=>{let hit=null,far=-1e9;if(small()&&!st.open){let d=26;for(const p of seen)if(tags[p.id].classList.contains('city-dot')){const q=point(...p.at),e=Math.hypot(q.x-x,q.y-y);if(e<d){d=e;hit=p.id}}if(hit)return hit}for(const p of seen){const [a,b,c,d,t]=p.body,q=[point(a,0,d),point(b,0,d),point(b,t,d),point(a,t,d)],r=[point(a,t,d),point(b,t,d),point(b,t,c),point(a,t,c)];if((inside(x,y,q)||inside(x,y,r))&&d>far){far=d;hit=p.id}}if(hit)return hit;for(const p of seen){if(p.id==='mine')continue;const [a,b,c,d]=p.lot;if(inside(x,y,[point(a,0,c),point(b,0,c),point(b,0,d),point(a,0,d)]))return p.id}return null};
 const fly=()=>{if(!town)return;const c=lid(),side=box.classList.contains('city-side')||!small();town.look(st.open,{small:small(),...(st.open?side?{side:clamp((W0-c.x)/W0,0,.6)}:{up:clamp((H0-c.y)/H0,0,.6)}:{})},calm?0:st.open?1900:1700)},
  /* The whole town again, after somebody has dragged it away. */
  again2=()=>{if(!town?.moved)return false;town.look(null,{small:small()},calm?0:1100);words();return true};
 whole.onclick=()=>{again2();(knobs[now]||knobs[seen[0]?.id])?.focus({preventScroll:true})};alive.onclick=()=>{const asked=st.why==='wait';told('');st.why='';alive.hidden=true;o.wait=false;start(!asked)};
 /* What kind of page it is, in the words of the caller: words.kinds={design,walk,lesson}. A house and a walk through the same house would look alike otherwise. words.design is what you do on every page of the first kind: its own line is already at the top of the card. */
 const kind=h=>W.kinds?.[/^system\.html#(all|park)$/.test(h)?'compare':/inside=1/.test(h)?'walk':h.startsWith('system.html#')?'design':h.startsWith('course/')?'lesson':'']||'';
 /* One page in a card: its name, then whether you are there or going there, what kind of page it is, and what you do on it. All of it, always. */
 const row=(p,id)=>{const here=p.h===o.here&&W.here,nx=!here&&p.h===o.next&&W.next,k=kind(p.h),does=k&&/^system\.html#(?!all|park)/.test(p.h),t=p.say&&p.say!==line(id)?p.say:k&&k===W.kinds.design?W.design:'',bits=[here&&`<em>${esc(line1([here]))}</em>`,nx&&`<em class="city-next">${esc(line1([nx]))}</em>`,k&&!does&&`<em>${esc(line1([k]))}</em>`,t&&esc(line1([t]))].filter(Boolean).join(' ');
  return`<li><a href="${esc(ROOT+p.h)}" data-h="${esc(p.h)}"${p.h===o.here?' aria-current="page"':''}><b class="${p.state==='done'?'city-ok':''}">${esc(does?k:p.t)}</b>${bits?`<small>${bits}</small>`:''}${p.state!=='done'&&p.part>0?`<span class="city-part"><i style="width:${Math.round(p.part*100)}%"></i></span>`:''}${p.state==='done'&&W.done?`<span class="city-list">${esc(W.done)}</span>`:''}</a></li>`};
 function rows(id){const L=has[id];if(id!=='trade')return L.map(p=>row(p,id)).join('');
  const first=[...new Set([by[o.here],by[o.next]].filter(p=>p&&L.includes(p)))],rest1=new Set(L);let s=first.map(p=>row(p,id)).join('');
  for(const [g,re] of GROUPS){const G=[...rest1].filter(p=>re.test(p.h)),d=o.doors?.[g];if(!G.length||!d)continue;G.forEach(p=>rest1.delete(p));s+=`<li><a href="${esc(ROOT+d.h)}" data-h="${esc(d.h)}"><b>${esc(d.t)}</b><small>${esc(d.say)}</small></a></li>`}
  first.forEach(p=>rest1.delete(p));return s+[...rest1].map(p=>row(p,id)).join('')}
 /* On a phone the dots of a crowded corner are closer together than a thumb is wide. Then a touch asks first which one it was meant for. */
 let thumb=null;const ask=el('div','city-ask');ask.hidden=true;ask.setAttribute('role','group');if(W.which)ask.setAttribute('aria-label',W.which);box.append(ask);
 const unask=()=>{if(ask.hidden)return false;ask.hidden=true;return true},press=e=>{thumb=e.pointerType==='mouse'?null:{x:e.clientX,y:e.clientY,t:performance.now()};if(!ask.contains(e.target))unask()};box.addEventListener('pointerdown',press,true);
 function several(id){
  if(!W.which||!thumb||performance.now()-thumb.t>1500||!small()||st.open)return false;
  const l=seen.map(p=>{const e=tags[p.id],r=e.getBoundingClientRect(),dot=e.classList.contains('city-dot')&&e.style.visibility==='visible';return{id:p.id,dot,d:Math.hypot(r.left+r.width/2-thumb.x,r.top+r.height/2-thumb.y)}}).filter(x=>x.dot&&x.d<34).sort((a,b)=>a.d-b.d).slice(0,3);
  if(l.length<2)return false;if(!l.some(x=>x.id===id))l[l.length-1]={id};
  ask.innerHTML=`<p>${esc(W.which)}</p>`;for(const x of l){const b=el('button','',esc(name(x.id)));b.type='button';b.onclick=()=>{unask();thumb=null;open(x.id)};ask.append(b)}ask.hidden=false;
  const a=box.getBoundingClientRect();ask.style.left=clamp(thumb.x-a.left-ask.offsetWidth/2,8,Math.max(8,W0-ask.offsetWidth-8))+'px';ask.style.top=clamp(thumb.y-a.top-ask.offsetHeight-22,8,Math.max(8,H0-ask.offsetHeight-8))+'px';thumb=null;return true}
 function open(id,keys){if(!has[id]||st.open===id||!keys&&several(id))return;unask();st.open=id;st.hot=null;const h=id===now,n=id===next&&!h;
  // What the picture shows but a screen reader cannot see, and what a phone has no room for: the mine is not to scale, and which way the air goes.
  const cut=id==='mine'&&W.cut?`<p class="city-cut">${esc(line1(W.cut))}${W.air?` <em>${esc(line1([W.air[0]]))}</em> <em>${esc(line1([W.air[1]]))}</em>`:''}</p>`:'';
  page.innerHTML=`<style>${CARD}</style><header><h3 tabindex="-1">${esc(name(id))}</h3><button type="button" class="city-shut"${W.back?` aria-label="${esc(W.back)}"`:''}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4 4 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><p>${esc(line1([line(id)]))}</p>${cut}</header><ul>${rows(id)}</ul>`;
  card.hidden=false;card.setAttribute('aria-label',name(id));card.dataset.keys=keys?1:'';words();page.querySelector('h3').focus({preventScroll:true});fly();words()}
 function back(){if(unask())return true;if(!st.open)return again2();const id=st.open;st.open=null;card.hidden=true;st.hot=null;fly();knobs[id]?.focus({preventScroll:true});words();nudge?.();return true}
 page.addEventListener('click',e=>{if(e.target.closest('.city-shut')){back();return}const a=e.target.closest('a[data-h]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();o.go?o.go(a.dataset.h):location.href=a.href});
 /* Arrow keys go to the next place in that direction, Enter goes in, Escape comes back. */
 const keys=e=>{
  // On a phone the card fills the picture, so Tab goes round inside it. The names behind it would be out of sight.
  if(e.key==='Tab'&&st.open&&small()&&card.contains(e.target)){const l=[...page.querySelectorAll('button,a[href]')],a=page.activeElement,i=l.indexOf(a),to=e.shiftKey?i<1&&l.at(-1):i===l.length-1&&l[0];if(to){e.preventDefault();e.stopPropagation();to.focus()}return}
  if(e.key==='Escape'){if(back()){e.preventDefault();e.stopPropagation()}return}const id=e.target.closest?.('ul.city-list')&&st.focus,d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!id||!d)return;e.preventDefault();e.stopPropagation();st.ring=true;const c=point(...PLACES.find(p=>p.id===id).at);let to=null,best=1e9;for(const p of seen){if(p.id===id)continue;const q=point(...p.at),x=q.x-c.x,y=q.y-c.y,a=x*d[0]+y*d[1],b=Math.abs(x*d[1])+Math.abs(y*d[0]);if(a>4&&a+b*2.2<best){best=a+b*2.2;to=p.id}}if(to)knobs[to].focus({preventScroll:true})};
 box.addEventListener('keydown',keys);
 const at=e=>{const r=box.getBoundingClientRect();return pick(e.clientX-r.left,e.clientY-r.top)},onBox=e=>e.target===still||e.target===box||e.target===lay;
 const tap=e=>{if(!town&&onBox(e)){const id=at(e);if(id)open(id)}},move=e=>{if(!town&&e.pointerType==='mouse'&&onBox(e)){const id=at(e);hover(id);box.style.cursor=id?'pointer':''}};box.addEventListener('click',tap);box.addEventListener('pointermove',move);

 /* ---------- the still picture first, then the town ---------- */
 /* The menu's own picture stays as it is, so nothing jumps. Only a phone gets the picture made for it. Without WebGL a flat box gets the flat one, where nothing is cut off. */
 const frame=()=>{const A=W0/H0,k=A<1.7?'phone':st.flat&&A>2.7?'strip':'desk';if(k===st.pic)return;st.pic=k;if(ours||k!=='desk'||st.src){st.src=1;still.src=ROOT+STILLS[k].pic}},shot=()=>{const m=/([\d.]+)%\s*$/.exec(getComputedStyle(still).objectPosition);return same(STILLS[st.pic||'desk'],W0,H0,m?m[1]/100:.5)};still.addEventListener('error',()=>{st.none=1;if(ours)still.style.visibility='hidden'});
 W0=box.clientWidth;H0=box.clientHeight;frame();words();document.fonts?.ready.then(()=>gone||again());
 const ro=new ResizeObserver(()=>{if(gone)return;W0=box.clientWidth;H0=box.clientHeight;frame();if(town)town.resize();
  // The words first: they decide where the card stands, and the flight needs to know how much of the box it covers now.
  words();if(town){if(st.open)fly();else if(!town.moved)town.look(null,{small:small()},0)}});ro.observe(box);
 /* Out of sight nothing is drawn and nothing is built. */
 const view=box.getBoundingClientRect(),mine1={box,seen:view.bottom>0&&view.top<innerHeight,touched:-1e9,open:()=>!!st.open},gaze=()=>{const on=mine1.near&&!mine1.held;if(on===mine1.seen)return;mine1.seen=on;town?.pause(!on);if(on)nudge?.()},io=new IntersectionObserver(l=>{mine1.near=l[l.length-1].intersectionRatio>=.05;gaze()},{threshold:[0,.05,.1]});mine1.near=mine1.seen;io.observe(box);
 const touch=()=>{mine1.touched=performance.now()};for(const t of ['pointerdown','keydown'])box.addEventListener(t,touch,true);front=mine1;nudge?.();
 const still2=()=>{calm=less.matches;town?.calm(calm)};less.addEventListener('change',still2);
 /** The living town goes, the still picture stays, and nothing else changes. why: 'soft', 'slow', 'busy', 'none', 'lost', 'wait'. */
 const quit=why=>{st.why=api.why=why;if(!/^(lost|wait)$/.test(why))told(why);const t=town;town=null;api.town=null;t?.dispose();if(gone)return;st.flat=1;st.pic=null;st.seen='';lay.classList.remove('city-go');frame();again();box.dispatchEvent(new CustomEvent('city:still',{bubbles:true,detail:why}))};
 const t0=performance.now();
 async function start(must){
  try{if(kept?.lost){kept.dispose();kept=null}const before=!MUST&&!must&&!kept&&told();if(before){quit(before);return}if(o.wait&&!MUST&&!must&&!kept){quit(chip()||'wait');return}const fresh=!kept;
   if(!kept){while(!mine1.seen&&!gone)await new Promise(r=>nudge=r);if(gone)return;await build({only:o.only,must:MUST||must})}if(gone||!kept)return;
   const T1=kept;kept=null;town=T1;point=lens(shot(),W0,H0);
   const ok=await T1.join(box,{before:lay,eye,from:calm||st.none?null:shot(),calm,must:MUST,check:fresh&&!MUST&&!must,quit,small,pick,open,hover,frame:()=>{if(town!==T1)return;point=T1.point;if(T1.flying==='glide'){hold();T1.paint([],st.open);return}const k=T1.where()+st.open+st.hot+st.focus+st.ring+T1.moved+(T1.flying||'')+W0+'x'+H0;if(k!==st.seen){st.seen=k;words()}},words:W});
   if(!ok){if(town===T1)quit('slow');return}if(gone||town!==T1)return;
   T1.path({now:now||'trade',next,done:PLACES.map(p=>p.id).filter(finished),door:id=>PLACES.find(p=>p.id===id)?.door,lot:id=>PLACES.find(p=>p.id===id)?.lot});T1.pause(!mine1.seen);if(st.open)fly();else T1.look(null,{small:small()},calm||st.none?0:1500,'glide');api.ms=Math.round(performance.now()-t0);api.town=T1;words();box.dispatchEvent(new CustomEvent('city:live',{bubbles:true}))}
  catch(e){api.error=e;if(gone)return;if(e?.why)quit(e.why);else{quit('none');told('');console.warn('The living town did not start, so the picture stays. '+(e?.message||e))}}}
 const api={open,back,why:null,get place(){return st.open},/** Where a place stands in the box, from the left and from the top, 0 to 1. */ spot(id){const p=PLACES.find(p=>p.id===id),q=p&&point?.(...p.at);return q&&W0&&H0?[q.x/W0,q.y/H0]:null},hold(on){mine1.held=on;gaze()},
  stop(){if(gone)return;gone=true;if(front===mine1)front=null;left=st.open?{id:st.open,t:performance.now()}:null;ro.disconnect();io.disconnect();less.removeEventListener('change',still2);for(const t of ['pointerdown','keydown'])box.removeEventListener(t,touch,true);box.removeEventListener('keydown',keys);box.removeEventListener('pointerdown',press,true);box.removeEventListener('click',tap);box.removeEventListener('pointermove',move);if(town){const t=town;town=null;t.pause(true);t.leave();if(t.lost)t.dispose();else kept=t}for(const e of [lay,list,top,card,ask])e.remove();ours?.remove();box.classList.remove(...mine,'city-own','city-live','city-small','city-side','city-flat')}};
 api.ready=start();
 // The menu draws its view anew when a phone is turned. The card that was open a moment ago is open again.
 if(left&&performance.now()-left.t<1200)open(left.id);left=null;
 return api}
window.City=Object.assign(window.City||{},{show,PLACES,PAGES,STILLS,eye,lens});
})();
