/* Lab Design Studio: what the teacher can see. Straight lines from the eye over every piece at its real height. People are not counted as blocking the view. */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make(require('./engine.js'));else root.StudioSight=make(root.StudioEngine)})(typeof self!=='undefined'?self:this,function(E){
'use strict';
/** The first piece that hides a point from the eye, or null. Heights in feet. */
function hidden(list,[ex,ey,eh],[px,py,ph]){
 const dx=px-ex,dy=py-ey;
 for(const q of list){let a=0,b=1;const r=q.r;let hit=true;
  for(const [p,s] of [[-dx,ex-r.x0],[dx,r.x1-ex],[-dy,ey-r.y0],[dy,r.y1-ey]]){if(Math.abs(p)<1e-9){if(s<0){hit=false;break}continue}const t=s/p;if(p<0)a=Math.max(a,t);else b=Math.min(b,t);if(a>=b){hit=false;break}}
  // The line falls or climbs steadily, so its lowest point over the piece is at one end.
  if(hit&&b<.999&&Math.min(eh+(ph-eh)*a,eh+(ph-eh)*b)<q.h-.02)return q.it}
 return null}
const tall=L=>L.items.filter(it=>E.solid(it)).map(it=>({it,r:E.rect(it),h:E.props(it).h}));
/** One cell for each foot of floor: 1 seen, 0 hidden, 2 under a piece. `at` is how high above the floor to look. */
function field(L,eye,at=3){
 const w=Math.ceil(L.room.w),d=Math.ceil(L.room.d),list=tall(L),out=new Uint8Array(w*d);let seen=0,all=0;
 for(let j=0;j<d;j++)for(let i=0;i<w;i++){const p=[i+.5,j+.5];if(list.some(q=>E.inside?p[0]>q.r.x0&&p[0]<q.r.x1&&p[1]>q.r.y0&&p[1]<q.r.y1:false)){out[j*w+i]=2;continue}all++;if(!hidden(list,eye,[...p,at])){out[j*w+i]=1;seen++}}
 return{w,d,cells:out,share:all?seen/all:1}}
/** Which of these spots the eye can see, and what hides the rest. */
const check=(L,eye,spots,at=3)=>{const list=tall(L);return spots.map(p=>hidden(list,eye,[p[0],p[1],at]))};
return{hidden,field,check,tall}});
