/* Lab Design Studio: people in the room. A class that changes stations, and an evacuation drill.
   Plain math with no page, so tests/studio_live.js runs it in Node. Distances come from the same routes the rules use. Speeds and door flow come from studio/data/methods.json. */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make(require('./engine.js'));else root.StudioLive=make(root.StudioEngine)})(typeof self!=='undefined'?self:this,function(E){
'use strict';
const C=E.C,BODY=3,FT=.3048,mid=(g,c)=>{const i=c%g.nx;return[i/C+BODY/C/2,(c-i)/g.nx/C+BODY/C/2]};

/** Up to `n` places to stand at a piece: next to it, spread along the sides people use. */
function seats(x,it,n){
 const r=E.rect(it),out=[],sides=E.def(it).access||(E.def(it).people?['front']:['front','back']);
 const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const spots=sides.map(side=>{const l=E.stands(x.g,it,BODY,side).map(c=>{const p=mid(x.g,c);return{c,p,d:Math.hypot(Math.max(r.x0-p[0],0,p[0]-r.x1),Math.max(r.y0-p[1],0,p[1]-r.y1))}}),m=Math.min(...l.map(s=>s.d));return l.filter(s=>s.d<m+.3)});
 for(let k=0;k<n*2&&out.length<n;k++){const l=spots[k%spots.length];let best=null;for(const s of l){const gap=out.length?Math.min(...out.map(o=>far(o.p,s.p))):9;if(gap<2)continue;const v=out.length?Math.min(gap,5)+(it.x-s.p[0])*.001:-Math.hypot(s.p[0]-it.x,s.p[1]-it.y)*.01+9;if(!best||v>best.v)best={v,...s}}if(best)out.push({c:best.c,p:best.p,look:Math.atan2(it.x-best.p[0],it.y-best.p[1])})}
 return out}

/** Where a class can work, and how many fit at each. */
function stops(x){
 const L=x.L,l=[];for(const it of L.items){const n={station:4,table:4}[it.t];if(n){const s=seats(x,it,n);if(s.length)l.push({id:it.id,t:it.t,name:x.name[it.id],seats:s})}}
 const b=L.items.filter(i=>i.t==='brazing');for(let i=0;i<b.length;i+=2){if(b.length-i===1&&i)break;const s=b.slice(i,b.length-i===3?i+3:i+2).flatMap(it=>seats(x,it,2));if(s.length)l.push({id:b[i].id,t:'brazing',name:b.length>1?'the brazing line':x.name[b[i].id],seats:s})}
 // One team shares machines that stand near each other, a few people at each.
 let g=[];for(const it of L.items.filter(i=>['condenser','furnace','rooftop','minisplit','coldtrainer','controls'].includes(i.t))){g.push(...seats(x,it,3));if(g.length>=4){l.push({id:it.id,t:'machine',name:'the machines',seats:g.slice(0,6)});g=[]}}
 return l}

/** A class period. Each bench has a team, and every few minutes the teams change places. */
function lesson(L,o={}){
 const x=E.context(L),all=stops(x),home=all.filter(s=>s.t==='station'),size=o.size||4,most=o.max||32,teams=home.slice(0,Math.floor(most/size));if(!teams.length)return null;
 const others=all.filter(s=>!teams.includes(s)&&s.seats.length>=size),ring=[];const step=Math.max(1,Math.round(others.length/teams.length));teams.forEach((s,i)=>{ring.push(s);if(others.length)ring.push(...others.slice(i*step,i===teams.length-1?undefined:(i+1)*step))});
 const N=ring.length,R=Math.min(o.rounds||5,Math.max(2,N)),people=[],legs=[],w=Math.ceil(L.room.w),d=Math.ceil(L.room.d),heat=new Uint16Array(w*d);let lost=0;
 const start=teams.map(s=>ring.indexOf(s));
 for(let t=0;t<teams.length;t++)for(let k=0;k<size;k++)people.push({team:t,n:k});
 // Two teams never get the same place: they all move round the same ring, one step at a time.
 const seat=(p,r)=>{const s=ring[(start[p.team]+r)%N];return{s,q:s.seats[p.n%s.seats.length],shared:p.n>=s.seats.length}};
 for(let r=0;r+1<R;r++){const row=[];
  for(const p of people){const a=seat(p,r).q,b=seat(p,r+1).q,S=x.walk([b.c],BODY),way=E.route(x.g,S,a.c);if(!way){lost++;row.push({pts:[a.p,b.p],ft:0,lost:true});continue}
   row.push(way);const seen=new Set;for(let i=1;i<way.pts.length;i++){const [ax,ay]=way.pts[i-1],[bx,by]=way.pts[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)*2));for(let q=0;q<=n;q++){const u=ax+(bx-ax)*q/n,v=ay+(by-ay)*q/n;for(const [e,f] of [[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]]){const c=Math.floor(v+f)*w+Math.floor(u+e);if(u+e>=0&&v+f>=0&&u+e<w&&v+f<d)seen.add(c)}}}for(const c of seen)heat[c]++}
  legs.push(row)}
 // The busiest spot that is not simply in front of somebody's own bench
 const used=[...new Set(people.flatMap(p=>Array.from({length:R},(_,r)=>seat(p,r).q.p)))];let top=0,hot=null;
 for(let j=0;j<d;j++)for(let i=0;i<w;i++){const n=heat[j*w+i];if(n>top&&!used.some(q=>Math.hypot(q[0]-i-.5,q[1]-j-.5)<2)){top=n;hot=[i+.5,j+.5]}}
 const walked=people.map((_,i)=>legs.reduce((n,row)=>n+row[i].ft,0));
 return{people,ring,rounds:R,legs,heat,w,d,seat,lost,hot,top,wide:hot?widest(L,hot):0,ft:{mean:walked.reduce((a,b)=>a+b,0)/walked.length,max:Math.max(...walked)},area:L.room.w*L.room.d/people.length,teams:teams.length}}

/** Clear width at a spot, measured the narrow way between solid pieces or walls. */
function widest(L,[px,py]){
 const R=L.items.filter(E.solid).map(E.rect),span=(p,q,A0,A1,B0,B1,end)=>{let l=0,r=end;for(const z of R){if(z[B1]<=q-.5||z[B0]>=q+.5)continue;if(z[A1]<=p+.01)l=Math.max(l,z[A1]);else if(z[A0]>=p-.01)r=Math.min(r,z[A0]);else return 0}return r-l};
 let m=1e9;for(const o of [-1,-.5,0,.5,1])for(const v of [span(px,py+o,'x0','x1','y0','y1',L.room.w),span(py,px+o,'y0','y1','x0','x1',L.room.d)])if(v>0)m=Math.min(m,v);return m}

/** Walking speed in meters a second when there are D people to a square meter. */
const speed=(D,m)=>D<=m.free_density?m.k*(1-m.a*m.free_density):Math.max(.12,m.k*(1-m.a*D));
/** People a second through a door that is `inches` clear. */
const flow=(inches,m)=>m.max_flow*Math.max(.1,inches*.0254-2*m.boundary);
/** How wide a door stands open, both leaves together. */
const clear=it=>{const p=E.props(it);return p.clearIn*(p.w>=5?2:1)};

/** Everyone walks to the nearest open exit and queues to get through it. `from` is a list of [x,y] in feet. Gives back a frame every `dt` seconds. */
function drill(L,from,m,o={}){
 const x=E.context(L),shut=new Set(o.shut||[]),exits=x.exits.filter(e=>!shut.has(e.id)).map(e=>{const src=E.threshold(x.g,e,BODY);return{it:e,name:x.name[e.id],s:src.length?x.walk(src,BODY):null,rate:flow(clear(e),m),turn:1,out:0,last:0,queue:0}}).filter(e=>e.s);
 const open=x.g.open(BODY),near=([px,py])=>{let best=-1,b=1e9;const i0=Math.round((px-BODY/C/2)*C),j0=Math.round((py-BODY/C/2)*C);for(let r=0;r<8&&best<0;r++)for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){if(i<0||j<0||i>=x.g.nx||j>=x.g.ny)continue;const c=j*x.g.nx+i;if(!open[c])continue;const q=Math.hypot(i-i0,j-j0);if(q<b){b=q;best=c}}return best};
 const people=from.map((p,i)=>{const c=near(p);let e=null;if(c>=0)for(const q of exits)if(q.s.dist[c]!==Infinity&&(!e||q.s.dist[c]<e.s.dist[c]))e=q;if(!e)return{i,at:p,stuck:true};const way=E.route(x.g,e.s,c),pts=way.pts,cum=[0];for(let k=1;k<pts.length;k++)cum.push(cum[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));return{i,e,pts,cum,left:way.ft,ft:way.ft,out:0,side:((i*7)%5-2)/2}});
 const live=people.filter(p=>!p.stuck),dt=.1,frames=[],v0=speed(0,m)/FT;let t=0,safe=0;
 const place=p=>{if(p.stuck)return[p.at[0],p.at[1],0,0];const s=p.ft-p.left;let k=1;while(k<p.cum.length-1&&p.cum[k]<s)k++;const a=p.pts[k-1]||p.pts[0],b=p.pts[k]||a,l=(p.cum[k]||0)-(p.cum[k-1]||0)||1,f=Math.min(1,Math.max(0,(s-(p.cum[k-1]||0))/l)),dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,off=p.side*Math.min(1.6,s*.12);return[a[0]+(b[0]-a[0])*f-dy*off,a[1]+(b[1]-a[1])*f+dx*off,Math.atan2(dx,dy),p.v||0]};
 while(live.some(p=>!p.out)&&safe++<6000){
  frames.push(people.map(p=>p.out?null:place(p)));t+=dt;
  for(const e of exits){
   const l=live.filter(p=>p.e===e&&!p.out).sort((a,b)=>a.left-b.left);e.turn=Math.min(1,e.turn+e.rate*dt);let ahead=0,q=0;
   for(const p of l){
    // People ahead within 5 ft make the crowd this person walks in.
    let n=0;for(const o of l){if(o===p)break;if(p.left-o.left<5)n++}const D=n/(Math.PI*1.52*1.52/2),v=speed(D,m)/FT,hold=ahead?Math.sqrt(2*ahead/(Math.PI*1.9))/FT:0,was=p.left;
    p.left=Math.max(Math.min(p.left,hold),p.left-v*dt);p.v=(was-p.left)/dt;ahead++;if(p.left<9&&p.v<v0*.55)q++}
   e.queue=Math.max(e.queue,q);const p=l[0];if(p&&p.left<=.6&&e.turn>=1){p.out=t;e.turn-=1;e.out++;e.last=t}}}
 return{frames,dt,time:t&&live.length?Math.max(...live.map(p=>p.out)):0,stuck:people.length-live.length,far:live.length?Math.max(...live.map(p=>p.ft)):0,v0,
  exits:x.exits.map(it=>{const e=exits.find(e=>e.it===it);return{id:it.id,name:x.name[it.id],shut:!e,clear:clear(it),rate:flow(clear(it),m)*60,out:e?e.out:0,last:e?e.last:0,queue:e?e.queue:0}})}}
return{seats,stops,lesson,drill,speed,flow,clear,widest,BODY}});
