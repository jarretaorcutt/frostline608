/* Rig gear: the recovery and evacuation cart, built piece by piece in inches.
   Each one is a group in feet. Live things take g.userData.set({...}); leave out what does not change.
   g.userData.ports holds the place each hose lands, and g.userData.ways the way it points, both in the machine's own space.

   cylinder({cut:true,size:50})  recovery cylinder. set({fill:.6,temp:77,limit:.8,liquid:0..1,vapor:0..1,tag:'R-410A'})
                                 fill is the share of the inside that is liquid at 77 °F. Warm it and the liquid swells, so the level climbs, as in a real one.
                                 set gives back {share,full}: the share it takes up at this temperature. Part names: tankLiquid, tankVapor, dipTube, tankBody.
   scale()                       refrigerant scale with a handset. set({lb:12.5,unit:'lb'|'oz'|'lboz',note:'NET'}). ports.pad is the middle of the platform.
   machine()                     recovery machine. set({low,high,on,input:'closed'|'recover'|'purge',output:0..1,trip:false}). Pressures in psig, vacuum as minus inches of mercury.
                                 open(true) turns its covers to glass. Part names: recInput, recOutput, recPower, recReset, recLow, recHigh, recPanel, recInside.
   pump()                        two-stage vacuum pump. set({on,oil:0 clear..1 milky,level:.5,ballast:0..1,valve:0..1})
   micron()                      digital vacuum gauge. set({microns:480,trend:'down'|'up'|'hold',note:'10:00'})
   coreTool()                    valve core removal tool; it screws onto a port at its origin and points along +z. set({valve:0..1,rod:0..1,core:true})
   nitrogen({gas:'nitrogen'})    high pressure cylinder and regulator. set({tank:2000,out:150,valve:0..1,screw:0..1}). gas:'oxygen' is the wrong one. relief:true puts a relief valve between the regulator and the hose, relief:0..1 opens it. bleed:true adds a bleed valve on the hose side, set({bleed:0..1}).
   line(a,b,{color,bore})        a hose. reach(a,b,{wa,wb}) moves its ends; flow({on,q,temp,speed,back}) turns it to glass with refrigerant running inside.
   machine({cord}) and pump({cord}) take the way of the power cord over the floor, in inches from where it leaves the machine, so a page can plug it in somewhere.
   machine and pump also have g.userData.tick(dt,time): call it every frame to run the fan, the oil and the shake. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,mix,clamp}=Rig,G=Rig.Gear||(Rig.Gear={}),H=G.bits||(G.bits={}),P=Rig.prints||(Rig.prints={});
const YEL=['paint',{color:'#f3ac05',rough:.36,coat:[.45,.24]}],BLK=['plastic',{color:'#1b1e21',rough:.5}],PANEL=['plastic',{color:'#15181b',rough:.58}],RUB=['rubber',{color:'#17191c'}],BLUE='#1f62c9',RED='#cf2a24',STL=['steel',{streak:[0,0,0,0],rough:.3}];
const SANS='Inter,Arial,sans-serif',font=(g,px,w=700)=>{g.font=`${w} ${px}px ${SANS}`},cache=new Map(),once=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)};

/* ---------- shapes the kit does not have ---------- */
/** Make a geometry from plain lists, with every face turned the way its normals point. */
function solid(pos,nor,uv,idx){
 for(let i=0;i<idx.length;i+=3){const [a,b,c]=[idx[i]*3,idx[i+1]*3,idx[i+2]*3],ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],
  d=(uy*vz-uz*vy)*(nor[a]+nor[b]+nor[c])+(uz*vx-ux*vz)*(nor[a+1]+nor[b+1]+nor[c+1])+(ux*vy-uy*vx)*(nor[a+2]+nor[b+2]+nor[c+2]);if(d<0){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
/** Spin a line around y like form.lathe, but keep curves smooth. Corners sharper than `crease` degrees stay sharp. Points are [radius,height], top first. */
function spin(pts,o={}){
 const {seg=48,from=0,arc=PI*2,crease=32}=o,D=[],S=[],lim=Math.cos(crease*PI/180);
 pts=pts.filter((p,i)=>!i||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>1e-5);   // The same point twice has no direction, and a shape with no direction cannot be lit.
 for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1],l=Math.hypot(c-a,d-b)||1e-9;D.push([-(d-b)/l,(c-a)/l])}
 pts.forEach(([x,y],i)=>{const a=D[i-1],b=D[i];if(a&&b&&a[0]*b[0]+a[1]*b[1]>lim){const l=Math.hypot(a[0]+b[0],a[1]+b[1]);S.push([x,y,(a[0]+b[0])/l,(a[1]+b[1])/l,1])}else{if(a)S.push([x,y,...a,b?0:1]);if(b)S.push([x,y,...b,1])}});
 const pos=[],nor=[],uv=[],idx=[],m=S.length,n=Math.max(3,Math.round(seg*arc/(PI*2)));
 for(let j=0;j<=n;j++){const f=from+arc*j/n,s=Math.sin(f),c=Math.cos(f);S.forEach(([x,y,p,q],i)=>{pos.push(x*s,y,x*c);nor.push(p*s,q,p*c);uv.push(j/n,1-i/(m-1))})}
 for(let j=0;j<n;j++)for(let i=0;i<m-1;i++){if(!S[i][4])continue;const a=j*m+i,b=a+m;if(S[i][0]>1e-6)idx.push(a,a+1,b);if(S[i+1][0]>1e-6)idx.push(b,a+1,b+1)}
 return solid(pos,nor,uv,idx)}
/** Wrap a flat piece around y at radius R. Its x becomes distance along the curve. It is cut into upright strips first, so the curve stays round. */
function bend(geo,R,step=.5){
 const p=geo.attributes.position.array,q=geo.attributes.normal.array,t=geo.attributes.uv.array,I=geo.index.array,pos=[],nor=[],uv=[],idx=[],seen=new Map();
 const at=i=>[p[i*3],p[i*3+1],p[i*3+2],q[i*3],q[i*3+1],q[i*3+2],t[i*2],t[i*2+1]],put=v=>{const k=v.slice(0,6).map(x=>Math.round(x*2e3)).join();if(seen.has(k))return seen.get(k);const f=v[0]/R,s=Math.sin(f),c=Math.cos(f),r=R+v[2];pos.push(r*s,v[1],r*c);nor.push(v[3]*c+v[5]*s,v[4],v[5]*c-v[3]*s);uv.push(v[6],v[7]);seen.set(k,pos.length/3-1);return pos.length/3-1};
 const cut=(poly,x,side)=>{const out=[];poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],da=(a[0]-x)*side,db=(b[0]-x)*side;if(da>=0)out.push(a);if(da*db<0)out.push(a.map((v,j)=>v+(b[j]-v)*da/(da-db)))});return out};
 for(let i=0;i<I.length;i+=3){const tri=[at(I[i]),at(I[i+1]),at(I[i+2])],xs=tri.map(v=>v[0]),k0=Math.floor(Math.min(...xs)/step+1e-6),k1=Math.max(k0+1,Math.ceil(Math.max(...xs)/step-1e-6));
  for(let k=k0;k<k1;k++){const g=k1-k0<2?tri:cut(cut(tri,k*step,1),(k+1)*step,-1);if(g.length<3)continue;const n=g.map(put);for(let j=1;j<n.length-1;j++)if(n[0]!==n[j]&&n[j]!==n[j+1]&&n[0]!==n[j+1])idx.push(n[0],n[j],n[j+1])}}
 return solid(pos,nor,uv,idx)}
/** A plain slab, for the many small things that need no rounded edge. */
const slab=(w,h,d)=>once(['sl',w,h,d].join(),()=>new T.BoxGeometry(w,h,d));
/** A low socket-head screw. */
const stud=r=>once('stud'+r,()=>form.merge([[spin([[0,r*.5],[r*.82,r*.5],[r,r*.3],[r,0]],{seg:14,crease:50})],[new T.CircleGeometry(r*.5,6).rotateX(-PI/2),new T.Matrix4().makeTranslation(0,r*.505,0)]]));
const arcLine=(cx,cy,rx,ry,a,b,n=12)=>Array.from({length:n+1},(_,i)=>{const f=mix(a,b,i/n);return[cx+Math.sin(f)*rx,cy+Math.cos(f)*ry]});
/** A crisp hex, standing on y. `r` is half the distance across the points. */
const hexGeo=(r,h)=>once('hex'+r+'_'+h,()=>form.plate(Array.from({length:6},(_,i)=>[Math.cos(i*PI/3)*r,Math.sin(i*PI/3)*r,r*.06]),h,{bevel:Math.min(.05,h*.2,r*.16),steps:2}).clone().rotateX(PI/2));
/** A turned grip with flutes, standing on y. */
const fluted=(r,h,n,deep=.08)=>once(['fl',r,h,n,deep].join(),()=>{const m=n*2,pts=Array.from({length:m},(_,i)=>{const f=i/m*PI*2,q=i%2?r*(1-deep):r;return[Math.cos(f)*q,Math.sin(f)*q,r*PI/n*.42]});return form.plate(pts,h,{bevel:Math.min(.09,h*.24),segs:2,steps:2}).clone().rotateX(PI/2)});
/** Turn a kit so +y points along `w`, at a place. */
const facing=(k,x,y,z,w)=>{const s=k.at(x,y,z);s.group.quaternion.setFromUnitVectors(V(0,1,0),V(...w).normalize());return s};
/** A flare fitting that stands on y with its seat at `h`: hex, thread, cone and a dark bore. */
const flare=(k,r=.22,h=.95)=>{k.add(hexGeo(r*1.72,h*.34),'brass',0,h*.17,0);const L=[[0,h],[r*.42,h],[r*.62,h],[r*.96,h-r*.44]],n=4,a=h-r*.5,b=h*.36;for(let i=0;i<n;i++){const y=mix(a,b,(i+.5)/n);L.push([r*1.02,y+.02],[r*.9,y-.02])}L.push([r*.9,b]);k.add(once(['flr',r,h].join(),()=>spin(L,{seg:16,crease:20})),'brass');k.cyl(['plastic',{color:'#050607',rough:.9}],r*.42,.02,0,h+.002,0,{bevel:0});return h};
/** A knurled brass cap with a strap, for a port that is not in use. */
const capOn=(k,r,color)=>k.add(fluted(r*1.36,r*2.2,12,.07),color?['plastic',{color}]:'brass',0,r*1.5,0);
Object.assign(H,{spin,bend,hexGeo,fluted,facing,flare});

/* ---------- live screens ---------- */
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g',' ':'',E:'afged',r:'eg',o:'cdeg',L:'def',H:'fbegc',i:'c',n:'ceg',P:'abefg',A:'abcefg',t:'defg',O:'abcdef',u:'cde',F:'aefg',C:'adef',S:'afgcd',d:'bcdeg'};
/** Seven-segment digits like a real LCD, with the unlit segments just showing. `x` is the right edge. */
function digits(g,text,x,y,h,o={}){
 const w=h*.54,t=h*.125,gap=h*.2,on=o.on||'#11180f',off=o.off||'rgba(20,30,16,.075)',s=String(text),wide=c=>c==='.'||c===':'?t*1.7:w+gap;let left=x-[...s].reduce((n,c)=>n+wide(c),0)+gap;
 const poly=p=>{g.beginPath();p.forEach(([a,b],i)=>{const X=left+a+(h-b)*.07,Y=y+b;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.fill()},flat=yy=>poly([[t*.62,yy+t/2],[t*1.1,yy],[w-t*1.1,yy],[w-t*.62,yy+t/2],[w-t*1.1,yy+t],[t*1.1,yy+t]]),up=(xx,a,b)=>poly([[xx+t/2,a+t*.62],[xx+t,a+t*1.1],[xx+t,b-t*1.1],[xx+t/2,b-t*.62],[xx,b-t*1.1],[xx,a+t*1.1]]),m=h/2-t/2;
 const bar={a:()=>flat(0),g:()=>flat(m),d:()=>flat(h-t),f:()=>up(0,0,m+t),b:()=>up(w-t,0,m+t),e:()=>up(0,m,h),c:()=>up(w-t,m,h)};
 for(const c of s){if(c==='.'){g.fillStyle=on;poly([[-gap*.62,h-t*1.1],[-gap*.62+t*1.1,h-t*1.1],[-gap*.62+t*1.1,h],[-gap*.62,h]]);left+=t*1.7;continue}if(c===':'){g.fillStyle=on;for(const q of [.28,.66])poly([[-gap*.5,h*q],[-gap*.5+t,h*q],[-gap*.5+t,h*q+t],[-gap*.5,h*q+t]]);left+=t*1.7;continue}
  g.fillStyle=off;for(const q in bar)bar[q]();g.fillStyle=on;for(const q of SEG[c]??'')bar[q]();left+=w+gap}}
/** A backlit LCD. `draw(g,w,h,state)` paints it. Setting the same thing twice costs nothing. */
function lcd(w,h,draw,o={}){let st={},last='';const m=Rig.print(w,h,(g,W,HH)=>{const b=g.createLinearGradient(0,0,W*.2,HH);b.addColorStop(0,o.a||'#c3d6a6');b.addColorStop(1,o.b||'#9fb787');g.fillStyle=b;g.fillRect(0,0,W,HH);g.fillStyle='rgba(0,0,0,.09)';g.fillRect(0,0,W,HH*.03);g.fillRect(0,0,W*.02,HH);g.textBaseline='alphabetic';draw(g,W,HH,st)},{roughness:.2,envMapIntensity:.5});
 m.emissive=new T.Color('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=o.glow??.5;return{m,set(s){const k=JSON.stringify(s);if(k===last)return;last=k;st=s;m.userData.redraw()}}}
Object.assign(H,{digits,lcd});
/** Turn named parts of one machine to tinted glass, or back. Rig.glass suits sheet metal with many edges; this keeps the shape of smooth molded covers. */
H.see=(g,names,on=true)=>{g.traverse(m=>{if(!m.isMesh)return;let p=m;while(p&&!p.userData.part)p=p.parent;if(!p||![].concat(names).includes(p.userData.part)||m.userData.keep&&!m.userData.solid)return;const was=m.userData.solid||m.material;if(was.transparent&&!m.userData.solid){m.visible=!on;return}m.userData.solid=was;m.material=on?Rig.skin('glass',{color:'#'+(was.color?.getHexString()||'ffffff'),clear:.1,rough:.1}):was;m.castShadow=!on;m.renderOrder=on?6:0;m.layers.enable(0)});return g};

/* ---------- gauges ---------- */
/* Needle travel is three quarters of a turn. A compound gauge gives its first part to vacuum, 30 inches of mercury up to zero. */
const SW=PI*1.5,VAC=.15,part01=(v,max,vac)=>clamp(vac?v<0?VAC*(1+v/30):VAC+(1-VAC)*v/max:v/max,-.01,1.015),turnTo=(v,max,vac)=>.75*PI-SW*part01(v,max,vac);
P.face=o=>Rig.print(o.px||512,o.px||512,(g,w)=>{const {max,step,minor=5,vac,tint,name,unit='psig'}=o,c=w/2,R=w*.47,a=v=>-1.25*PI+SW*part01(v,max,vac),u=w/640;
 g.fillStyle='#fbfcf9';g.beginPath();g.arc(c,c,w/2,0,7);g.fill();g.strokeStyle=tint;g.lineWidth=20*u;g.beginPath();g.arc(c,c,R-8*u,a(vac?-30:0),a(max));g.stroke();if(vac){g.strokeStyle='#3c9a5a';g.beginPath();g.arc(c,c,R-8*u,a(-30),a(0));g.stroke()}
 g.textAlign='center';g.textBaseline='middle';const tick=(v,p,q,l,col)=>{const f=a(v);g.strokeStyle=col;g.lineWidth=l*u;g.beginPath();g.moveTo(c+Math.cos(f)*p,c+Math.sin(f)*p);g.lineTo(c+Math.cos(f)*q,c+Math.sin(f)*q);g.stroke()},num=(v,t,col,px=44)=>{const f=a(v);g.fillStyle=col;font(g,px*u,800);g.fillText(t,c+Math.cos(f)*(R-104*u),c+Math.sin(f)*(R-104*u))};
 for(let v=0;v<=max+.1;v+=step/minor)tick(v,R-22*u,R-44*u,3,'#14181b');for(let v=0;v<=max+.1;v+=step){tick(v,R-22*u,R-62*u,7,'#14181b');if(!(o.skip||[]).includes(v))num(v,v,'#101417',o.num||44)}
 if(vac){for(const v of [-30,-20,-10])tick(v,R-22*u,R-56*u,5,'#2b7d45');num(-30,'30','#2b7d45',38)}
 g.fillStyle='#14181b';font(g,34*u,800);g.fillText(unit,c,c+92*u);if(vac){g.fillStyle='#2b7d45';font(g,25*u,700);g.fillText('in Hg vac',c,c+128*u)}g.fillStyle=tint;font(g,38*u,900);g.fillText(name,c,w-(vac?74:92)*u);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
/** A round gauge that faces +z. Gives back its needle; needle.userData.to(v) turns it. */
function gauge(k,R,o){const d=o.deep||R*.62;k.cyl(o.case||'chrome',R*1.02,d,0,0,-d/2+.02,{axis:'z',bevel:.06,seg:44});k.add(once('bez'+R,()=>new T.TorusGeometry(R,R*.085,8,44)),o.rim||'chrome',0,0,.05);k.add(once('disc'+R,()=>new T.CircleGeometry(R*.97,48)),P.face(o),0,0,.045).castShadow=false;
 const n=k.at(0,0,.1);n.group.userData.keep=true;n.add(form.plate([[-R*.028,-R*.26],[R*.028,-R*.26],[R*.012,R*.76],[-R*.012,R*.76]],.025,{bevel:0}),['plastic',{color:'#16191c'}]);n.cyl('brass',R*.085,.07,0,0,.02,{axis:'z',bevel:.01});k.add(once('gl'+R,()=>new T.CircleGeometry(R*.98,40)),['glass',{clear:.045,rough:.02}],0,0,.17);
 n.group.userData.to=v=>{n.group.rotation.z=turnTo(v,o.max,o.vac)};n.group.userData.to(0);return n.group}
Object.assign(H,{gauge});

/* ---------- recovery cylinder ---------- */
/* Real sizes: a "50 lb" cylinder holds 47.7 lb of water, weighs 28.7 lb empty, is 12 1/4 inches across and about 19 tall, and is made to DOT 4BA400. A "30 lb" one holds 26.2 lb of water. */
const TANKS={50:{R:6,H:13.7,D:3,wc:47.7,tare:28.7,ring:4.7,neck:4.2},30:{R:4.55,H:12.7,D:2.28,wc:26.2,tare:17,ring:3.7,neck:4}};
/* R-410A liquid density against its density at 77 °F. Filled to 80 percent at 77 °F, it has no room left near 134 °F. */
const SWELL=[[-40,.807],[0,.856],[32,.905],[60,.959],[77,1],[90,1.037],[100,1.07],[110,1.11],[120,1.157],[130,1.217],[140,1.299],[150,1.433]];
const swell=t=>{if(t<=SWELL[0][0])return SWELL[0][1];for(let i=1;i<SWELL.length;i++)if(t<=SWELL[i][0]){const [a,b]=SWELL[i-1],[c,d]=SWELL[i];return mix(b,d,(t-a)/(c-a))}return SWELL.at(-1)[1]};
P.tank=(t,o)=>Rig.print(1500,760,(g,w,h)=>{
 g.fillStyle='#f4f4ef';g.fillRect(0,0,w,h);g.fillStyle='#f3ac05';g.fillRect(0,0,w,168);g.fillStyle='#14171a';font(g,104,900);g.fillText('RECOVERY CYLINDER',46,120);font(g,50,800);g.fillText('For recovered refrigerant only. One refrigerant to a cylinder.',46,240);
 g.fillStyle='#c62820';g.fillRect(46,276,1010,104);g.fillStyle='#fff';font(g,60,900);g.fillText('DO NOT FILL PAST 80 PERCENT',72,349);
 g.fillStyle='#14171a';font(g,42,600);['Weigh it on a scale while you fill it.','Keep it below 125 °F and out of the sun.','Check the retest date stamped on the collar.','Never fill a throwaway cylinder.'].forEach((s,i)=>{g.beginPath();g.arc(62,432+i*62,9,0,7);g.fill();g.fillText(s,92,447+i*62)});
 g.save();g.translate(1282,470);g.rotate(PI/4);g.fillStyle='#1b8a47';g.fillRect(-170,-170,340,340);g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(-150,-150,300,300);g.restore();g.fillStyle='#fff';g.textAlign='center';font(g,34,800);g.fillText('NON-FLAMMABLE',1282,474);g.fillText('GAS',1282,514);font(g,54,900);g.fillText('2',1282,620);g.fillStyle='#14171a';font(g,40,900);g.fillText('UN 1078',1282,742);g.textAlign='left'},{roughness:.42});
/** Stamped metal: dark letters with a lit lower edge, on nothing. */
P.stamp=(rows,w=900,h=150,px=52,lit='rgba(255,236,170,.75)',ink='rgba(66,40,0,.86)')=>Rig.print(w,h,g=>{g.font=`700 ${px}px "DM Mono",Menlo,Consolas,monospace`;rows.forEach((s,i)=>{const y=px*1.08+i*px*1.28;g.fillStyle=lit;g.fillText(s,14,y+3);g.fillStyle=ink;g.fillText(s,12,y)})},{transparent:true,roughness:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
/** What is stamped on a recovery cylinder's collar: what it is built to, the water it holds, its empty weight, and the mark a shop stamps after a retest. That mark is the month, the shop's own number set in a square, and the year, 49 CFR 180.213(d). This shop is made up. */
P.collar=t=>Rig.print(1200,213,g=>{const f=(s,px,x,y)=>{g.font=`700 ${px}px "DM Mono",Menlo,Consolas,monospace`;g.fillText(s,x,y)},put=(d,ink)=>{g.fillStyle=ink;f('DOT-4BA400',66,14+d,72+d);f(`WC ${t.wc} LB`,76,560+d,75+d);f(`TW ${t.tare.toFixed(1)} LB`,76,14+d,178+d);f('3',88,660+d,184+d);f('A1',54,745+d,150+d);f('32',54,745+d,202+d);f('24',88,850+d,184+d)};put(3,'rgba(255,236,170,.75)');put(0,'rgba(66,40,0,.9)')},{transparent:true,roughness:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const liquidInk=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{rigT:Rig.clock,lev:{value:5},low:{value:0},tall:{value:14},c:{value:new T.Color('#bfe9f5')},stir:{value:0}},
 vertexShader:'varying vec3 p,n,e;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);e=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}',
 fragmentShader:`uniform float rigT,lev,low,tall,stir;uniform vec3 c;varying vec3 p,n,e;
 void main(){float a=atan(p.x,p.z),wave=(sin(a*5.+rigT*3.1)+sin(a*9.-rigT*4.3)*.6)*(.02+.11*stir);float d=lev+wave-p.y;if(d<0.)discard;vec3 N=normalize(n),E=normalize(e);float f=1.-abs(dot(N,E)),deep=clamp(d/tall,0.,1.);
  vec3 b=mix(c*.3,c*c*.045,smoothstep(0.,.9,deep));b+=c*(.5+.5*sin(p.y*2.1+a*3.+rigT*.7))*(.5+.5*sin(a*7.-p.y*1.3-rigT*.5))*.045;
  b+=(c*.7+.3)*smoothstep(.17,.02,d)*.6;b+=vec3(.7,.9,1.)*pow(f,3.)*.42;
  gl_FragColor=vec4(b,.66+.3*f+.2*deep);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
const surfaceInk=u=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,vertexShader:'varying vec2 q;varying vec3 e;void main(){q=position.xz;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}',
 fragmentShader:`uniform float rigT,stir;uniform vec3 c;varying vec2 q;varying vec3 e;void main(){float r=length(q),a=sin(r*26.-rigT*4.)*exp(-r*1.4)*(.15+stir)+sin(q.x*9.+rigT*1.9)*sin(q.y*11.-rigT*1.5)*.12,edge=smoothstep(.86,1.,r);float g=1.-abs(normalize(e).y);vec3 b=c*(.24+a*.22)+vec3(.7,.9,1.)*(edge*.42+g*g*.16);gl_FragColor=vec4(b,.6+.3*edge);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
G.cylinder=(o={})=>{
 const t=TANKS[o.size||50],id=o.name||'tank',cut=!!o.cut,W=2.2,wall=.13,Ri=t.R,Ro=Ri+wall,y0=1.2,y1=y0+t.H,s0=y0+t.D,s1=y1-t.D,tint=s1-1.15,top=['paint',{color:o.top||'#f3ac05',rough:.34,coat:[.45,.22]}],body=['paint',{color:o.body||'#83898d',rough:.38,metal:.25,dirt:[.18,.2,0,0]}],refs={};
 // How far across the inside is at a height, and how much is below it.
 const half=y=>y<s0?Ri*Math.sqrt(Math.max(0,1-((s0-y)/t.D)**2)):y>s1?Ri*Math.sqrt(Math.max(0,1-((y-s1)/t.D)**2)):Ri,N=160,vol=[0];for(let i=1;i<=N;i++){const y=y0+t.H*(i-.5)/N;vol.push(vol[i-1]+half(y)**2)}
 const levelAt=f=>{f=clamp(f,0,1)*vol[N];let i=1;while(i<N&&vol[i]<f)i++;return y0+t.H*(i-1+(f-vol[i-1])/((vol[i]-vol[i-1])||1))/N};
 const dome=(R,D,c,a,b,n)=>arcLine(0,c,R,D,a,b,n),out=dome(Ro,t.D+wall,s1,0,PI/2,11),low=dome(Ro,t.D+wall,s0,PI/2,PI,11),ins=dome(Ri,t.D,s1,PI/2,0,9),inl=dome(Ri,t.D,s0,PI,PI/2,9);
 const m=Rig.gear((k,part)=>{
  const b=part(id+'Body');b.group.userData.eye=[0,(y0+y1)/2,0];const arc=cut?{from:W/2,arc:PI*2-W,seg:60}:{seg:60};
  const hi=[...out,[Ro,tint],...(cut?[[Ri,tint],...ins]:[])],lo=[[Ro,tint],...low,...(cut?[...inl,[Ri,tint]]:[])];b.add(spin(hi,arc),top);b.add(spin(lo,arc),body);
  if(cut){for(const a of [W/2,-W/2]){b.add(form.section(hi.map(p=>[p[0],p[1]]),a),['steel',{side:T.DoubleSide,rough:.42,color:'#c9ced2'}]);b.add(form.section(lo.map(p=>[p[0],p[1]]),a),['steel',{side:T.DoubleSide,rough:.42,color:'#c9ced2'}])}
   const pane=b.add(spin([...out,...low],{from:-W/2,arc:W,seg:72}),'glass');pane.renderOrder=5}
  // The two halves are welded together around the middle.
  const wy=y0+t.H*.585;b.add(spin([[Ro-.02,wy+.34],[Ro+.05,wy+.28],[Ro+.05,wy+.12],[Ro+.12,wy+.07],[Ro+.14,wy],[Ro+.12,wy-.07],[Ro+.05,wy-.12],[Ro+.05,wy-.28],[Ro-.02,wy-.34]],arc),body);
  // Foot ring with drain slots, and the collar that guards the valves.
  const fr=t.R*.86,wrap=(R,h,holes,round=.05)=>bend(form.plate([[-PI*R,0,0],[PI*R,0,0],[PI*R,h,0],[-PI*R,h,0]],.13,{holes,bevel:round,steps:3,segs:1}),R,R*.13);
  b.add(wrap(fr,2.05,Array.from({length:6},(_,i)=>{const x=(i-2.5)*PI*2*fr/6;return[[x-1.1,.62,.26],[x+1.1,.62,.26],[x+1.1,1.15,.26],[x-1.1,1.15,.26]]})),body,0,.04,0);b.ring(body,fr+.02,.11,0,.12,0,{thin:6,seg:56});
  const cR=t.ring,cy=y1-t.D+t.D*Math.sqrt(1-(cR/Ro)**2)-.1,cH=t.neck+(y1-cy),L=2*PI*cR,win=(x,w,a,c)=>[[x-w/2,a,.5],[x+w/2,a,.5],[x+w/2,c,.62],[x-w/2,c,.62]];
  const col=part(id+'Collar',0,cy,0);col.add(wrap(cR,cH,[win(0,L*.3,1.12,cH-.55),win(L*.315,L*.19,1.12,cH-.95),win(-L*.315,L*.19,1.12,cH-.95)]),top);col.ring(top,cR,.17,0,cH-.05,0,{thin:8,seg:56});col.ring(top,cR+.01,.1,0,.06,0,{thin:6,seg:56});
  // Stamps, in the band under the back windows where a tech looks for them. The first pair faces front.
  const plate=(ink,wide,y)=>col.add(new T.CylinderGeometry(cR+.082,cR+.082,.94,40,1,true,-wide/2,wide),ink,0,y,0).castShadow=false;
  plate(P.collar(t),5.3/cR,.61);
  // Label. On a cut one it sits on the back so the window stays clear.
  const lh=wy-.62-s0+.35,lw=lh*1500/760/Ro;b.add(new T.CylinderGeometry(Ro+.012,Ro+.012,lh,44,1,true,(cut?PI:0)-lw/2,lw),P.tank(t),0,s0-.25+lh/2,0).castShadow=false;
  // Valve body and its two arms: vapor from the top, liquid through a tube that reaches the bottom.
  const vy=y1+wall-.05;b.cyl(top,1.25,.5,0,vy+.05,0,{bevel:.12});b.add(hexGeo(.86,.5),'brass',0,vy+.5,0);b.cyl('brass',.6,.6,0,vy+.85,0,{bevel:.12});b.box('brass',1.7,.8,.95,0,vy+1.12,0,{r:.2});
  if(cut||o.dip!==false){const d=part('dipTube');d.tube(['steel',{color:'#dde2e5',rough:.24,streak:[0,0,0,0]}],[[.32,vy+.6,0],[.32,y0+.55,0]],.2,{seg:16,caps:false})}
  for(const [s,nm,c,word] of [[-1,'Vapor',BLUE,'VAPOR'],[1,'Liquid',RED,'LIQUID']]){
   const arm=b.at(s*.5,vy+1.1,0,[0,0,-s*.72]);arm.cyl('brass',.4,1.2,0,.5,0,{bevel:.06});arm.add(hexGeo(.5,.32),'brass',0,1.14,0);arm.cyl(STL,.15,.5,0,1.45,0);
   const w=arm.part(id+nm,0,1.72,0);w.add(fluted(.98,.44,7,.2),['plastic',{color:c,rough:.36}],0,0,0);w.cyl(['plastic',{color:c,rough:.36}],.4,.62,0,.02,0,{bevel:.08});w.add(hexGeo(.17,.12),'steel',0,.37,0);w.add(once('ann',()=>new T.RingGeometry(.4,.8,40).rotateX(-PI/2)),P.wheel(word,c),0,.226,0).castShadow=false;refs[nm]=w.group;
   const f=facing(b,s*.72,vy+1.1,.32,[s*.62,.1,.78]);f.cyl('brass',.3,.9,0,.3,0,{bevel:.04});const q=f.at(0,.62,0);flare(q,.21,.9);const base=V(s*.72,vy+1.1,.32),dir=V(s*.62,.1,.78).normalize();(refs.ports||(refs.ports={}))[nm.toLowerCase()]=base.clone().addScaledVector(dir,1.5);(refs.ways||(refs.ways={}))[nm.toLowerCase()]=dir}
  // Pressure relief on the back of the valve
  const rv=facing(b,0,vy+1.1,-.4,[0,.35,-1]);rv.add(hexGeo(.32,.5),'brass',0,.3,0);rv.cyl('brass',.2,.5,0,.7,0,{bevel:.03});
  // Data tag on a wire, hung from the collar
  const ta=cut?-1.42:.86,tg=part(id+'Tag',Math.sin(ta)*(cR+.12),cy+1.9,Math.cos(ta)*(cR+.12),[0,ta,0]);refs.tag=P.tag();tg.wire(STL,[[0,.5,-.35],[0,.35,.05],[0,-.05,.2]],.025);tg.print(refs.tag.m,2.1,2.9,0,-1.5,.4,[-.13,0,.03]);tg.add(slab(2.12,2.92,.02),['paper',{color:'#d9b46c'}],0,-1.5,.386,[-.13,0,.03]);
  if(cut||o.liquid!==false&&cut){// What is inside
   const ink=liquidInk(),u=ink.uniforms,q=new T.Mesh(spin([...dome(Ri-.03,t.D-.03,s1,0,PI/2,16),...dome(Ri-.03,t.D-.03,s0,PI/2,PI,16)],{seg:72}),ink);u.low.value=y0;u.tall.value=t.H;q.renderOrder=3;q.userData={keep:true,loose:true,flow:true};b.group.add(q);
   const sf=new T.Mesh(new T.CircleGeometry(1,64).rotateX(-PI/2),surfaceInk({rigT:u.rigT,stir:u.stir,c:u.c}));sf.renderOrder=4;sf.userData={keep:true,loose:true,flow:true};b.group.add(sf);refs.liquid=q;refs.surface=sf;refs.ink=u;
   // The 80 percent line, on the glass
   const ln=b.at(0,0,0);ln.group.userData.keep=true;const a=new T.Mesh(new T.CylinderGeometry(Ro+.03,Ro+.03,.1,44,1,true,-W/2+.02,W-.04),new T.MeshBasicMaterial({color:'#ffc22e',side:T.DoubleSide}));a.userData.loose=true;ln.group.add(a);const f=new T.Mesh(new T.CylinderGeometry(Ro+.04,Ro+.04,.62,12,1,true,W/2-.42,.4),P.eighty());f.position.y=.4;f.userData.loose=true;ln.group.add(f);refs.line=ln.group}
  return refs});
 const now={fill:.4,temp:77,limit:cut?.8:0,liquid:0,vapor:0,stir:0,tag:'',net:null},R=m.userData.refs,hue=new T.Color(),pale=new T.Color('#7fd0ea');
 const set=(v={})=>{Object.assign(now,v);const share=now.fill*swell(now.temp),lev=levelAt(share);
  if(R.ink){R.ink.lev.value=lev;R.ink.stir.value=now.stir;R.surface.position.y=lev;const r=Math.max(.01,half(Math.min(lev,y1-.05))-.03);R.surface.scale.set(r,1,r);R.liquid.visible=R.surface.visible=share>.002;R.surface.visible=share>.002&&share<.995;Rig.heat?.(now.temp,hue);if(Rig.heat)R.ink.c.value.copy(pale).lerp(hue,clamp(Math.abs(now.temp-76)/46,0,.8));R.line.visible=!!now.limit;if(now.limit)R.line.position.y=levelAt(now.limit)}
  R.Liquid.rotation.y=now.liquid*PI*3;R.Vapor.rotation.y=now.vapor*PI*3;R.tag.set({ref:now.tag,tare:t.tare,wc:t.wc,net:now.net});return{share,full:share>=1,level:(lev-y0)/t.H}};
 const ft=p=>p.clone().multiplyScalar(1/12);
 Object.assign(m.userData,{set,now,wc:t.wc,tare:t.tare,swell,levelAt:f=>levelAt(f)/12,inner:{y0:y0/12,y1:y1/12,r:Ri/12},ports:{liquid:ft(R.ports.liquid),vapor:ft(R.ports.vapor)},ways:R.ways,
  /** Paint it another color, for a question about colors. */
  paint(bodyColor,topColor){const a=Rig.skin(...body),b=Rig.skin(...top),x=bodyColor&&Rig.skin('paint',{...body[1],color:bodyColor}),y=topColor&&Rig.skin('paint',{...top[1],color:topColor});m.traverse(q=>{if(!q.isMesh)return;const o0=q.userData.was||q.material;if(o0===a&&x){q.userData.was=a;q.material=x}if(o0===b&&y){q.userData.was=b;q.material=y}})}});
 set();return m};
P.wheel=(word,c)=>once('wheel'+word,()=>Rig.print(256,256,(g,w)=>{g.fillStyle=c;g.fillRect(0,0,w,w);g.fillStyle='#fff';font(g,40,900);g.textAlign='center';g.textBaseline='middle';for(const flip of [0,PI]){for(let i=0;i<word.length;i++){g.save();g.translate(w/2,w/2);g.rotate(flip+(i-(word.length-1)/2)*.36);g.fillText(word[i],0,-w*.375);g.restore()}}g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.4}));
P.eighty=()=>once('eighty',()=>Rig.print(384,102,(g,w,h)=>{g.fillStyle='#ffc22e';g.fillRect(0,0,w,h);g.fillStyle='#161a1d';font(g,70,900);g.textAlign='center';g.fillText('80 % FULL',w/2,76);g.textAlign='left'},{side:T.DoubleSide,lit:false,toneMapped:false}));
P.tag=()=>{let s={},last='';const m=Rig.print(420,580,(g,w,h)=>{g.fillStyle='#e8cf97';g.fillRect(0,0,w,h);g.strokeStyle='#4a3a1c';g.lineWidth=5;g.strokeRect(14,14,w-28,h-28);g.fillStyle='#2b2110';font(g,36,900);g.fillText('RECOVERED',34,74);g.fillText('REFRIGERANT',34,116);const row=(l,v,y)=>{g.fillStyle='#5a4a2a';font(g,24,700);g.fillText(l,34,y);g.fillStyle='#17305f';g.font='700 42px "Segoe Print","Bradley Hand","Comic Sans MS",cursive';g.fillText(v,34,y+46);g.fillStyle='#8d7a4e';g.fillRect(34,y+58,w-68,2)};
  row('TYPE',s.ref||'',164);row('EMPTY WEIGHT (TW)',s.tare?s.tare.toFixed(1)+' lb':'',262);row('WATER CAPACITY (WC)',s.wc?s.wc+' lb':'',360);row('REFRIGERANT INSIDE',s.net===null||s.net===undefined?'':(+s.net).toFixed(1)+' lb',458)},{roughness:.85});return{m,set(v){const k=JSON.stringify(v);if(k===last)return;last=k;s=v;m.userData.redraw()}}};
G.cylinder.swell=swell;G.cylinder.sizes=TANKS;

/* ---------- refrigerant scale ---------- */
/** A coiled cord that follows a path. */
function curly(pts,R,turns,r){const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))),n=turns*10,S=[];let d=0,u=V(0,1,0);for(let i=0;i<=n;i++){const k=i/n,p=c.getPointAt(k),t=c.getTangentAt(k),a=u.clone().sub(t.clone().multiplyScalar(u.dot(t))).normalize(),b=t.clone().cross(a),f=k*turns*PI*2,q=p.clone().addScaledVector(a,Math.cos(f)*R).addScaledVector(b,Math.sin(f)*R);if(i)d+=q.distanceTo(S[i-1].p);S.push({p:q,t:null,d})}
 S.forEach((s,i)=>{const a=S[Math.max(0,i-1)].p,b=S[Math.min(n,i+1)].p;s.t=b.clone().sub(a).normalize()});return form.tube(S,r,{seg:5})}
G.scale=(o={})=>{
 const s=lcd(560,300,(g,w,h,st)=>{const {lb=0,unit='lb',note='NET'}=st,neg=lb<-.004,a=Math.abs(lb);g.fillStyle='#11180f';font(g,34,800);g.fillText(note,26,48);g.textAlign='right';font(g,26,700);g.fillText('0.1 lb   MAX 220 lb',w-26,46);g.textAlign='left';
  if(unit==='lboz'){let oz=Math.round(a*160)/10,L=Math.floor(oz/16+1e-6);oz=oz-L*16;const p=(neg?'-':'')+L,long=p.length>2,h=long?84:104,x=long?196:160,y=214;digits(g,p,x,y-h,h);digits(g,oz.toFixed(1),482,y-h,h);font(g,38,800);g.fillText('lb',x+8,y);g.fillText('oz',490,y)}
  else{digits(g,(neg?'-':'')+(unit==='oz'?a*16:a).toFixed(1),452,86,150);font(g,54,800);g.fillText(unit,464,236)}
  font(g,24,700);g.fillStyle='rgba(17,24,15,.62)';g.fillText(st.foot||'REFRIGERANT SCALE',26,282)});
 const m=Rig.gear((k,part)=>{
  const b=part('scalePad');for(const x of [-1,1])for(const z of [-1,1])b.cyl(...['rubber'],.8,.55,x*4.7,.28,z*4.7);
  b.box(BLK,12.3,1.25,12.3,0,1.1,0,{r:.4});b.box(['plastic',{color:'#23282c',rough:.62}],11.1,.5,11.1,0,1.85,0,{r:.2});
  b.many(['plastic',{color:'#2b3136',rough:.6}],form.box(9.6,.22,.3,.1,1),Array.from({length:14},(_,i)=>[0,2.12,-4.62+i*.71]));
  const c=form.plate([[6.5,6.5,1.1],[2.7,6.5,.25],[2.7,5.5,.3],[5.5,2.7,.3],[6.5,2.7,.25]],1.82,{bevel:.16,segs:2,steps:6}).clone().rotateX(PI/2);
  for(let i=0;i<4;i++){b.add(c,YEL,0,1.22,0,[0,i*PI/2,0]);const f=i*PI/2+PI/4,R=7.55;b.add(stud(.26),STL,Math.sin(f)*R,2.12,Math.cos(f)*R)}
  // The handset leans on its own stand so it can be read from where you work.
  const r=part('scaleRemote',9.7,0,4.2,[0,-.34,0]),t=r.at(0,.32,0,[-.42,0,0]);r.group.userData.eye=[0,3.4,-1];
  t.box(YEL,3.7,6.5,1.05,0,3.25,0,{r:.42});t.box(BLK,3.05,5.7,.3,0,3.3,.46,{r:.3});for(const x of [-1,1])for(let i=0;i<5;i++)t.box(RUB,.16,.34,.8,x*1.86,1.5+i*.55,0,{r:.07,s:1});
  t.print(s.m,2.55,1.366,0,4.75,.62);t.box(BLK,2.85,1.66,.08,0,4.75,.575,{r:.06});
  for(const [x,y,c2,l] of [[-.72,2.95,'#d7392f','ON'],[.72,2.95,'#3d4650','UNIT'],[-.72,1.75,'#3d4650','HOLD'],[.72,1.75,'#2b7dd6','ZERO']]){const p=l==='ZERO'?t.part('scaleZero',x,y,.64):t.at(x,y,.64);p.box(['plastic',{color:c2,rough:.42}],1.1,.74,.16,0,0,0,{r:.07});p.print(P.key(l),.84,.42,0,0,.085)}
  r.box(['steel',{streak:[0,0,0,0]}],1.6,.12,3.4,0,.1,-1.4,{r:.05});r.add(form.tube([[0,.1,-3],[0,1.9,-2.35]],.12,{seg:8}),STL);
  k.wire(RUB,[[5.9,1,5.2],[6.7,.75,5.6],[7,.45,6.2]],.11);k.add(curly([[7,.45,6.2],[7.7,.42,7.3],[8.9,.42,7.6],[10,.44,6.9]],.3,17,.085),RUB);k.wire(RUB,[[10,.44,6.9],[10.3,.5,6.2],[9.9,.7,5.2],[9.8,.6,4.6]],.11)});
 let now={lb:0,unit:o.unit||'lb',note:'NET'};m.userData.set=v=>{now={...now,...v};s.set({lb:Math.round((now.lb||0)*200)/200,unit:now.unit,note:now.note,foot:now.foot});return now};m.userData.ports={pad:V(0,2.25/12,0)};m.userData.set({});return m};
P.key=l=>once('key'+l,()=>Rig.print(168,84,(g,w,h)=>{g.fillStyle='#fff';font(g,40,800);g.textAlign='center';g.fillText(l,w/2,57);g.textAlign='left'},{transparent:true,depthWrite:false}));

/* ---------- recovery machine ---------- */
/* Knob marks: the input valve is shut, open to recover, or turned to purge the machine's own coil into the cylinder. */
const INPUT={closed:-1.05,recover:0,purge:1.05};
P.recovery=()=>Rig.print(1020,1080,(g,w,h)=>{g.fillStyle='#14171a';g.fillRect(0,0,w,h);const cx=[w/2-246,w/2+246],arc=(x,y,c,a,b)=>{g.strokeStyle=c;g.lineWidth=18;g.lineCap='round';g.beginPath();g.arc(x,y,134,a-PI/2,b-PI/2);g.stroke()},t=(s,x,y,px,c='#fff',wt=800)=>{g.fillStyle=c;font(g,px,wt);g.textAlign='center';g.fillText(s,x,y)};
 t('INPUT',cx[0],424,40,'#79b4ff',900);t('OUTPUT',cx[1],424,40,'#ff8f86',900);arc(cx[0],634,'#2f78e6',-1.05,1.05);arc(cx[1],634,'#e0392f',-.8,.8);
 t('SHUT',cx[0]-160,548,28);t('RECOVER',cx[0],478,28);t('PURGE',cx[0]+166,548,28,'#ffc93c');t('SHUT',cx[1]-146,524,28);t('OPEN',cx[1]+146,524,28);
 t('FROM SYSTEM',cx[0],822,31,'#79b4ff');t('TO CYLINDER',cx[1],822,31,'#ff8f86');t('FROSTLINE',w/2,62,34,'#f3ac05',900);t('POWER',w/2,1040,25,'#c9d2d8',700);t('CUT-OUT RESET',w/2,650,22,'#c9d2d8',700);t('550 PSIG',w/2,676,22,'#c9d2d8',700);g.textAlign='left'},{roughness:.55});
P.recTag=()=>Rig.print(760,300,(g,w,h)=>{g.fillStyle='#14171a';g.fillRect(0,0,w,h);g.fillStyle='#f3ac05';font(g,84,900);g.fillText('FROSTLINE',34,104);g.fillStyle='#fff';font(g,40,800);g.fillText('REFRIGERANT RECOVERY MACHINE',34,164);font(g,28,600);g.fillStyle='#c4cdd3';g.fillText('Twin cylinder, oil-less. 115 V, 60 Hz.',34,216);g.fillText('Not for flammable refrigerants. Weigh the cylinder.',34,256)});
/** The end of a cord that is not plugged in: a molded plug and its three pins. */
const plug=(p,x,y,z,ry)=>{const q=p.at(x,y,z,[0,ry,0]);q.box(RUB,1.5,.8,1,.5,0,0,{r:.18});for(const s of [-1,1])q.box('brass',.62,.25,.06,1.5,.08,s*.25,{r:.01,s:1});q.cyl('brass',.09,.7,1.5,-.18,0,{axis:'x'})};
G.machine=(o={})=>{
 const m=Rig.gear((k,part)=>{const refs={};
  const sh=part('recShell');sh.group.userData.eye=[0,6,0];sh.box(YEL,9.7,10.1,13.3,0,5.95,0,{r:.8,s:5});
  // Vented sides: a raised frame, a dark hollow and seven blades
  for(const s of [-1,1]){sh.add(form.plate(form.rect(8.1,7.5,.75),.42,{holes:[form.rect(6.3,5.7,.45)],bevel:.14,segs:3,steps:6}),YEL,s*4.92,6,0,[0,s*PI/2,0]);sh.box(['plastic',{color:'#070809',rough:.9}],.12,5.8,6.4,s*4.84,6,0,{r:.02,s:1});
   sh.many(BLK,form.box(.52,.12,6.3,.05,1),Array.from({length:8},(_,i)=>[s*4.98,3.55+i*.7,0,0,0,s*-.55]));sh.box(BLK,.42,5.7,.24,s*5,6,0,{r:.06})}
  // Corner guards
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const c=sh.at(x*3.72,5.95+y*3.92,z*5.5);c.box(BLK,2.75,2.75,2.85,0,0,0,{r:.62,s:2});c.add(stud(.27),STL,x*1.36,-y*.35,-z*.35,x>0?'x':'-x');c.add(stud(.27),STL,x*.1,-y*.3,z*1.41,z>0?'z':'-z')}
  for(const x of [-3.2,3.2])for(const z of [-4.9,4.9])sh.cyl('rubber',.78,.95,x,.46,z,{bevel:.14});
  // Handle
  sh.tube(YEL,[[0,10.7,-4.9],[0,13.05,-3.9],[0,13.05,3.9],[0,10.7,4.9]],.56,{bend:1.3,seg:18});for(const z of [-4.75,4.75])sh.box(YEL,2.2,.7,1.6,0,11.05,z,{r:.24});
  sh.cyl(RUB,.76,5.8,0,13.05,0,{axis:'z',bevel:.22,seg:28});sh.many(RUB,once('grip',()=>new T.TorusGeometry(.77,.05,5,20)),Array.from({length:9},(_,i)=>[0,13.05,-2.2+i*.55]));
  sh.print(P.recTag(),5.6,2.21,0,9.35,-6.67,[0,PI,0]);
  const cord=sh.at(2.9,2.6,-6.7);cord.cyl(BLK,.42,.7,0,0,0,{axis:'z'});cord.wire(RUB,[[0,0,-.2],[.1,-.1,-1.4],[.5,-2,-2.6],...(o.cord||[[1.6,-2.42,-3.6],[4,-2.42,-4]])],.17);if(!o.cord)plug(cord,4.3,-2.2,-4.05,.12);
  // Front panel
  const f=part('recPanel',0,0,6.62);f.add(form.plate(form.rect(8.9,9.35,.9),.34,{bevel:.1,segs:2,steps:6}),PANEL,0,5.95,.05);f.print(P.recovery(),8.5,9,0,5.95,.232);
  for(const [s,n,ax] of [[-1,'low',{max:500,step:100,vac:true,tint:BLUE,name:'IN',num:46,skip:[]}],[1,'high',{max:800,step:200,tint:RED,name:'OUT',num:52}]]){const x=s*2.05,q=f.part(s<0?'recLow':'recHigh',x,8.66,.42);refs[n]=gauge(q,1.32,{...ax,deep:.4,rim:'chrome'});
   const in_=s<0,kb=f.part(in_?'recInput':'recOutput',x,5.17,.24);kb.add(once('kbase',()=>form.cyl(.98,.14,{bevel:.05}).clone().rotateX(PI/2)),BLK,0,0,.06);kb.add(once('kn',()=>fluted(.84,.72,14,.07).clone().rotateX(PI/2)),['plastic',{color:'#22262a',rough:.42}],0,0,.46);kb.box(['plastic',{color:'#f4f6f7'}],.12,.62,.06,0,.46,.83,{r:.02,s:1});refs[in_?'input':'output']=kb.group;
   const pt=f.at(x,2.72,.24);pt.cyl(['plastic',{color:in_?BLUE:RED}],.66,.12,0,0,.04,{axis:'z'});const fl=pt.at(0,0,.05,[PI/2,0,0]);flare(fl,.27,1.15);(refs.ports||(refs.ports={}))[in_?'in':'out']=V(x,2.72,6.62+.24+1.2)}
  const sw=f.part('recPower',0,2.72,.3);sw.box(['plastic',{color:'#0b0c0d'}],.95,1.25,.2,0,0,0,{r:.08});const rk=sw.at(0,0,.1);rk.group.userData.keep=true;rk.box(['plastic',{color:'#c62a22',rough:.35}],.7,1,.26,0,0,.02,{r:.07});refs.rocker=rk.group;
  const lamp=new T.MeshStandardMaterial({color:'#1c2a20',emissive:'#33ff8a',emissiveIntensity:0,roughness:.3});const lm=new T.Mesh(form.cyl(.15,.14,{bevel:.05}),lamp);lm.rotation.x=PI/2;lm.position.set(0,3.72,.28);lm.userData.keep=true;f.group.add(lm);refs.lamp=lamp;
  const rs=f.part('recReset',0,4.4,.24);rs.cyl('chrome',.36,.12,0,0,.05,{axis:'z'});rs.cyl(['plastic',{color:RED,rough:.35}],.26,.3,0,0,.18,{axis:'z',bevel:.08});refs.reset=rs.group;
  // Insides: motor, twin cylinder compressor, condenser coil and its fan
  const n=part('recInside');n.group.userData.eye=[0,5.5,0];
  n.box('galv',8.6,.2,12,0,1.35,0,{r:.05,s:1});n.cyl('enamel',1.75,4.4,.6,4.1,-3.2,{axis:'z',bevel:.3});n.many('enamel',slab(.1,.34,3.6),Array.from({length:14},(_,i)=>{const a=i/14*PI*2;return[.6+Math.cos(a)*1.82,4.1+Math.sin(a)*1.82,-3.2,0,0,a+PI/2]}));for(const z of [-4.4,-2])n.box('steel',3,.9,.5,.6,2,z,{r:.08});
  n.box('aluminum',2.5,2.7,2.5,.6,4.1,.35,{r:.35});for(const s of [-1,1]){const c=n.at(.6,4.6,.35,[0,0,s*-.72]);c.cyl('aluminum',.86,2.3,0,2,0);c.many('aluminum',once('cfin',()=>spin([[0,.05],[1.16,.05],[1.16,-.05],[0,-.05]],{seg:24})),Array.from({length:7},(_,i)=>[0,1.4+i*.27,0]));c.box('aluminum',2.1,.5,2.1,0,3.35,0,{r:.12});for(const x of [-.75,.75])for(const z of [-.75,.75])c.add(stud(.17),'steel',x,3.6,z)}
  const pack=[];for(let i=0;i<34;i++)pack.push([-3.75,5.6,-3.6+i*.216]);n.many('aluminum',slab(1.3,6.2,.03),pack);for(let i=0;i<6;i++)n.tube('copper',[[-3.75,3.1+i,-3.95],[-3.75,3.1+i,3.95]],.17,{seg:10});for(let i=0;i<5;i++)n.add(form.ubend(1,.17),'copper',-3.75,3.6+i,(i%2?-1:1)*3.95,[0,i%2?PI:0,0]);
  const fan=n.part('recFan',-2.35,5.6,0);fan.group.userData.keep=true;const wh=fan.at(0,0,0,[0,0,PI/2]);wh.add(form.propeller(2.75,.6,5,{root:36,tip:22,chord:.8,thick:.05}),['plastic',{color:'#d9dee1',side:T.DoubleSide}]);wh.cyl('steel',.62,.7,0,0,0);refs.fan=fan.group;n.cyl('enamel',.9,1.4,-1.35,5.6,0,{axis:'x'});
  refs.runs={in:[[-2.05,2.72,6.4],[-2.05,2.72,4.9],[-2.05,4.2,4.9],[-1.75,6.6,3.2],[-1.05,7.6,1.4]],hot:[[2.25,7.6,1.4],[2.9,8.6,2.6],[-1,9.4,4.2],[-3.75,8.1,4.4],[-3.75,8.1,3.95]],out:[[-3.75,3.1,-3.95],[-3.75,3.1,-4.6],[-2.4,2,-4.6],[3.4,2,-4.4],[3.4,2,4.6],[2.05,2.72,4.8],[2.05,2.72,6.4]]};
  for(const q in refs.runs)n.tube('copper',refs.runs[q],.16,{bend:.7,seg:10,caps:false});
  return refs});
 const R=m.userData.refs,now={low:0,high:0,on:false,input:'closed',output:0,trip:false};
 m.userData.set=(v={})=>{Object.assign(now,v);R.low.userData.to(now.low);R.high.userData.to(now.high);R.input.rotation.z=-(typeof now.input==='number'?now.input:INPUT[now.input]??0);R.output.rotation.z=.8-1.6*now.output;R.rocker.rotation.x=now.on?-.2:.2;R.lamp.emissive.set(now.trip?'#ff3a26':'#33ff8a');R.lamp.emissiveIntensity=now.trip?3:now.on?2.4:0;return now};
 let whirl=0;m.userData.tick=(dt,t)=>{whirl+=((now.on&&!now.trip?1:0)-whirl)*Math.min(1,dt*2.5);if(whirl>.004){R.fan.rotation.x+=dt*26*whirl;m.children[0].position.y=Math.sin(t*120)*.0011*whirl}return whirl};
 /** See inside: the covers turn to glass and the motor, compressor and coil show. */
 m.userData.open=on=>H.see(m,['recShell','recPanel'],on);m.userData.now=now;m.userData.INPUT=INPUT;m.userData.ports={in:R.ports.in.multiplyScalar(1/12),out:R.ports.out.multiplyScalar(1/12)};m.userData.ways={in:V(0,0,1),out:V(0,0,1)};m.userData.runs=R.runs;m.userData.set();return m};

/* ---------- vacuum pump ---------- */
/** The oil window. Clean oil is clear amber. Water turns it milky. It moves and foams while the pump runs. */
const oilInk=()=>new T.ShaderMaterial({uniforms:{rigT:Rig.clock,level:{value:.55},milk:{value:0},run:{value:0}},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float rigT,level,milk,run;varying vec2 q;float h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}
 float dots(vec2 p){vec2 i=floor(p),f=fract(p)-.5;vec2 o=vec2(h(i+7.1),h(i+3.7))-.5;return step(h(i),.55)*smoothstep(.3,.16,length(f-o*.4));}
 void main(){float r=length(q),top=level*2.-1.+(sin(q.x*6.+rigT*7.)*.03+sin(q.x*11.-rigT*9.)*.02)*run,d=top-q.y;vec3 back=mix(vec3(.012,.012,.014),vec3(.06,.062,.066),smoothstep(-1.,1.,q.y));
 vec3 clear=mix(vec3(.62,.24,.018),vec3(.2,.055,.004),smoothstep(0.,1.5,d)),cloud=mix(vec3(.66,.52,.33),vec3(.4,.29,.16),smoothstep(0.,1.6,d));vec3 oil=mix(clear,cloud,milk);
 float b=dots(vec2(q.x*7.,q.y*7.-rigT*2.2))*run*smoothstep(1.4,.1,d);oil=mix(oil,mix(vec3(.85,.42,.08),vec3(.8,.7,.52),milk),b*.5);oil+=vec3(.9,.5,.14)*smoothstep(.08,.02,d)*.3;
 vec3 c=d>0.?oil:back;c*=1.-.5*smoothstep(.72,1.,r);c+=vec3(.7,.8,.9)*smoothstep(.42,.0,length((q-vec2(-.34,.52))*vec2(1.,1.7)))*.2;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
P.oilRing=()=>Rig.print(420,420,(g,w)=>{g.clearRect(0,0,w,w);g.fillStyle='#14171a';font(g,34,900);g.textAlign='center';const c=w/2,at=(s,f)=>[...s].forEach((l,i)=>{const a=f+(i-(s.length-1)/2)*.16;g.save();g.translate(c,c);g.rotate(a);g.fillText(l,0,-152);g.restore()});at('OIL LEVEL',0);g.textAlign='right';font(g,26,900);g.fillText('MAX',62,c-24);g.fillText('MIN',62,c+44);g.fillRect(4,c-18,66,5);g.fillRect(4,c+14,66,5)},{transparent:true,depthWrite:false});
P.pumpTag=()=>Rig.print(640,230,(g,w,h)=>{g.fillStyle='#14171a';g.fillRect(0,0,w,h);g.fillStyle='#f3ac05';font(g,70,900);g.fillText('VACUUM PUMP',28,86);g.fillStyle='#fff';font(g,34,700);g.fillText('Two stage rotary vane   6 CFM',28,136);g.fillText('Blank-off 15 microns   115 V',28,182)});
G.pump=(o={})=>{
 const m=Rig.gear((k,part)=>{const refs={};
  const b=part('pumpBody');b.group.userData.eye=[0,4.6,0];for(const x of [-6,5.6])for(const z of [-2.1,2.1])b.cyl('rubber',.62,.8,x,.4,z,{bevel:.1});b.box(BLK,13.6,.5,5.4,-.2,1,0,{r:.2});
  // Motor
  const mt=b.at(-3.7,4.35,0);mt.cyl('enamel',2.62,6.4,0,0,0,{axis:'x',bevel:.18,seg:56});mt.many('enamel',slab(5.9,.16,.4),Array.from({length:26},(_,i)=>{const a=(i+.5)/26*PI*2;return[0,Math.cos(a)*2.72,Math.sin(a)*2.72,a,0,0]}));
  const e=mt.at(-3.2,0,0,[0,0,PI/2]);e.lathe(BLK,[[0,1.15],[1.9,1.05,.5],[2.78,.35,.45],[2.78,-.5,.1],[2.5,-.5]],0,0,0,{seg:56});for(let r=0;r<3;r++)e.many(['plastic',{color:'#050607',rough:.95}],slab(.16,.06,.62),Array.from({length:14+r*5},(_,i)=>{const a=i/(14+r*5)*PI*2,R=.62+r*.62;return[Math.sin(a)*R,1.13-r*.09+(r===2?-.05:0),Math.cos(a)*R,0,a,0]}));
  mt.lathe(YEL,[[2.62,.5],[2.95,.36,.2],[2.95,-.5,.2],[2.5,-.7]],3.35,0,0,{axis:'x',seg:56});for(const y of [-1.6,1.6])mt.box(BLK,1.1,1.5,3.6,y,-2.75,0,{r:.15});
  const sw=mt.at(-.6,2.95,0);sw.box(BLK,3.3,1.15,2.5,0,.2,0,{r:.26});const ps=sw.part('pumpSwitch',-.5,.8,.35);ps.box(['plastic',{color:'#08090a'}],1.25,.16,.95,0,0,0,{r:.06});const rk=ps.at(0,.1,0);rk.group.userData.keep=true;const glow=new T.MeshStandardMaterial({color:'#c12a22',roughness:.35,emissive:'#ff3b22',emissiveIntensity:0});rk.add(form.box(1,.24,.7,.07),glow);refs.rocker=rk.group;refs.glow=glow;
  // Oil case
  const c=b.at(3.1,4.5,0);c.box(YEL,5.6,6.5,5.5,0,0,0,{r:.85,s:5});for(let i=0;i<6;i++)c.box(YEL,.42,4.7,.32,2.88,0,-1.75+i*.7,{r:.12});c.box(YEL,1,4.4,4.6,-2.95,0,0,{r:.3});for(const y of [-2.5,2.5])for(const x of [-2.1,2.1])c.add(stud(.26),STL,x,y,2.75,'z');
  c.print(P.pumpTag(),3.5,1.26,-.35,-1.95,2.765);
  const sg=c.part('pumpSight',.35,.72,2.72);sg.cyl('chrome',1.32,.34,0,0,.08,{axis:'z',bevel:.1,seg:48});const ink=oilInk(),oil=new T.Mesh(new T.CircleGeometry(1,48),ink);oil.position.z=.262;oil.scale.setScalar(1.02);oil.userData.keep=true;sg.group.add(oil);refs.oil=ink.uniforms;sg.add(once('oilrim',()=>new T.TorusGeometry(1.08,.09,10,48)),'chrome',0,0,.28);sg.print(P.oilRing(),4,4,0,0,.055);
  // Fill cap, exhaust, drain
  c.add(fluted(.62,.5,12,.1),BLK,1.95,3.5,1.55);c.cyl('brass',.4,.4,1.95,3.25,1.55);const ex=c.part('pumpExhaust',1.75,3.2,-1.2);ex.cyl(BLK,.78,1.9,0,.95,0,{bevel:.2});ex.many(['plastic',{color:'#050607',rough:.95}],slab(.1,1,.12),Array.from({length:14},(_,i)=>{const a=i/14*PI*2;return[Math.sin(a)*.77,1,Math.cos(a)*.77,0,a,0]}));
  const dr=c.at(2,-2.55,2.75,[PI/2,0,0]);dr.add(hexGeo(.42,.4),'brass',0,.2,0);dr.cyl('brass',.2,.7,0,.65,0);dr.add(fluted(.4,.3,8,.14),BLK,0,1.05,0);
  // Gas ballast: lets a little dry air in, so water vapor goes out the exhaust and not into the oil
  const gb=c.part('pumpBallast',-.55,3.24,1.7);gb.cyl('brass',.34,.4,0,.1,0);gb.add(fluted(.6,.42,10,.12),['plastic',{color:'#2b7dd6',rough:.4}],0,.48,0);gb.box(['plastic',{color:'#fff'}],.09,.04,.42,0,.7,.22,{r:.01,s:1});refs.ballast=gb.group;const gl=c.print(P.small('GAS BALLAST'),1.7,.34,-.55,2.55,2.765);
  // Inlet: a ball valve, then a block with three flare sizes
  const it=b.part('pumpIntake',.95,7.65,0);it.group.userData.eye=[0,1.4,.4];it.cyl('brass',.5,.9,0,.4,0);it.add(hexGeo(.72,.42),'brass',0,.5,0);it.box('brass',1.25,1.15,1.15,0,1.35,0,{r:.2});const lv=it.part('pumpValve',0,1.96,0);lv.cyl(STL,.2,.3,0,.1,0);lv.box(['plastic',{color:BLUE,rough:.35}],.52,.16,2.1,0,.28,.72,{r:.07});refs.valve=lv.group;
  it.box('brass',1.3,.95,1.1,0,2.75,0,{r:.18});it.cyl('brass',.42,.6,0,2.1,0);const p1=it.at(0,2.75,.5,[PI/2,0,0]);flare(p1,.31,1.05);const p2=it.at(.6,2.75,0,[0,0,-PI/2]);flare(p2,.4,1);capOn(p2,.4,'#c8362b');const p3=it.at(0,3.2,0);flare(p3,.22,.8);capOn(p3,.22,'#2a2e31');refs.port=V(.95,7.65+2.75,.5+1.08);
  // Handle over the motor
  b.tube(YEL,[[-6.5,6.2,0],[-6.5,9.3,0],[-1.3,9.3,0],[-1.3,6.6,0]],.36,{bend:1.1,seg:14});b.cyl(RUB,.56,3.7,-3.9,9.3,0,{axis:'x',bevel:.16,seg:24});
  b.wire(RUB,[[-6.6,3.2,-1.2],[-7.8,2.6,-1.5],...(o.cord||[[-8.8,.7,-2.2],[-10.6,.2,-3.4],[-13,.2,-3.6]])],.17);if(!o.cord)plug(b,-13.3,.42,-3.62,PI-.1);return refs});
 const R=m.userData.refs,now={on:false,oil:0,level:.55,ballast:0,valve:0};let run=0;
 m.userData.set=(v={})=>{Object.assign(now,v);R.oil.level.value=now.level;R.oil.milk.value=now.oil;R.rocker.rotation.z=now.on?.16:-.16;R.glow.emissiveIntensity=now.on?1.6:0;R.ballast.rotation.y=now.ballast*PI*1.6;R.valve.rotation.y=(1-now.valve)*PI/2;return now};
 m.userData.tick=(dt,t)=>{run+=((now.on?1:0)-run)*Math.min(1,dt*2);R.oil.run.value=run;m.children[0].position.y=run>.004?Math.sin(t*95)*.0009*run:0;return run};
 m.userData.now=now;m.userData.ports={in:R.port.multiplyScalar(1/12),exhaust:V(4.85/12,10/12,-1.2/12)};m.userData.ways={in:V(0,0,1)};m.userData.set();return m};
P.small=s=>once('small'+s,()=>Rig.print(340,68,(g,w,h)=>{g.fillStyle='#14171a';font(g,42,900);g.textAlign='center';g.fillText(s,w/2,50);g.textAlign='left'},{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));

/* ---------- digital vacuum gauge ---------- */
G.micron=(o={})=>{
 const s=lcd(480,340,(g,w,h,st)=>{const {microns:u=760000,trend='',note=''}=st;g.fillStyle='#11180f';font(g,32,800);g.fillText('VACUUM',24,46);g.textAlign='right';g.fillText(note,w-24,46);g.textAlign='left';
  if(u>20000){digits(g,'- - -',w-54,96,118);font(g,34,800);g.fillText('ABOVE RANGE',24,304)}else{digits(g,u>=10000?String(Math.round(u/100)*100):String(Math.round(u)),w-34,86,150);font(g,46,800);g.fillText('microns',24,304)}
  const x=w-64,y=288,p=(...q)=>{g.beginPath();q.forEach(([a,b],i)=>i?g.lineTo(x+a,y+b):g.moveTo(x+a,y+b));g.closePath();g.fill()};if(trend==='down')p([-22,-20],[22,-20],[0,16]);if(trend==='up')p([-22,16],[22,16],[0,-20]);if(trend==='hold'){g.fillRect(x-22,y-14,44,10);g.fillRect(x-22,y+4,44,10)}},{glow:.62});
 const m=Rig.gear((k,part)=>{const b=part('micron');b.group.userData.eye=[0,3.6,0];
  b.add(hexGeo(.46,.62),'brass',0,.32,0);b.add(fluted(.44,.36,14,.06),'brass',0,.82,0);b.cyl('steel',.24,.5,0,1.2,0);b.cyl(BLK,.5,.5,0,1.5,0,{bevel:.12});
  b.box(YEL,2.9,4.5,1.2,0,3.85,0,{r:.42,s:5});b.box(BLK,2.46,3.95,.3,0,3.9,.52,{r:.3});for(const x of [-1,1])for(let i=0;i<6;i++)b.box(RUB,.14,.3,.85,x*1.46,2.6+i*.44,0,{r:.06,s:1});
  b.box(['plastic',{color:'#07090a'}],2.2,1.6,.08,0,4.75,.66,{r:.06});b.print(s.m,2.02,1.43,0,4.75,.705);for(const [x,l,c] of [[-.72,'ON','#d7392f'],[0,'HOLD','#3d4650'],[.72,'LIGHT','#3d4650']]){b.box(['plastic',{color:c,rough:.42}],.62,.5,.14,x,3.25,.7,{r:.07});b.print(P.key(l),.52,.26,x,3.25,.775)}
  b.print(P.small('MICRON GAUGE'),1.9,.38,0,2.5,.675).material=Rig.print(340,68,(g,w)=>{g.fillStyle='#f3ac05';font(g,40,900);g.textAlign='center';g.fillText('MICRON GAUGE',w/2,50);g.textAlign='left'},{transparent:true,depthWrite:false});
  b.tube(STL,[[-.55,6,-.3],[-.55,6.75,-.3],[.55,6.75,-.3],[.55,6,-.3]],.09,{bend:.5,seg:8})});
 const now={microns:760000,trend:'',note:''};m.userData.set=(v={})=>{Object.assign(now,v);s.set({...now,microns:now.microns>9999?Math.round(now.microns/100)*100:Math.round(now.microns)});return now};m.userData.now=now;m.userData.ports={in:V()};m.userData.ways={in:V(0,-1,0)};m.userData.set();return m};

/* ---------- valve core removal tool ---------- */
/* The side port is on the system side of the ball valve, so a gauge there still reads the system when the ball is shut. */
/** The little valve inside a service port: a brass pin in a black seal. It stands on y. */
H.valveCore=k=>{k.cyl('brass',.075,.24,0,.42,0,{bevel:.02});k.add(fluted(.095,.16,8,.12),'brass',0,.24,0);k.cyl(RUB,.09,.09,0,.12,0,{bevel:.02});k.cyl('brass',.055,.18,0,0,0,{bevel:.01});k.cyl('steel',.022,.8,0,.24,0,{bevel:.004})};
G.coreTool=(o={})=>{const blk=['aluminum',{color:'#23272b',rough:.42,metal:.7}],m=Rig.gear((k,part)=>{const refs={},b=part('coreBody');b.group.userData.eye=[0,0,2];
  b.add(once('cn',()=>hexGeo(.44,.6).clone().rotateX(PI/2)),'brass',0,0,.3);b.add(spin([[0,3.5],[.38,3.5],[.42,3.44],[.42,2.6],[.56,2.5],[.56,1.2],[.42,1.1],[.42,.55],[.36,.5],[0,.5]],{seg:32}),blk,0,0,0,'z');b.box(blk,1.02,1.02,1.1,0,0,1.85,{r:.18});
  b.add(once('cs',()=>new T.TorusGeometry(.425,.03,8,32)),['paint',{color:BLUE}],0,0,2.72);b.add(once('cs',0),['paint',{color:BLUE}],0,0,.98);
  const sp=b.at(.3,0,.85,[0,0,-PI/2]);flare(sp,.2,.85);refs.side=V(.3+.88,0,.85);
  const lv=b.part('coreValve',0,.5,1.85);lv.cyl(STL,.15,.3,0,.12,0);lv.box(['plastic',{color:RED,rough:.35}],.4,.13,1.85,0,.28,.66,{r:.06});refs.valve=lv.group;
  const rear=b.at(0,0,3.4,[PI/2,0,0]);flare(rear,.27,.95);refs.back=V(0,0,4.4);
  const r=part('coreRod',0,0,0);r.group.userData.eye=[0,0,5];r.add(once('crod',()=>form.cyl(.09,6,{bevel:.02}).clone().rotateX(PI/2)),'chrome',0,0,3.9);const cp=b.at(0,0,0);cp.group.userData.keep=true;cp.add(once('ccap',()=>fluted(.5,.62,16,.07).clone().rotateX(PI/2)),blk,0,0,3.95);refs.cap=cp.group;const kn=r.at(0,0,0);kn.group.userData.keep=true;kn.add(once('ck',()=>fluted(.46,.8,12,.1).clone().rotateX(PI/2)),['plastic',{color:RED,rough:.4}],0,0,7.1);kn.cyl('chrome',.09,1.9,0,0,5.9,{axis:'z'});refs.knob=kn.group;
  const cr=r.part('coreTip',0,0,.62,[-PI/2,0,0]);H.valveCore(cr);refs.core=cr.group;refs.rod=r.group;return refs}),R=m.userData.refs,now={valve:1,rod:1,core:false,cap:true};
 m.userData.set=(v={})=>{Object.assign(now,v);R.valve.rotation.y=(1-now.valve)*PI/2;R.rod.position.z=(1-now.rod)*2.3;R.cap.visible=now.cap;R.rod.visible=now.cap&&now.tool!==false;R.core.visible=now.core;return now};m.userData.now=now;m.userData.ports={side:R.side.multiplyScalar(1/12),back:R.back.multiplyScalar(1/12)};m.userData.ways={side:V(1,0,0),back:V(0,0,1)};m.userData.set();return m};

/* ---------- nitrogen and its regulator ---------- */
P.gas=ox=>Rig.print(1100,620,(g,w,h)=>{g.fillStyle='#f5f5f1';g.fillRect(0,0,w,h);g.fillStyle=ox?'#1c7a40':'#16191c';g.fillRect(0,0,w,190);g.fillStyle='#fff';font(g,150,900);g.fillText(ox?'OXYGEN':'NITROGEN',38,146);g.fillStyle='#14171a';font(g,50,800);g.fillText('COMPRESSED   UN '+(ox?'1072':'1066'),40,262);font(g,38,600);(ox?['Oxidizer. Makes things burn hard.','Oil or grease can explode in it.','Never pressurize a system with this.']:['High pressure gas. Use a regulator.','Can push out the air you breathe.','Chain it upright.']).forEach((s,i)=>g.fillText(s,40,336+i*56));
 const dia=(x,c,t,n,ink)=>{g.save();g.translate(x,430);g.rotate(PI/4);g.fillStyle=c;g.fillRect(-92,-92,184,184);g.strokeStyle=ink;g.lineWidth=5;g.strokeRect(-80,-80,160,160);g.restore();g.fillStyle=ink;g.textAlign='center';font(g,21,900);t.forEach((s,i)=>g.fillText(s,x,430+i*24));font(g,32,900);g.fillText(n,x,506);g.textAlign='left'};dia(960,'#1b8a47',['NON-FLAMMABLE','GAS'],'2','#fff');if(ox)dia(760,'#ffd21f',['OXIDIZER'],'5.1','#111');font(g,34,800);g.fillStyle='#14171a';g.fillText('Read the label, not the color.',40,h-34)});
G.nitrogen=(o={})=>{
 const ox=o.gas==='oxygen',id=ox?'ox':'n2',R=3.5,Hh=18.2,paint=['paint',{color:ox?'#1c7a40':'#3b4247',rough:.36,coat:[.4,.25]}],m=Rig.gear((k,part)=>{const refs={};
  const b=part(id+'Body');b.group.userData.eye=[0,9,0];b.add(spin([...arcLine(0,Hh-2.7,R,2.7,.36,PI/2,16),[R,.5],...arcLine(R-.5,.5,.5,.5,PI/2,PI,6),[2.6,0],[2.2,.35],[0,.7]],{seg:64}),paint);
  b.add(new T.CylinderGeometry(R+.012,R+.012,4.1,44,1,true,-1.04,2.08),P.gas(ox),0,9.2,0).castShadow=false;b.lathe(STL,[[1.28,.5],[1.5,.44,.06],[1.5,-.5,.06],[1.2,-.6]],0,Hh-.05,0,{seg:36});
  b.add(new T.CylinderGeometry(R*.93,R*.985,.5,24,1,true,-.4,.8),P.stamp(['DOT-3AA2015   03-23'],620,90,48,'rgba(225,235,240,.55)','rgba(5,8,10,.9)'),0,Hh-1.62,0).castShadow=false;
  // Valve
  const vy=Hh+.35;b.lathe('brass',[[0,2.6],[.5,2.6,.08],[.5,1.9,.05],[.62,1.8,.05],[.62,.9,.05],[.78,.75,.06],[.78,0,.05],[0,0]],0,vy,0,{seg:32});const w=part(id+'Valve',0,vy+3.15,0);w.add(fluted(1.12,.42,8,.18),['aluminum',{rough:.45}],0,.1,0);w.cyl('brass',.26,.7,0,-.1,0);w.add(hexGeo(.24,.2),'steel',0,.4,0);refs.valve=w.group;
  b.cyl('brass',.46,1.1,.7,vy+1.35,0,{axis:'x'});b.add(hexGeo(.3,.4),'brass',-.75,vy+1.35,0,'x');b.cyl('brass',.2,.5,-.95,vy+1.35,0,{axis:'x'});
  // Regulator: contents gauge on the tank side, delivery gauge on the hose side
  const g=part(id+'Reg',1.25,vy+1.35,0);g.group.userData.eye=[3,.9,.6];g.group.userData.out=[8,0,0];g.add(once('cga',()=>hexGeo(.68,.85).clone().rotateZ(PI/2)),'brass',.42,0,0);g.cyl('brass',.26,1.3,1.2,0,0,{axis:'x'});
  g.cyl('brass',1.12,1.15,2.75,0,0,{axis:'z',bevel:.16,seg:44});g.lathe(['chrome',{color:'#d9dde0',rough:.18}],[[0,2.25],[.52,2.2,.18],[.62,1.2,.2],[1.05,.6,.16],[1.05,.45]],2.75,0,.05,{seg:40,axis:'z'});
  const sc=g.part(id+'Screw',2.75,0,2.3);sc.cyl(STL,.17,1.3,0,0,.35,{axis:'z'});sc.cyl(STL,.13,2.1,0,0,.95,{axis:'x'});for(const s of [-1,1])sc.ball(STL,.19,s*1.05,0,.95,{seg:14});refs.screw=sc.group;
  for(const [n,x,max,step,name,minor] of [['tank',2,4000,1000,'TANK',5],ox?['out',3.95,100,20,'HOSE',4]:['out',3.95,800,200,'OUT',4]]){const s=g.at(x+.0,0,0,[0,0,n==='tank'?.3:-.3]);s.cyl('brass',.2,1.1,0,1.1,0);s.add(hexGeo(.32,.3),'brass',0,1.45,0);const q=g.at(x+(n==='tank'?-.72:.66),2.68,.1);refs[n]=gauge(q,1.1,{max,step,minor,tint:n==='tank'?'#30383e':'#c47a00',name,deep:.55,rim:'brass',case:'brass',num:max>999?40:48,skip:max>999?[1000,3000]:[]})}
  const far=o.relief?2.3:0;g.cyl('brass',.3,.8,4.1,0,0,{axis:'x'});const f=g.at(4.3+far,0,0,[0,0,-PI/2]);flare(f,.22,.9);refs.port=V(1.25+4.3+far+.95,vy+1.35,0);
  // A tee with a relief valve, so that a regulator that fails cannot do any harm. The cap lifts, and gas leaves through the holes under it.
  if(far){const x=5.75,v=g.part(id+'Relief',x,0,0);v.group.userData.eye=[0,1.5,.4];g.cyl('brass',.26,far+.5,4.3+far/2,0,0,{axis:'x'});g.add(once('tee',()=>hexGeo(.44,.95).clone().rotateZ(PI/2)),'brass',x,0,0);v.cyl('brass',.24,.5,0,.5,0);v.add(hexGeo(.42,.42),'brass',0,.86,0);v.cyl('brass',.35,.95,0,1.5,0,{bevel:.06,seg:28});for(const a of [-1.2,-.4,.4,1.2])v.cyl(BLK,.075,.05,Math.sin(a)*.335,1.62,Math.cos(a)*.335,{axis:'z'});
   const c=v.at(0,2.02,0);c.group.userData.keep=true;c.cyl('brass',.36,.16,0,.08,0,{bevel:.05,seg:28});c.cyl(STL,.07,.42,0,.34,0);c.add(new T.TorusGeometry(.3,.05,10,30),STL,0,.82,0);refs.cap=c.group;refs.blow=V(1.25+x,vy+1.35+1.68,.38)}const rv=g.at(3.1,-1,0,[PI,0,0]);rv.add(hexGeo(.3,.4),'brass',0,.15,0);rv.cyl('brass',.2,.5,0,.5,0);
  // A bleed valve on the hose side: a little ball valve with its outlet open and pointing down, away from the person at the gauges
  if(o.bleed){const v=g.part(id+'Bleed',4.3,-.3,0);v.cyl('brass',.24,.7,0,-.35,0);v.add(hexGeo(.42,.75),'brass',0,-1.05,0);v.cyl('brass',.2,.7,0,-1.75,0);v.cyl('chrome',.16,.5,0,-1.05,.55,{axis:'z'});const h=v.at(0,-1.05,.85);h.group.userData.keep=true;h.box(['plastic',{color:'#e7b008',rough:.5}],.34,1.5,.16,0,-.55,0,{r:.07});refs.bleed=h.group;refs.vent=V(1.25+4.3,vy+1.35-.3-2.15,0)}
  if(o.stand!==false){// A weighted stand with a strap, because a loose cylinder can fall and break its valve
   const st=part(id+'Stand');st.lathe(BLK,[[R+.12,2],[R+.42,1.95,.1],[R+.5,.6,.2],[R+2.1,.25,.2],[R+2.1,0,.08],[R+.1,0]],0,0,0,{seg:64});st.box(BLK,1.1,14.5,.5,0,7.3,-R-.62,{r:.12});st.add(once('strap'+R,()=>form.sleeve(R+.09,1,.09,{seg:56,bevel:.02})),['cloth',{color:'#c8361f'}],0,13.4,0);st.box(STL,1.5,1.2,.3,0,13.4,R+.12,{r:.06})}
  return refs}),r=m.userData.refs,now={tank:ox?2000:2000,out:0,valve:0,screw:0};
 m.userData.set=(v={})=>{Object.assign(now,v);r.valve.rotation.y=now.valve*PI*4;r.screw.rotation.z=-now.screw*PI*5;r.screw.position.z=2.3-now.screw*.35;r.tank.userData.to(now.valve>.02?now.tank:0);r.out.userData.to(now.out);if(r.bleed)r.bleed.rotation.z=(1-(now.bleed||0))*PI/2;if(r.cap)r.cap.position.y=(2.02+(now.relief||0)*.17)/12;return now};m.userData.now=now;m.userData.ports={out:r.port.multiplyScalar(1/12)};m.userData.ways={out:V(1,0,0)};if(r.blow){m.userData.ports.relief=r.blow.multiplyScalar(1/12);m.userData.ways.relief=V(0,.45,1)}if(r.vent){m.userData.ports.bleed=r.vent.multiplyScalar(1/12);m.userData.ways.bleed=V(0,-1,0)}m.userData.set();return m};

/* ---------- hoses ---------- */
/* Outside radius in feet for each bore, in inches. A wide, short hose moves far more vapor at low pressure than a long 1/4 inch one. */
const BORE={'1/4':.0175,'3/8':.026,'1/2':.033};
G.line=(a,b,o={})=>{
 const g=new T.Group(),r=o.r||BORE[o.bore||'1/4'],color=o.color||'#17191c',mat=Rig.skin('rubber',{color,rough:.5}),pane=Rig.skin('smoked',{color:new T.Color(color).lerp(new T.Color('#cfe6f2'),.55).getStyle(),clear:.26}),VV=p=>p.isVector3?p.clone():V(...p);let tube=null,flow=null,st={on:false,q:1,temp:75,speed:1,back:false},A,B;
 const end=()=>{const e=Rig.gear(k=>{const u=r*12;k.add(fluted(u*1.55,u*2.3,16,.06),'brass',0,u*1.1,0);k.add(hexGeo(u*1.35,u*.8),'brass',0,u*2.6,0);k.cyl('chrome',u*1.16,u*2.2,0,u*4,0,{bevel:u*.18});k.cyl(RUB,u*1.22,u*1.6,0,u*5.6,0,{bevel:u*.4,r2:u*1.04})});e.userData={part:o.name?undefined:undefined};return e},ea=end(),eb=end();g.add(ea,eb);const up=V(0,1,0);
 g.userData.color=color;if(o.name){g.name=o.name;g.userData.part=o.name}
 /** Move the ends. `wa` and `wb` are the ways the hose leaves each fitting. It hangs, and lies on the floor when it is long enough.
     `via` is a list of places it runs past on the way, and `mix` (0 to 1) how closely it follows them. */
 g.reach=(p,q,c={})=>{A=VV(p);B=VV(q);Object.assign(o,c);const wa=VV(o.wa||[0,-1,0]).normalize(),wb=VV(o.wb||[0,-1,0]).normalize(),d=A.distanceTo(B),h=clamp(d*(o.pull??.55),.18,1.5),sag=o.sag??.22,a1=A.clone().addScaledVector(wa,h),b1=B.clone().addScaledVector(wb,h),side=B.clone().sub(A).setY(0).normalize().cross(up).multiplyScalar(o.swing||0),P=[],n=o.via?.length?48:16,low=r+.004+(o.floor||0);
  const way=o.via?.length&&(o.mix??1)>0?new T.CatmullRomCurve3([A,A.clone().addScaledVector(wa,.3),...o.via.map(VV),B.clone().addScaledVector(wb,.3),B],false,'centripetal'):null,soft=way?mix(.12,.01,o.mix??1):.12;
  for(let i=0;i<=n;i++){const t=i/n,k=1-t,m=A.clone().multiplyScalar(k*k*k).addScaledVector(a1,3*k*k*t).addScaledVector(b1,3*k*t*t).addScaledVector(B,t*t*t),w=16*t*t*k*k;m.y-=sag*d*w;m.addScaledVector(side,w);
   // It settles on the floor instead of stopping dead on it. A hose that was laid down already lies there, so nothing lifts it out of its fitting.
   if(way)m.lerp(way.getPoint(t),o.mix??1);const over=m.y-low;if(over<soft)m.y=low+soft*Math.exp((over-soft)/soft);P.push(m)}
  const S=form.sweep(P,o.steps||(o.via?.length?96:56)),geo=form.tube(S,r,{seg:o.seg||12,caps:false});if(tube){tube.geometry.dispose();tube.geometry=geo}else{tube=new T.Mesh(geo,mat);tube.castShadow=true;tube.receiveShadow=true;tube.userData.loose=true;g.add(tube)}
  if(flow){flow.geometry.dispose();flow.geometry=form.tube(S,r*.74,{seg:9,caps:false});flow.material.uniforms.L.value=geo.userData.length}
  // Its name tag points at the hose itself, not at the empty middle of the loop
  const c0=P[P.length>>1];g.userData.eye=[c0.x,c0.y,c0.z];
  ea.position.copy(A);ea.quaternion.setFromUnitVectors(up,wa);eb.position.copy(B);eb.quaternion.setFromUnitVectors(up,wb);g.userData.path=S;return g};
 /** Show what is running inside. q is 1 for vapor and 0 for liquid. */
 g.flow=(v={})=>{Object.assign(st,v);if(st.on&&!flow){flow=Rig.flow(form.tube(g.userData.path,r*.74,{seg:9,caps:false}),{r:r*.74});flow.material.uniforms.L.value=tube.geometry.userData.length;g.add(flow)}if(flow){flow.visible=st.on;flow.set({t0:st.temp,t1:st.temp2??st.temp,q0:st.q,q1:st.q,speed:(st.back?-1:1)*st.speed})}tube.material=st.on?pane:mat;tube.castShadow=!st.on;tube.renderOrder=st.on?6:0;return g};
 g.userData.reach=g.reach;g.userData.flow=g.flow;return g.reach(a,b)};
G.line.bore=BORE;
})();
