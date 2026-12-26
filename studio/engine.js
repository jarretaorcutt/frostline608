/* Lab Design Studio engine. Pure functions: a layout and rule packs go in, findings come out.
   Every edge sits on a 6-inch grid, so a 30, 36 or 60 inch gap is measured exactly. */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.StudioEngine=make()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const C=2,EPS=1e-6,SQ2=Math.SQRT2,SQ5=Math.sqrt(5);
const FACE={0:[0,1],90:[-1,0],180:[0,-1],270:[1,0]};
let CAT={};
const setCatalog=list=>{CAT=Object.fromEntries(list.map(c=>[c.id,c]));return CAT};

// ---------- items ----------
const def=it=>CAT[it.t];
function choices(it){
 const d=def(it),out={};
 for(const o of d.options||[]){const v=(it.o&&it.o[o.key])||o.choices[0].v;out[o.key]=o.choices.find(c=>c.v===v)||o.choices[0]}
 return out
}
function props(it){
 const d=def(it),p={w:d.w,d:d.d,h:d.h,heightIn:null,controlIn:null,clearIn:null,kneeIn:0,gallons:0};
 for(const c of Object.values(choices(it)))Object.assign(p,c.set||{});
 return p
}
function tags(it){
 const s=new Set(def(it).tags||[]);
 for(const c of Object.values(choices(it)))for(const t of c.tags||[])s.add(t);
 return s
}
const has=(it,t)=>tags(it).has(t);
const any=(it,list)=>{const s=tags(it);return list.some(t=>t==='*'||s.has(t))};
function size(it){const p=props(it);return it.r%180?[p.d,p.w]:[p.w,p.d]}
function rect(it){const [w,d]=size(it);return{x0:it.x-w/2,y0:it.y-d/2,x1:it.x+w/2,y1:it.y+d/2}}
const hits=(a,b)=>a.x0<b.x1-EPS&&b.x0<a.x1-EPS&&a.y0<b.y1-EPS&&b.y0<a.y1-EPS;
const gap=(a,b)=>Math.hypot(Math.max(0,a.x0-b.x1,b.x0-a.x1),Math.max(0,a.y0-b.y1,b.y0-a.y1));
const snapEdge=(v,s)=>Math.round((v-s/2)*C)/C+s/2;
/** Keep an item inside the room on the 6-inch grid. Wall items go to the nearest wall and face the room. */
function settle(it,room){
 if(def(it).wall){
  const gaps=[[it.y,0],[room.w-it.x,90],[room.d-it.y,180],[it.x,270]].sort((a,b)=>a[0]-b[0]);
  it.r=gaps[0][1];
  const [w,d]=size(it);
  if(it.r===0)it.y=d/2;if(it.r===180)it.y=room.d-d/2;if(it.r===270)it.x=w/2;if(it.r===90)it.x=room.w-w/2;
 }
 const [w,d]=size(it);
 it.x=Math.min(room.w-w/2,Math.max(w/2,snapEdge(it.x,w)));
 it.y=Math.min(room.d-d/2,Math.max(d/2,snapEdge(it.y,d)));
 return it
}
/** Rectangle in front of (or behind) an item: depth out from the face, width along it, optional slide. */
function zone(it,depth,width,slide=0,back=false){
 let [fx,fy]=FACE[it.r];if(back){fx=-fx;fy=-fy}
 const half=props(it).d/2,cx=it.x+fx*(half+depth/2)+(fy?slide:0),cy=it.y+fy*(half+depth/2)+(fx?slide:0);
 return fy?{x0:cx-width/2,x1:cx+width/2,y0:cy-depth/2,y1:cy+depth/2}:{y0:cy-width/2,y1:cy+width/2,x0:cx-depth/2,x1:cx+depth/2}
}
const inside=(r,room)=>r.x0>=-EPS&&r.y0>=-EPS&&r.x1<=room.w+EPS&&r.y1<=room.d+EPS;
const solid=it=>def(it).solid!==false;
const sidesOf=it=>def(it).access||['front'];

// ---------- grid ----------
function makeGrid(L){
 const nx=L.room.w*C,ny=L.room.d*C,sum=new Int32Array((nx+1)*(ny+1)),cell=new Uint8Array(nx*ny);
 for(const it of L.items){
  if(!solid(it))continue;const r=rect(it);
  for(let j=Math.max(0,Math.floor(r.y0*C+EPS));j<Math.min(ny,Math.ceil(r.y1*C-EPS));j++)
   for(let i=Math.max(0,Math.floor(r.x0*C+EPS));i<Math.min(nx,Math.ceil(r.x1*C-EPS));i++)cell[j*nx+i]=1
 }
 for(let j=0;j<ny;j++){let row=0;for(let i=0;i<nx;i++){row+=cell[j*nx+i];sum[(j+1)*(nx+1)+i+1]=sum[j*(nx+1)+i+1]+row}}
 const memo={};
 /** Where a square body this many cells wide can stand. Index is its top-left cell. */
 function open(W){
  if(memo[W])return memo[W];
  const f=new Uint8Array(nx*ny);
  for(let j=0;j+W<=ny;j++)for(let i=0;i+W<=nx;i++)
   if(sum[(j+W)*(nx+1)+i+W]-sum[j*(nx+1)+i+W]-sum[(j+W)*(nx+1)+i]+sum[j*(nx+1)+i]===0)f[j*nx+i]=1;
  return memo[W]=f
 }
 return{nx,ny,open}
}
/** Cells where a body of width W stands at the item and can use it. */
function stands(g,it,W,side='front'){
 const f=g.open(W),out=[],h=W/C/2,z=zone(it,h+1.5,Math.max(props(it).w,2.5),0,side==='back');
 for(let j=Math.max(0,Math.floor((z.y0-h)*C));j<=Math.min(g.ny-W,Math.ceil((z.y1-h)*C));j++)
  for(let i=Math.max(0,Math.floor((z.x0-h)*C));i<=Math.min(g.nx-W,Math.ceil((z.x1-h)*C));i++){
   const cx=i/C+h,cy=j/C+h;
   if(f[j*g.nx+i]&&cx>=z.x0-EPS&&cx<=z.x1+EPS&&cy>=z.y0-EPS&&cy<=z.y1+EPS)out.push(j*g.nx+i)
  }
 return out
}
/** Just inside a door: the body stands against the wall, within the width of the opening. */
function threshold(g,door,W){
 const f=g.open(W),w=W/C,z=zone(door,w+.5,Math.max(w,props(door).w)),out=[];
 for(let j=0;j<=g.ny-W;j++)for(let i=0;i<=g.nx-W;i++){
  const x=i/C,y=j/C;
  if(f[j*g.nx+i]&&x>=z.x0-.5-EPS&&x+w<=z.x1+.5+EPS&&y>=z.y0-.5-EPS&&y+w<=z.y1+.5+EPS)out.push(j*g.nx+i)
 }
 return out
}
const STEPS=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,SQ2],[1,-1,SQ2],[-1,1,SQ2],[-1,-1,SQ2],[2,1,SQ5],[2,-1,SQ5],[-2,1,SQ5],[-2,-1,SQ5],[1,2,SQ5],[1,-2,SQ5],[-1,2,SQ5],[-1,-2,SQ5]];
/** Walking distance, in cells, from the sources to everywhere a body of width W can go.
    No step is shorter than one cell, so cells can wait in rows one cell wide and never need sorting. */
function spread(g,sources,W){
 const f=g.open(W),nx=g.nx,ny=g.ny,n=nx*ny,dist=new Float32Array(n).fill(Infinity),from=new Int32Array(n).fill(-1),done=new Uint8Array(n),rows=[[]];
 for(const s of sources)if(dist[s]){dist[s]=0;rows[0].push(s)}
 for(let b=0;b<rows.length;b++){
  const row=rows[b];if(!row)continue;
  for(let q=0;q<row.length;q++){
   const k=row[q];if(done[k])continue;done[k]=1;
   const c=dist[k],i=k%nx,j=(k-i)/nx;
   for(let t=0;t<16;t++){
    const S=STEPS[t],x=i+S[0],y=j+S[1];if(x<0||y<0||x>=nx||y>=ny)continue;
    const m=y*nx+x;if(done[m]||!f[m]||(t>3&&!f[j*nx+x]&&!f[y*nx+i]))continue;
    const d=c+S[2];if(d<dist[m]-1e-4){dist[m]=d;from[m]=k;const r=Math.floor(d);(rows[r]||(rows[r]=[])).push(m)}
   }
  }
 }
 return{dist,from,W,f}
}
function clearLine(g,s,a,b){
 const ax=a%g.nx,ay=(a-ax)/g.nx,bx=b%g.nx,by=(b-bx)/g.nx,n=Math.ceil(Math.hypot(bx-ax,by-ay)*3)||1;
 for(let t=0;t<=n;t++){
  const x=ax+(bx-ax)*t/n,y=ay+(by-ay)*t/n;
  for(const i of [Math.floor(x+EPS),Math.ceil(x-EPS)])for(const j of [Math.floor(y+EPS),Math.ceil(y-EPS)])if(!s.f[j*g.nx+i])return false
 }
 return true
}
/** The route back to the source, pulled tight like a string, with its length in feet. */
function route(g,s,start){
 if(s.dist[start]===Infinity)return null;
 const cells=[start];let k=start;while(s.from[k]>=0){k=s.from[k];cells.push(k)}
 const keep=[cells[0]];let a=0;
 while(a<cells.length-1){let b=cells.length-1;while(b>a+1&&!clearLine(g,s,cells[a],cells[b]))b=b-a>24?b-Math.ceil((b-a)/12):b-1;keep.push(cells[b]);a=b}
 const h=s.W/C/2,pts=keep.map(c=>{const i=c%g.nx;return[i/C+h,(c-i)/g.nx/C+h]});
 let ft=0;for(let i=1;i<pts.length;i++)ft+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
 return{pts,ft}
}
/** Does the straight line between two points cross this rectangle? */
function crosses(ax,ay,bx,by,r){
 let t0=0,t1=1;const dx=bx-ax,dy=by-ay;
 for(const [p,q] of [[-dx,ax-r.x0],[dx,r.x1-ax],[-dy,ay-r.y0],[dy,r.y1-ay]]){
  if(Math.abs(p)<EPS){if(q<0)return false;continue}
  const t=q/p;if(p<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return false
 }
 return true
}

/** Where a body of width W gets stuck. Walks the same way with the widest body that does get through, then measures the gap at the first spot W cannot pass.
    `from` and `to` give the cells to start at and to reach for a body of a given width. Gives back nothing when no body gets through at all. */
function pinch(x,from,to,W){
 const g=x.g,nx=g.nx,wide=g.open(W);
 for(let w=W-1;w>0;w--){
  const src=from(w);if(!src.length)continue;const s=x.walk(src,w);let k;for(const c of to(w))if(s.dist[c]!==Infinity&&(k===undefined||s.dist[c]<s.dist[k]))k=c;if(k===undefined)continue;
  const fits=c=>{const i=c%nx,j=(c-i)/nx;for(let a=0;a<=W-w;a++)for(let b=0;b<=W-w;b++)if(i>=a&&j>=b&&wide[(j-b)*nx+i-a])return true;return false};
  const way=[k];while(s.from[k]>=0){k=s.from[k];way.push(k)}way.reverse();const a=way.findIndex(c=>!fits(c));if(a<0)continue;let b=a;while(b+1<way.length&&!fits(way[b+1]))b++;
  const h=w/C/2,mid=way[(a+b)>>1],i=mid%nx,px=i/C+h,py=(mid-i)/nx/C+h,R=x.L.items.filter(solid).map(rect);
  const span=(p,q,A0,A1,B0,B1,end)=>{let l=0,r=end;for(const z of R){if(z[B1]<=q-h+EPS||z[B0]>=q+h-EPS)continue;if(z[A1]<=p+EPS)l=Math.max(l,z[A1]);else if(z[A0]>=p-EPS)r=Math.min(r,z[A0])}return[l,r]};
  const H=span(px,py,'x0','x1','y0','y1',x.room.w),V=span(py,px,'y0','y1','x0','x1',x.room.d),flat=H[1]-H[0]<=V[1]-V[0],gap=flat?H:V,wide_=gap[1]-gap[0];
  return{k:'zone',bad:true,r:flat?{x0:gap[0],x1:gap[1],y0:py-.75,y1:py+.75}:{x0:px-.75,x1:px+.75,y0:gap[0],y1:gap[1]},label:wide_*C<W-EPS?`${Math.round(wide_*12)} in here`:`Under ${W*12/C} in here`}}
 return null
}
/** One pinch for each place that cannot be reached, without saying the same spot twice. */
const pinches=(x,stuck,from,to,W)=>{const out=[];for(const i of stuck){const m=pinch(x,from,w=>to(i,w),W);if(m&&!out.some(o=>Math.abs(o.r.x0-m.r.x0)+Math.abs(o.r.y0-m.r.y0)<2))out.push(m);if(out.length>2)break}return out};

// ---------- findings ----------
const ft=n=>(Math.round(n*10)/10).toString()+' ft';
const num=n=>n.toLocaleString('en-US');
const list=a=>a.length<2?a.join(''):a.length>4?a.slice(0,3).join(', ')+' and '+(a.length-3)+' more':a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const plural=(n,one,many)=>n+' '+(n===1?one:many||one+'s');
const be=a=>a.length>1?'are':'is';
function context(L){
 const g=makeGrid(L),total={},seen={},name={};
 for(const it of L.items)total[it.t]=(total[it.t]||0)+1;
 for(const it of L.items){seen[it.t]=(seen[it.t]||0)+1;name[it.id]=def(it).short+(total[it.t]>1?' '+seen[it.t]:'')}
 const all=(...t)=>L.items.filter(it=>any(it,t));
 const doors=all('door'),exits=doors.filter(d=>has(d,'exit'));
 const kept=new Map;
 /** Several rules walk from the same places, so each walk is worked out once. */
 const walk=(src,W)=>{const k=W+':'+src.join();let v=kept.get(k);if(!v)kept.set(k,v=spread(g,src,W));return v};
 return{L,room:L.room,g,name,all,doors,exits,walk,entry:doors.find(d=>has(d,'entry'))||exits[0],n:a=>list(a.map(i=>name[i.id]))}
}
const bad=(msg,items,marks=[])=>({ok:false,msg,items:items.map(i=>i.id),marks});
const good=(msg,marks=[])=>({ok:true,msg,items:[],marks});
const skip=msg=>({skip:true,msg,items:[],marks:[]});

function travel(x,r,target,missing){
 const from=x.all(...r.from_tags),to=x.all(...r.to_tags),max=r.max_ft;
 if(!from.length)return skip('Nothing in the room needs this yet.');
 if(!to.length)return bad(missing,from);
 const W=5,src=to.flatMap(t=>stands(x.g,t,W));
 if(!src.length)return bad(`${x.n(to)} cannot be reached. Something is standing in front.`,to);
 const s=x.walk(src,W),late=[],marks=[];let worst=null;
 for(const it of from){
  let far=null;
  for(const side of sidesOf(it)){
   const at=stands(x.g,it,W,side);if(!at.length)continue;
   let k=at[0];for(const c of at)if(s.dist[c]<s.dist[k])k=c;
   const p=route(x.g,s,k)||{ft:Infinity,pts:[]};
   if(!far||p.ft>far.ft)far=p
  }
  if(!far)continue;
  if(!worst||far.ft>worst.ft)worst={...far,it};
  if(far.ft>max+.05){late.push({it,...far});if(far.pts.length)marks.push({k:'path',pts:far.pts,bad:true,label:ft(far.ft)})}
 }
 if(!worst)return skip('No one can stand at these pieces yet.');
 if(!late.length)return good(`Longest walk is ${ft(worst.ft)}, from ${x.name[worst.it.id]}. The limit is ${max} ft.`,[{k:'path',pts:worst.pts,label:ft(worst.ft)}]);
 const w=worst,more=late.length-1;
 return bad(w.ft===Infinity?`There is no clear way from ${x.name[w.it.id]} to ${target}.`:`${x.name[w.it.id]} is ${ft(w.ft)} from ${target}. The limit is ${max} ft.${more?` ${plural(more,'other piece')} ${more===1?'is':'are'} too far as well.`:''}`,late.map(l=>l.it),marks)
}
const CHECK={
 'eyewash-travel':(x,r)=>travel(x,r,'an eyewash','There is no eyewash in the room.'),
 'extinguisher-class-b':(x,r)=>travel(x,r,'a Class B extinguisher','Fuel gas or flammables are here, but no Class B extinguisher is.'),
 'extinguisher-class-c':(x,r)=>travel(x,r,'a Class C extinguisher','There is energized equipment but no Class C extinguisher.'),
 'extinguisher-class-a'(x,r){
  const to=x.all(...r.to_tags);if(!to.length)return bad('There is no Class A extinguisher in the room.',[]);
  const W=5,src=to.flatMap(t=>stands(x.g,t,W));if(!src.length)return bad('The extinguishers cannot be reached.',to);
  const s=x.walk(src,W);let k=-1,m=-1;for(let i=0;i<s.dist.length;i++)if(s.dist[i]!==Infinity&&s.dist[i]>m){m=s.dist[i];k=i}
  const p=route(x.g,s,k);
  return p.ft>r.max_ft+.05?bad(`The farthest spot in the room is ${ft(p.ft)} from an extinguisher. The limit is ${r.max_ft} ft.`,to,[{k:'path',pts:p.pts,bad:true,label:ft(p.ft)}]):good(`The farthest spot in the room is ${ft(p.ft)} from an extinguisher. The limit is ${r.max_ft} ft.`,[{k:'path',pts:p.pts,label:ft(p.ft)}])
 },
 'eyewash-clearance'(x,r){
  const e=x.all(...r.item_tags);if(!e.length)return skip('No eyewash to measure yet.');
  const wrong=e.filter(i=>{const h=props(i).heightIn;return h<r.flow_height_in[0]||h>r.flow_height_in[1]});
  if(wrong.length)return bad(`${x.n(wrong)} sprays at ${props(wrong[0]).heightIn} in. It has to be ${r.flow_height_in.join(' to ')} in above the floor.`,wrong);
  for(const i of e){
   const a=rect(i),k=r.side_clear_in/12,z=i.r%180?{...a,y0:a.y0-k,y1:a.y1+k}:{...a,x0:a.x0-k,x1:a.x1+k};
   const near=x.L.items.find(o=>o!==i&&solid(o)&&hits(z,rect(o)));
   if(near||!inside(z,x.room))return bad(`${x.name[i.id]} needs ${r.side_clear_in} in clear on each side.${near?` ${x.name[near.id]} is too close.`:''}`,near?[i,near]:[i],[{k:'zone',r:z,bad:true}])
  }
  return good(`Flow height and side clearance are right on ${plural(e.length,'eyewash','eyewashes')}.`)
 },
 'extinguisher-count'(x,r){
  const a=x.all(...r.count_tags),area=x.room.w*x.room.d,need=Math.max(r.min,Math.ceil(area/r.per_sq_ft)),msg=`${num(area)} sq ft calls for ${need}. You have ${a.length}.`;
  return a.length<need?bad(msg,a):good(msg)
 },
 'electrical-working-space'(x,r){
  const p=x.all(...r.item_tags);if(!p.length)return skip('No electrical panel in the room yet.');
  const own=new Set,block=new Set,marks=[];
  for(const i of p){
   const z=zone(i,r.front_depth_ft,Math.max(props(i).w,r.min_width_in/12)),b=x.L.items.filter(o=>o!==i&&(solid(o)||has(o,'storage'))&&hits(z,rect(o))),no=b.length||!inside(z,x.room);
   if(no){own.add(i);b.forEach(o=>block.add(o))}
   marks.push({k:'zone',r:z,bad:!!no,label:'3 ft clear'})
  }
  const b=[...block];
  return own.size?bad(b.length?`${x.n(b)} ${be(b)} in the 3 ft working space at ${x.n([...own])}.`:`${x.n([...own])} needs 3 ft clear in front.`,[...own,...b],marks):good(`${plural(p.length,'panel')} with ${r.front_depth_ft} ft of depth and ${r.min_width_in} in of width kept clear.`,marks)
 },
 'exit-count'(x,r){
  const shut=x.exits.filter(e=>!threshold(x.g,e,5).length),live=x.exits.filter(e=>!shut.includes(e));
  if(live.length<r.min)return bad(shut.length?`${x.n(shut)} is blocked, which leaves ${plural(live.length,'usable exit')}. The room needs ${r.min}.`:`The room has ${plural(live.length,'exit')}. It needs ${r.min}.`,shut.length?shut:live);
  let far=0,pair=live.slice(0,2);for(const a of live)for(const b of live){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>far){far=d;pair=[a,b]}}
  const half=Math.hypot(x.room.w,x.room.d)/2;
  if(far<half-.05)return bad(`The exits are ${ft(far)} apart, so one fire could block both. Half the room's diagonal (${ft(half)} here) is a common building-code yardstick.`,pair,[{k:'path',pts:pair.map(i=>[i.x,i.y]),bad:true,label:ft(far)}]);
  return good(`${plural(live.length,'exit')}, ${ft(far)} apart.`)
 },
 'exit-access-width'(x,r){
  const W=Math.ceil(r.min_width_in/12*C-EPS),src=x.exits.flatMap(e=>threshold(x.g,e,W));
  if(!src.length)return bad('No exit can be reached.',x.exits);
  const s=x.walk(src,W),stuck=x.L.items.filter(it=>def(it).people&&!sidesOf(it).some(side=>stands(x.g,it,W,side).some(c=>s.dist[c]!==Infinity)));
  const cells=(i,w)=>sidesOf(i).flatMap(side=>stands(x.g,i,w,side));
  return stuck.length?bad(`People at ${x.n(stuck)} have no ${r.min_width_in} in wide way out.`,stuck,pinches(x,stuck,w=>x.exits.flatMap(e=>threshold(x.g,e,w)),cells,W)):good(`Every place people work has a way out at least ${r.min_width_in} in wide.`)
 },
 'aisles-clear'(x,r){
  const carts=x.all('equipment:recovery-machine'),st=x.all('station:modular');
  if(!carts.length||!st.length)return skip('Add a recovery cart and a workstation to test the cart aisles.');
  const W=Math.round(r.min_width_in/12*C),src=carts.flatMap(c=>['front','back'].flatMap(s=>stands(x.g,c,W,s)));
  if(!src.length)return bad(`${x.n(carts)} cannot roll out of its spot.`,carts);
  const s=x.walk(src,W),stuck=st.filter(i=>!sidesOf(i).some(side=>stands(x.g,i,W,side).some(c=>s.dist[c]!==Infinity)));
  const cells=(i,w)=>sidesOf(i).flatMap(side=>stands(x.g,i,w,side));
  return stuck.length?bad(`A cart cannot reach ${x.n(stuck)} on a ${r.min_width_in} in aisle.`,stuck,pinches(x,stuck,w=>carts.flatMap(c=>['front','back'].flatMap(q=>stands(x.g,c,w,q))),cells,W)):good(`Carts reach every station on aisles at least ${r.min_width_in} in wide.`)
 },
 'flammable-cabinet'(x,r){
  const c=x.all(...r.item_tags);if(!c.length)return skip('No flammable cabinet in the room.');
  const over=c.filter(i=>props(i).gallons>r.max_gal_cat_1_3);
  return over.length?bad(`${x.n(over)} holds ${props(over[0]).gallons} gallons. The limit is ${r.max_gal_cat_1_3} for Category 1 to 3 liquids.`,over):good(`${plural(c.length,'cabinet')} at or under ${r.max_gal_cat_1_3} gallons.`)
 },
 'flammable-cabinets-per-area'(x,r){
  const c=x.all(...r.count_tags);if(!c.length)return skip('No flammable cabinet in the room.');
  return c.length>r.max_per_area?bad(`${c.length} cabinets share one room. Past ${r.max_per_area}, plan a rated storage room.`,c):good(`${plural(c.length,'cabinet')} in the room. The guide is ${r.max_per_area} or fewer.`)
 },
 'oxygen-fuel-separation'(x,r){
  const a=x.all(...r.a_tags),b=x.all(...r.b_tags),walls=x.all('barrier:rated').map(rect);
  if(!a.length||!b.length)return skip('Oxygen and fuel gas are not both stored here.');
  const who=new Set,marks=[];let near=Infinity,pair=null,shield=false,nearBad=Infinity;
  for(const i of a)for(const j of b){
   const d=gap(rect(i),rect(j));if(d<near)near=d;
   if(d>=r.min_ft-EPS)continue;
   if(walls.some(w=>crosses(i.x,i.y,j.x,j.y,w))){shield=true;continue}
   who.add(i);who.add(j);marks.push({k:'path',pts:[[i.x,i.y],[j.x,j.y]],bad:true,label:ft(d)});if(d<nearBad){nearBad=d;pair=[i,j]}
  }
  return who.size?bad(`${x.name[pair[0].id]} is ${ft(nearBad)} from ${x.name[pair[1].id]}. Keep them ${r.min_ft} ft apart or put a fire-rated barrier between them.`,[...who],marks):good(shield?'A fire-rated barrier separates the cylinders.':`The nearest pair is ${ft(near)} apart. The minimum is ${r.min_ft} ft.`)
 },
 'brazing-combustibles'(x,r){
  const a=x.all(...r.a_tags),b=x.all(...r.b_tags);if(!a.length)return skip('No brazing bench in the room.');if(!b.length)return good('Nothing combustible is stored in the room.');
  const who=new Set,marks=[];
  for(const i of a){if(has(i,'shielded'))continue;for(const j of b){const d=gap(rect(i),rect(j));if(d<r.min_ft-EPS){who.add(i);who.add(j);marks.push({k:'path',pts:[[i.x,i.y],[j.x,j.y]],bad:true,label:ft(d)})}}}
  return who.size?bad(`${x.n([...who])} are closer than ${r.min_ft} ft. Move the combustibles or add a flameproof shield.`,[...who],marks):good(`Combustibles are ${r.min_ft} ft away or the bench is shielded. Keep a fire watch for a full hour after brazing, as the national hot work standard asks. The legal minimum is 30 minutes. Go longer if the shop, the permit or the fire code says so.`)
 },
 'brazing-ventilation'(x,r){
  const b=x.all(...r.count_tags);if(!b.length)return skip('No brazing bench in the room.');
  const vol=x.room.w*x.room.d*x.room.h,per=vol/b.length,need=per<r.min_cu_ft_per_station||x.room.h<r.min_ceiling_ft,open=b.filter(i=>!has(i,'local-exhaust')),cfm=2000*open.length;
  const math=`${num(vol)} cu ft ÷ ${plural(b.length,'bench','benches')} = ${num(Math.round(per))} cu ft each, under a ${x.room.h} ft ceiling`;
  if(!need)return good(`${math}. Room air is enough.`);
  if(!open.length)return good(`${math}. Mechanical exhaust is required, and every bench has its own hood.`);
  return(x.room.cfm||0)>=cfm?good(`${math}. The ${num(x.room.cfm)} cfm room exhaust covers ${plural(open.length,'bench','benches')} at 2,000 cfm each.`):bad(`${math}. That calls for ${num(cfm)} cfm of exhaust, or a hood on ${x.n(open)}.`,open)
 },
 'refrigerant-recovery'(x,r){
  const a=x.all('station:modular','refrigerant:trainer'),b=x.all(...r.b_tags);if(!a.length)return skip('No refrigerant station yet.');
  if(!b.length)return bad('There is no recovery machine. Venting refrigerant is illegal.',a);
  const far=a.filter(i=>!b.some(j=>gap(rect(i),rect(j))<=r.max_ft+EPS));
  return far.length?bad(`${x.n(far)} ${be(far)} more than ${r.max_ft} ft from a recovery machine.`,far):good(`Every refrigerant station is within ${r.max_ft} ft of a recovery machine.`)
 },
 'student-supervision'(x){
  const t=x.all('instructor'),a=x.all('station:modular','hot-work:brazing');if(!a.length)return skip('Add stations first.');if(!t.length)return bad('There is no instructor station to supervise from.',[]);
  const tall=x.L.items.filter(i=>solid(i)&&props(i).h>=5),marks=[];
  const hid=a.filter(i=>t.every(k=>tall.some(o=>o!==i&&o!==k&&crosses(k.x,k.y,i.x,i.y,rect(o)))));
  for(const i of hid)marks.push({k:'path',pts:[[t[0].x,t[0].y],[i.x,i.y]],bad:true,label:'no sightline'});
  return hid.length?bad(`From the instructor station you cannot see ${x.n(hid)}.`,hid,marks):good('The instructor station has a clear sightline to every station and brazing bench.')
 },
 'station-shutoffs'(x,r){
  const a=x.all(...r.a_tags),b=x.L.items.filter(i=>i.t==='shutoff');if(!a.length)return skip('Add a workstation first.');
  const far=a.filter(i=>!has(i,'control:emergency-shutoff')&&!b.some(j=>gap(rect(i),rect(j))<=r.max_ft+EPS));
  return far.length?bad(`${x.n(far)} ${far.length>1?'have':'has'} no shut-off within ${r.max_ft} ft.`,far):good('Every station can cut its own gas and power.')
 },
 'occupancy'(x,r){const n=x.all(...r.count_tags).length;return n?good(`${plural(n,'station')} × ${r.students_per_station} students = ${n*r.students_per_station}.`):skip('Add a workstation first.')},
 'route-width'(x,r){
  if(!x.entry)return bad('There is no entrance.',[]);
  const W=6,src=threshold(x.g,x.entry,W);if(!src.length)return bad(`The way in at ${x.name[x.entry.id]} is under 36 in wide.`,[x.entry]);
  const s=x.walk(src,W),to=x.all(...r.to_tags).filter(i=>i!==x.entry&&(i.t!=='station'||has(i,'station:accessible'))),stuck=[],marks=[];
  for(const i of to){
   let k;for(const c of has(i,'door')?threshold(x.g,i,W):stands(x.g,i,W))if(s.dist[c]!==Infinity&&(k===undefined||s.dist[c]<s.dist[k]))k=c;
   if(k===undefined)stuck.push(i);else if(has(i,'station:accessible'))marks.push({k:'path',pts:route(x.g,s,k).pts,label:'36 in route'})
  }
  if(stuck.length)marks.unshift(...pinches(x,stuck,w=>threshold(x.g,x.entry,w),(i,w)=>has(i,'door')?threshold(x.g,i,w):stands(x.g,i,w),W));
  return stuck.length?bad(`There is no 36 in route from the entrance to ${x.n(stuck)}.`,stuck,marks):good(`A 36 in route runs from the entrance to ${to.length===1?'the one place that needs it':`all ${to.length} places that need one`}.`,marks)
 },
 'passing-space'(x,r){
  const t=x.all('station:accessible','emergency:eyewash');if(!x.entry||!t.length)return skip('Add an accessible station first.');
  const src=threshold(x.g,x.entry,6);if(!src.length)return skip('The entrance is blocked.');
  const s=x.walk(src,6);let m=0,cut=0;for(const i of t){let k=Infinity;for(const c of stands(x.g,i,6))k=Math.min(k,s.dist[c]);if(k!==Infinity)m=Math.max(m,k/C);else cut++}
  if(cut&&m<=r.every_ft)return skip('This cannot be measured until there is a 36 in route to every accessible station and eyewash.');
  return m>r.every_ft?bad(`The longest accessible route is ${ft(m)}. Add a 60 in passing space every ${r.every_ft} ft.`,t):good(`The longest accessible route is about ${Math.round(m)} ft. Under ${r.every_ft} ft, no passing space is needed.`)
 },
 'turning-space'(x,r){
  const t=x.all(...r.at_tags);if(!t.length)return skip('Add an accessible station or an eyewash first.');
  const R=r.circle_diameter_in/24,walls=x.L.items.filter(solid).map(rect),no=[],marks=[];
  for(const i of t){
   const p=props(i),[fx,fy]=FACE[i.r];let found=null;
   for(let out=R;out<=R+2&&!found;out+=.25)for(let s=0;s<=p.w/2+1.5&&!found;s+=.25)for(const q of s?[s,-s]:[0]){
    const cx=i.x+fx*(p.d/2+out)+(fy?q:0),cy=i.y+fy*(p.d/2+out)+(fx?q:0);
    if(cx<R-EPS||cy<R-EPS||cx>x.room.w-R+EPS||cy>x.room.d-R+EPS)continue;
    if(walls.every(w=>Math.hypot(Math.max(w.x0-cx,0,cx-w.x1),Math.max(w.y0-cy,0,cy-w.y1))>=R-EPS)){found=[cx,cy];break}
   }
   if(!found)no.push(i);
   marks.push({k:'circle',c:found||[i.x+fx*(p.d/2+R),i.y+fy*(p.d/2+R)],r:R,bad:!found,label:'60 in'})
  }
  return no.length?bad(`A wheelchair cannot turn around at ${x.n(no)}. It needs a 60 in circle.`,no,marks):good(`A 60 in turning circle fits at ${t.length===1?'the one place that needs it':`all ${t.length} places that need one`}.`,marks)
 },
 'clear-floor-space'(x,r){
  const t=x.all(...r.item_tags).filter(i=>i.t!=='station'||has(i,'station:accessible'));if(!t.length)return skip('Nothing to approach yet.');
  const blocks=x.L.items.filter(solid),no=[],marks=[];
  for(const i of t){
   const p=props(i);let found=null;
   for(const [dep,wid] of [[4,2.5],[2.5,4]])for(let s=0;s<=Math.max(0,p.w/2-.5)&&!found;s+=.5)for(const q of s?[s,-s]:[0]){const z=zone(i,dep,wid,q);if(inside(z,x.room)&&!blocks.some(b=>b!==i&&hits(z,rect(b)))){found=z;break}}
   if(!found)no.push(i);
   marks.push({k:'zone',r:found||zone(i,4,2.5),bad:!found,label:'30 × 48 in'})
  }
  return no.length?bad(`${x.n(no)} ${no.length>1?'have':'has'} no 30 × 48 in clear floor space in front.`,no,marks):good(`Clear floor space fits at all ${t.length} places that need it.`,marks)
 },
 'door-width'(x,r){
  const no=x.doors.filter(d=>props(d).clearIn<r.clear_width_in);if(!x.doors.length)return bad('The room has no door.',[]);
  return no.length?bad(`${x.n(no)} opens to ${props(no[0]).clearIn} in. The minimum is ${r.clear_width_in} in.`,no):good(`Every door opens to at least ${r.clear_width_in} in.`)
 },
 'reach-range'(x,r){
  const t=x.all('control:emergency-shutoff').filter(i=>i.t==='shutoff'||has(i,'station:accessible'));if(!t.length)return skip('No wall shut-off or accessible station to measure yet.');
  const h=i=>props(i).controlIn,no=t.filter(i=>h(i)<r.range_in[0]||h(i)>r.range_in[1]);
  return no.length?bad(`The shut-off at ${x.n(no)} is ${h(no[0])} in high. It has to be ${r.range_in.join(' to ')} in.`,no):good(`Shut-offs sit between ${r.range_in.join(' and ')} in.`)
 },
 'work-surface'(x,r){
  const t=x.all(...r.item_tags);if(!t.length)return skip('No accessible station yet.');
  const no=t.filter(i=>{const p=props(i);return p.heightIn<r.range_in[0]||p.heightIn>r.range_in[1]||p.kneeIn<r.knee.height_in});
  return no.length?bad(`${x.n(no)} has no knee space. A seated student needs ${r.knee.height_in} in of height underneath.`,no):good(`Accessible benches sit within ${r.range_in.join(' to ')} in, with knee space underneath.`)
 },
 'accessible-share'(x,r){
  const all=x.all(...r.of_tags),a=x.all(...r.count_tags);if(!all.length)return skip('Add a workstation first.');
  const need=Math.max(r.min,Math.ceil(all.length*r.min_percent/100));
  return a.length<need?bad(`${plural(all.length,'station')}, and ${a.length||'none'} accessible. At least ${need} has to be.`,all):good(`${a.length} of ${all.length} stations ${be(a)} accessible. The minimum is ${need}.`)
 },
 'alarms-visible'(x,r){
  const a=x.all('alarm'),v=x.all(...r.count_tags);
  return v.length>=r.min?good(`${plural(v.length,'alarm')} with a strobe and a horn.`):bad(a.length?`${x.n(a)} ${a.length>1?"have":"has"} a horn but no strobe. A Deaf student will not hear a horn.`:'There is no alarm in the room.',a)
 },
 'accessible-eyewash'(x){
  const e=x.all('emergency:eyewash');if(!e.length)return skip('No eyewash yet.');
  return e.some(i=>has(i,'eyewash:ada'))?good('At least one eyewash is an accessible model.'):bad('None of the eyewashes is an accessible model.',e)
 }
};
const JUDGE={
 'route-turn':'Find any bench end less than 48 in wide that a person has to wheel around. The approach should be 42 in wide and the turn 48 in, unless the turn itself is 60 in.',
 'staff-work-areas':'Staff-only spots, such as the tool crib, need a way in and out. What would you change if the instructor used a wheelchair?'
};
function overlaps(x){
 const s=x.L.items.filter(solid),who=new Set,marks=[];
 for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++){
  const a=rect(s[i]),b=rect(s[j]);
  if(hits(a,b)){who.add(s[i]);who.add(s[j]);marks.push({k:'zone',r:{x0:Math.max(a.x0,b.x0),y0:Math.max(a.y0,b.y0),x1:Math.min(a.x1,b.x1),y1:Math.min(a.y1,b.y1)},bad:true})}
 }
 if(who.size)return bad(`${x.n([...who])} are in the same place.`,[...who],marks);
 const out=x.L.items.filter(i=>!inside(rect(i),x.room));
 return out.length?bad(`${x.n(out)} ${out.length>1?'stick':'sticks'} out of the room.`,out):null
}
const STATUS={fail:'fail',warn:'warn',info:'note'};
/** Run every rule in the chosen packs, then count the goals. */
function check(L,packs,goals=[]){
 const x=context(L),results=[],o=overlaps(x);
 if(o)results.push({id:'overlap',pack:'layout',title:'Pieces overlap',status:'fail',why:'Two things cannot stand in the same place.',...o});
 for(const p of packs)for(const r of p.rules){
  const base={id:r.id,pack:p.pack,title:r.title,why:r.why,rule:r};
  if(JUDGE[r.id]){results.push({...base,status:'judge',msg:JUDGE[r.id],items:[],marks:[]});continue}
  if(!CHECK[r.id])continue;
  const v=CHECK[r.id](x,r);
  results.push({...base,status:v.skip?'na':v.ok?'pass':STATUS[r.severity],msg:v.msg,items:v.items,marks:v.marks})
 }
 const met=goals.map(g=>{const n=L.items.filter(i=>(!g.t||i.t===g.t)&&(!g.tag||has(i,g.tag))).length;return{...g,have:n,ok:n>=g.min}});
 const c=s=>results.filter(r=>r.status===s).length;
 return{results,goals:met,names:x.name,counts:{pass:c('pass'),fail:c('fail'),warn:c('warn'),note:c('note'),na:c('na'),judge:c('judge')},done:!c('fail')&&!c('warn')&&!c('note')&&met.every(g=>g.ok)}
}
return{setCatalog,def,choices,props,tags,has,size,rect,hits,gap,settle,zone,check,context,solid,inside,sidesOf,makeGrid,stands,threshold,spread,route,crosses,FACE,C,handled:[...Object.keys(CHECK),...Object.keys(JUDGE)]}
});
