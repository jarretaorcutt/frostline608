/* Inside the gold mine, part 6: the machines. A loader with its bucket toward the face, a low truck, a pickup and a drill rig with two booms.
   Every one is built around its own middle, on the road, pointing toward -z. t2 is an older diesel, t4 has a filter in the exhaust, bev runs on a battery. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside;if(!T||!In||!In.parts)return;
const M=In.mine||(In.mine={zones:{}}),PI=Math.PI,write=In.write,boxes=new Map(),slab=(k,m,w,h,d,x,y,z,rot)=>{const q=[w,h,d].join();if(!boxes.has(q))boxes.set(q,new T.BoxGeometry(w,h,d));return k.add(boxes.get(q),m,x,y,z,rot)};
const DUST=[.7,.35,.35,1.1],YEL=['paint',{color:'#cf9820',rough:.55,coat:undefined,dirt:DUST}],WHITE=['paint',{color:'#c9ccc6',rough:.5,coat:undefined,dirt:DUST}],BLUE=['paint',{color:'#2c6a9c',rough:.5,coat:undefined,dirt:DUST}],ORANGE=['paint',{color:'#c6591d',rough:.55,coat:undefined,dirt:DUST}],DARK=['castIron',{color:'#3a3a38',dirt:[.6,0,.3,1]}],WORN=['steel',{color:'#8a8882',rough:.46,metal:.85}],TIRE=['rubber',{color:'#23211f',rough:.95,dirt:[.7,0,.6,1.2]}],ROD=['chrome',{}],LENS=['plastic',{color:'#fff',rough:.4,glow:'#f3f7ff',emissiveIntensity:9}],RED=['plastic',{color:'#400',rough:.4,glow:'#ff3b22',emissiveIntensity:2.6}];
M.LENS=LENS;
/** A mine tire: smooth and thick, because sharp rock eats tread. */
function wheel(k,x,z,r,w,paint){
 k.lathe(TIRE,[[r*.56,w/2],[r*.86,w/2,.12],[r,w*.36,.12],[r,-w*.36,.12],[r*.86,-w/2,.12],[r*.56,-w/2]],x,r,z,{axis:'x',seg:30});for(let i=0;i<18;i++){const a=i/18*2*PI;slab(k,TIRE,w*.92,.09,.26,x,r+Math.cos(a)*(r-.01),z+Math.sin(a)*(r-.01),[a,0,.0])}
 const s=Math.sign(x)||1;k.lathe(paint,[[0,.1],[r*.2,.1,.03],[r*.24,-.04],[r*.5,-.12,.04],[r*.57,.1,.03],[r*.57,-.3]],x+s*w*.42,r,z,{axis:s>0?'x':'-x',seg:26});for(let i=0;i<8;i++){const a=i/8*2*PI;k.cyl(DARK,.05,.12,x+s*(w*.42+.04),r+Math.cos(a)*r*.34,z+Math.sin(a)*r*.34,{axis:'x',seg:6})}}
const lights=(k,list)=>{for(const [x,y,z,ry] of list){const q=k.at(x,y,z,[0,ry||0,0]);slab(q,DARK,.52,.36,.24,0,0,.06);const l=slab(q,LENS,.42,.26,.03,0,0,-.075);l.castShadow=false}};
const ram=(k,a,b,r=.13)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),m=p.clone().lerp(q,.52);k.tube(YEL,[a,m.toArray()],r,{seg:10});k.tube(ROD,[m.toArray(),b],r*.6,{seg:10})};
/** Side view shapes are drawn as [forward, up] and pushed out sideways. */
const side=(k,m,pts,wide,x,o={})=>k.plate(m,pts,wide,x,0,0,{rot:[0,PI/2,0],bevel:.05,segs:1,...o});

function loader(z,k,kind){
 const R=2.2,body=kind==='bev'?WHITE:YEL,trim=kind==='bev'?BLUE:DARK;
 for(const s of [-1,1]){wheel(k,s*2.78,-6.1,R,1.5,body);wheel(k,s*2.78,4.2,R,1.5,body)}
 // Back half: frame, hood, a heavy tail with the radiator in it.
 side(k,body,[[1.6,1.5],[1.2,4.3,.2],[-1.6,4.75,.2],[-11.4,5.1,.4],[-12.7,4.5,.4],[-12.9,2.2,.3],[-11.6,1.4,.3],[-7,1.2],[-1,1.2]],3.9,0);for(const s of [-1,1]){side(k,body,[[-1.2,4.4],[-1.6,5.1,.2],[-6.9,5.1,.3],[-7.3,4.2]],1.5,s*2.75);side(k,body,[[-7.6,1.6],[-7.3,4.9,.3],[-12.4,4.7,.5],[-12.8,2.1,.4],[-11.4,1.3,.3]],1.35,s*2.68)}
 slab(k,DARK,4.7,2.1,.12,0,3.3,12.86);for(let i=0;i<8;i++)slab(k,trim,4.5,.07,.1,0,2.5+i*.24,12.95);
 for(let i=0;i<4;i++)slab(k,DARK,2.6,.05,.9,0,5.16,3.4+i*1.5);for(const s of [-1,1])for(let i=0;i<7;i++)slab(k,DARK,.04,.08,2.2,s*3.37,2.6+i*.22,10);
 // The front frame, the hinge in the middle, and the two rams that steer it.
 side(k,body,[[2.4,1.3],[2.2,3.9,.2],[4.2,5.2,.3],[7.6,3.9,.4],[8.2,1.8,.3],[7.4,1.1]],3,0);k.cyl(DARK,.42,3.4,0,2.7,-1.9,{bevel:.05});for(const s of [-1,1])ram(k,[s*1.35,2.4,.4],[s*1.2,2.4,-3.5],.15);
 // Lift arms and the bucket, carried low.
 for(const s of [-1,1])side(k,body,[[4.1,5.1,.3],[4.6,5.5,.2],[8.7,3.5,.4],[9.9,1.9,.3],[9.4,1.3,.2],[7.9,2.5,.4]],.42,s*1.15);side(k,body,[[5.2,3.9,.2],[5.7,4.6,.3],[8.3,4.4,.3],[8.4,3.7,.2],[7,3.3,.2]],.4,0);ram(k,[0,3.2,-3],[0,4.2,-5.6],.24);ram(k,[0,4.2,-8.2],[0,3.4,-9.6],.12);
 for(const s of [-1,1])side(k,WORN,[[9.3,.5,.2],[9.2,3.9,.3],[10.3,4.7,.2],[11.6,3,.3],[13.3,.35],[12.9,.22]],.16,s*3.42);
 side(k,WORN,[[9.35,1.2],[9.2,3.6,.3],[9.7,4.75,.2],[10.2,4.75],[9.6,3.6,.3],[9.7,1.5,.5],[10.5,.72,.3],[13.4,.42],[13.4,.26],[10.2,.36,.4]],6.86,0);slab(k,DARK,6.9,.12,.5,0,.34,-13.2);
 // The seat faces sideways under a steel roof, so the driver can look both ways.
 slab(k,DARK,2.5,.14,3.5,-1.9,3.35,-.35);k.box(DARK,1.1,.26,1.2,-2,3.7,-.3,{r:.08});k.box(DARK,.24,1.5,1.2,-1.35,4.4,-.3,{r:.08});for(const [a,b] of [[-3.1,-2],[-3.1,1.3],[-.75,-2],[-.75,1.3]])slab(k,body,.2,3.7,.2,a,5.1,b);k.box(body,2.75,.24,3.8,-1.92,7,-.35,{r:.06,s:1});slab(k,body,.1,1.2,3.3,-3.12,3.9,-.35);for(const s of [-1,1])k.wire(DARK,[[-2.6,4.2,-.3+s*.5],[-2.62,4.75,-.3+s*.5]],.05,{seg:5});
 lights(k,[[-2.7,6.7,-2.3],[-1.1,6.7,-2.3],[2.4,5.3,-4.1],[-2.4,5.3,-4.1],[-2.1,5.45,12.9,PI],[2.1,5.45,12.9,PI]]);for(const s of [-1,1])slab(k,RED,.4,.2,.05,s*2.4,3.9,12.95);
 k.cyl(DARK,.14,.12,1.6,5.35,1.8);k.cyl(['plastic',{color:'#a50',rough:.3,glow:'#ff9a1f',emissiveIntensity:3}],.15,.28,1.6,5.52,1.8);
 // What drives it. Its own group, so it can be pointed at.
 const g=new T.Group();k.group.add(g);const e=Rig.kit(g);
 if(kind==='bev'){e.box(BLUE,3.7,1.05,6.4,0,5.45,7.2,{r:.1,s:1});for(let i=0;i<5;i++)slab(e,DARK,3.74,.07,.1,0,5.5,4.6+i*1.3);e.box(BLUE,.22,1.7,3.6,-3.42,3.5,8.2,{r:.05,s:1});z.sign(3,1.2,-3.56,3.6,8.2,(c,w,h)=>{c.fillStyle='#2c6a9c';c.fillRect(0,0,w,h);write(c,'BATTERY',w/2,h*.34,h*.36,'#fff',{at:.5,max:w*.9,weight:850});write(c,'NO EXHAUST',w/2,h*.74,h*.24,'#d7ecff',{at:.5,max:w*.9})},{rot:[0,-PI/2,0],to:e,px:90})}
 else if(kind==='t4'){k.cyl(WORN,.62,3.6,1.1,5.75,7.6,{axis:'z',bevel:.1});for(const q of [6.3,7.6,8.9])k.cyl(DARK,.67,.12,1.1,5.75,q,{axis:'z'});k.tube(WORN,[[1.1,5.75,9.4],[1.1,5.75,10.4],[1.7,5.5,11.2]],.24);e.box(WORN,.2,1.7,3.6,-3.42,3.5,8.2,{r:.05,s:1});z.sign(3,1.2,-3.54,3.6,8.2,(c,w,h)=>{c.fillStyle='#e7e5da';c.fillRect(0,0,w,h);write(c,'EXHAUST FILTER',w/2,h*.36,h*.3,'#1d5b36',{at:.5,max:w*.9,weight:850});write(c,'IN THE EXHAUST LINE',w/2,h*.72,h*.2,'#33413a',{at:.5,max:w*.9})},{rot:[0,-PI/2,0],to:e,px:90})}
 else{k.tube(['castIron',{color:'#4a2f22',rough:.9}],[[1.2,5,7],[1.2,5.9,7],[1.2,5.9,10.2],[1.8,5.6,11.4]],.24,{bend:.5});e.box(body,.2,1.7,3.6,-3.42,3.5,8.2,{r:.05,s:1});z.sign(3,1.2,-3.54,3.6,8.2,(c,w,h)=>{c.fillStyle='#cf9820';c.fillRect(0,0,w,h);write(c,'DIESEL',w/2,h*.36,h*.4,'#1d1b17',{at:.5,max:w*.9,weight:850});write(c,'NO FILTER',w/2,h*.76,h*.22,'#3a2f16',{at:.5,max:w*.9})},{rot:[0,-PI/2,0],to:e,px:90})}
 return{engine:g,pipe:kind==='bev'?null:[1.8,5.5,11.5]}}

function truck(z,k,kind){
 const body=kind==='bev'?WHITE:YEL,R=2.35;for(const s of [-1,1]){wheel(k,s*2.9,-7.4,R,1.6,body);wheel(k,s*2.9,6.6,R,1.6,body)}
 side(k,body,[[1.6,1.6],[1.4,4.6,.3],[3.2,5.4,.3],[11.6,5.2,.4],[12.8,4.2,.4],[12.8,1.9,.4],[11.6,1.3,.3]],4.2,0);for(const s of [-1,1])side(k,body,[[4.6,4.9],[5,5.4,.2],[10,5.4,.3],[10.5,4.4]],1.6,s*2.85);
 slab(k,DARK,4.3,1.9,.1,0,3.2,-12.85);for(let i=0;i<7;i++)slab(k,body,4.1,.07,.1,0,2.5+i*.24,-12.93);
 k.box(DARK,2.4,2.2,2.6,-1.9,6.1,-4.2,{r:.1,s:1});k.box(body,2.7,.2,3.1,-1.9,7.35,-4.2,{r:.06,s:1});k.box(['smoked',{clear:undefined,color:'#1a2229',rough:.08}],2.46,1.3,2.66,-1.9,6.3,-4.2,{r:.05,s:1});
 k.cyl(DARK,.45,3,0,2.6,-.6,{bevel:.05});side(k,DARK,[[0,1.6],[0,2.7],[-12.2,2.7],[-12.2,1.6]],2.6,0);
 for(const s of [-1,1])side(k,WORN,[[1.1,3.4],[1.3,6.7,.3],[-11.2,6.9,.4],[-13.4,5.4,.3],[-9.6,2.9,.5]],.18,s*3.55);side(k,WORN,[[1.1,3.4],[1.3,6.6],[1.1,6.6],[.7,3.6],[-9.6,3.1,.5],[-13.4,5.6],[-13.4,5.3],[-9.6,2.8,.5]],7.1,0);
 const heap=new T.IcosahedronGeometry(1,3),p=heap.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),q=p.getZ(i),n=.82+.4*(M.facet?M.facet(x*2.1+4,y*2.1,q*2.6):.5);p.setXYZ(i,x*n,y*n,q*n)}heap.computeVertexNormals();k.add(heap,['rock',{color:'#4c463f'}],0,5.4,4.6).scale.set(3.4,2.1,5.6);
 lights(k,[[-2.6,4.9,-12.95],[2.6,4.9,-12.95],[-2.4,4.4,13,PI],[2.4,4.4,13,PI]])}

function pickup(z,k){
 for(const s of [-1,1]){wheel(k,s*2.6,-5.2,1.3,.8,WHITE);wheel(k,s*2.6,5,1.3,.8,WHITE)}side(k,WHITE,[[9,1.5,.2],[9,3.2,.4],[4.6,3.8,.5],[3,5.9,.6],[-1.4,6.1,.4],[-2,3.9,.2],[-9,3.9,.2],[-9,1.5,.2]],5.4,0);side(k,['smoked',{clear:undefined,color:'#1a2229',rough:.08}],[[4,4],[2.8,5.7,.4],[-1,5.8,.2],[-1.3,4]],5.46,0);
 // Parked, so its lamps are off and a wedge sits against each side of a wheel.
 slab(k,['smoked',{clear:undefined,color:'#10171c',rough:.06}],4.7,2.15,.04,0,4.9,-3.87,[.651,0,0]);slab(k,DARK,3.1,.62,.06,0,2.72,-9.04);k.box(DARK,5.6,.55,.42,0,1.62,-9.12,{r:.06,s:1});k.box(DARK,5.6,.45,.36,0,1.7,9.1,{r:.06,s:1});k.box(['plastic',{color:'#e08a1c',rough:.3}],1.3,.26,.4,0,6.24,-.6,{r:.08,s:1});
 for(const s of [-1,1]){k.box(DARK,.22,.6,.42,s*3,4.35,-3.5,{r:.05,s:1});slab(k,YEL,.03,.3,15.6,s*2.76,3,0);slab(k,DARK,.02,2.2,.05,s*2.755,2.95,-3.3);slab(k,DARK,.02,2.2,.05,s*2.755,2.95,1.35)}
 for(const s of [-1,1]){slab(k,['plastic',{color:'#dfe6ea',rough:.2}],.62,.42,.06,s*2.1,2.8,-9.05);slab(k,['plastic',{color:'#8c1812',rough:.35}],.3,.7,.06,s*2.45,3.2,9.04)}for(const q of [3.45,6.55])k.box(YEL,.7,.62,.62,2.62,.26,q,{r:.05,rot:[q>5?.5:-.5,0,0]});
 k.tube(DARK,[[0,3.9,2.6],[0,9,2.6]],.03);slab(k,ORANGE,.9,.6,.03,.45,8.6,2.6)}

function jumbo(z,k){
 for(const s of [-1,1]){wheel(k,s*2.4,-3,1.9,1.2,ORANGE);wheel(k,s*2.4,6.4,1.9,1.2,ORANGE)}
 side(k,ORANGE,[[4.6,1.4],[4.4,3.2,.2],[1,3.6,.3],[-9.4,4.9,.3],[-10.6,4.2,.3],[-10.6,1.8,.3],[-9,1.2]],4.4,0);slab(k,DARK,4.2,1.8,.1,0,3.2,10.66);
 for(const [a,b] of [[-2.1,-2],[2.1,-2],[-2.1,1.6],[2.1,1.6]])slab(k,ORANGE,.24,4.2,.24,a,5.4,b);k.box(ORANGE,5,.24,4.6,0,7.5,-.2,{r:.06,s:1});k.box(DARK,1.3,.3,1.2,0,3.9,.6,{r:.08});
 // Two booms, each with a long feed that slides a drill toward the rock.
 for(const s of [-1,1]){const y=s*.25;k.tube(ORANGE,[[s*1.1,3.4,-4.4],[s*1.7,5.2+y,-9.4]],.34,{seg:12});ram(k,[s*1.1,2.3,-4.6],[s*1.6,4.4+y,-7.6],.16);k.box(DARK,.9,.9,1.1,s*1.75,5.4+y,-9.7,{r:.1});
  const f=k.at(s*2.05,6+y,-9.2,[.02,s*-.03,0]);f.box(['aluminum',{color:'#9b9d9a'}],.5,.42,13,0,0,0,{r:.04,s:1});for(const e of [-1,1])slab(f,WORN,.07,.12,13,e*.2,.26,0);f.box(ORANGE,.62,.6,2.3,0,.56,3.4,{r:.08});f.cyl(WORN,.075,9.6,0,.62,-2.4,{axis:'z',seg:10});f.box(DARK,.7,.6,.3,0,.4,-6.4,{r:.05});for(let i=0;i<3;i++)f.wire('rubber',[[.3,.6,4.4],[.7+i*.1,-.3,5.4],[.2,-1.4,3.4+i*.2],[-s*.6,-2.4,2]],.07,{seg:6})}
 lights(k,[[-1.8,7.8,-2.5],[1.8,7.8,-2.5],[-1.9,5.3,10.6,PI],[1.9,5.3,10.6,PI]])}
Object.assign(M,{loader,truck,pickup,jumbo,slab,wheel});
})();
