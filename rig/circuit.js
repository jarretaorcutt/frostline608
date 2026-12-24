/* The rig, part 10: a live cooling circuit you can put a meter on. Pure math, no picture.

   const s=Rig.circuit.run({call:true});     one control compartment, worked out from end to end
   s.volts('R','C')      what a meter on AC volts shows between any two terminals
   s.ohms('A1','A2')     what it shows on ohms. Infinity is no path (OL). NaN means there is power, so the reading is worthless.
   s.amps('w16')         what a clamp shows around that wire. Give a list and the jaws close around all of them at once.
   s.wire('w12')         {volts,amps}: how far above the common this wire sits, and what flows in it
   s.pulled              is the contactor in?      s.coil      volts across its coil
   s.comp, s.fan         each motor: {state:'run','locked' or 'off', rpm, amps, capV, startA, torque}
   s.say('volts','R','C')   the reading the way a meter prints it: {text:'24.6',unit:'V~',v}

   What you can change, all in run({...}):
     breaker, disconnect   true is on             call     the thermostat asks for cooling         fanOn   its fan switch
     water   0 to 1, how full the drain pan is. The float switch opens at .6
     head, suction         psig. The high-pressure switch opens at 610, the low-pressure switch at 50, the same as in rig/cycle.js
     capH, capF            what the run capacitor really has left, in microfarads. The label says 45 and 5.
     open:['float','w12','coil']   anything broken open: a wire, a switch, 'primary', 'secondary', 'coil', 'relay', 'run', 'start', 'overload', 'fanRun', 'fanStart', 'k1', 'k2', 'leg1', 'leg2'
     shut:['k1']           a switch stuck closed or jumped out        ground:true  a compressor winding touches the shell
     va                    more load on the transformer, in volt-amps      jammed:true  the contactor plunger cannot move

   How it works: every wire, switch and winding is an impedance at 60 Hz, and all the points are solved together, so a reading is right
   wherever the probes go, broken parts included. The meter itself is in the circuit as 10 megohms. Motors use the usual two-winding
   (double revolving field) model with constants fitted to the data plate on rig/gear/outdoor.js: 16.7 RLA, 79 LRA, 45 µF, and a 1/6 hp, 1,075 rpm fan with 5 µF.
   A teaching model, not a design tool. tests/rig_circuit.js checks it. */
(function(root){
'use strict';
const PI=Math.PI,W=2*PI*60,HYP=Math.hypot;
/* ---------- complex numbers, as small as they come ---------- */
const c=(re,im=0)=>({re,im}),add=(a,b)=>c(a.re+b.re,a.im+b.im),sub=(a,b)=>c(a.re-b.re,a.im-b.im),mul=(a,b)=>c(a.re*b.re-a.im*b.im,a.re*b.im+a.im*b.re),div=(a,b)=>{const d=b.re*b.re+b.im*b.im;return c((a.re*b.re+a.im*b.im)/d,(a.im*b.re-a.re*b.im)/d)},mag=a=>HYP(a.re,a.im),inv=a=>div(c(1),a),times=(a,k)=>c(a.re*k,a.im*k),par=(a,b)=>div(mul(a,b),add(a,b)),deg=a=>Math.atan2(a.im,a.re)*180/PI;

/* ---------- the parts on the wall ----------
   Each terminal: [wire number, short label, what to call it]. Every point that is joined by plain wire carries the same number. */
const TERMINALS={
 DL1:[1,'L1','Disconnect, line side, L1'],DL2:[2,'L2','Disconnect, line side, L2'],DT1:[3,'L1','Disconnect, load side, L1'],DT2:[4,'L2','Disconnect, load side, L2'],
 L1:[3,'L1','Contactor L1'],L2:[4,'L2','Contactor L2'],T1:[5,'T1','Contactor T1'],T2:[6,'T2','Contactor T2'],
 KC:[6,'C','Capacitor, C'],KH:[7,'HERM','Capacitor, HERM'],KF:[8,'FAN','Capacitor, FAN'],
 MC:[5,'C','Compressor, common'],MS:[7,'S','Compressor, start'],MR:[6,'R','Compressor, run'],
 BK:[5,'','Fan motor, black lead'],WH:[6,'','Fan motor, white lead'],BN:[8,'','Fan motor, brown lead'],
 XP1:[3,'','Transformer, 240 V side'],XP2:[4,'','Transformer, 240 V side'],XR:[10,'','Transformer, 24 V side'],XC:[15,'','Transformer, common side'],
 R:[10,'R','R on the low-voltage strip'],G:[16,'G','G on the low-voltage strip'],Y:[11,'Y','Y on the low-voltage strip'],W:[17,'W','W on the low-voltage strip'],C:[15,'C','C on the low-voltage strip'],
 tR:[10,'R','Thermostat R'],tG:[16,'G','Thermostat G'],tY:[11,'Y','Thermostat Y'],tC:[15,'C','Thermostat C'],
 F1:[11,'','Float switch, in'],F2:[12,'','Float switch, out'],H1:[12,'','High-pressure switch, in'],H2:[13,'','High-pressure switch, out'],P1:[13,'','Low-pressure switch, in'],P2:[14,'','Low-pressure switch, out'],
 A1:[14,'A1','Contactor coil, A1'],A2:[15,'A2','Contactor coil, A2'],GND:[0,'GND','Ground lug']};
/* Each wire: from, to, color, ohms */
const LINE=.004,CTRL=.06,WIRES={
 w1:['DT1','L1','black',LINE],w2:['DT2','L2','red',LINE],w3:['L1','XP1','black',CTRL],w4:['L2','XP2','orange',CTRL],
 w5:['XR','R','red',CTRL],w6:['XC','C','blue',CTRL],w7:['R','tR','red',CTRL*3],w8:['tY','Y','yellow',CTRL*3],w9:['tG','G','green',CTRL*3],w10:['C','tC','blue',CTRL*3],
 w11:['Y','F1','yellow',CTRL],w12:['F2','H1','yellow',CTRL],w13:['H2','P1','yellow',CTRL],w14:['P2','A1','yellow',CTRL],w15:['A2','C','blue',CTRL],
 w16:['T1','MC','black',LINE],w17:['T2','MR','red',LINE],w18:['T2','KC','purple',LINE],w19:['KH','MS','blue',LINE],
 w20:['T1','BK','black',LINE*4],w21:['KC','WH','white',LINE*4],w22:['BN','KF','brown',LINE*4]};
/* Every switch: from, to */
const SWITCHES={leg1:['U1','DL1'],leg2:['U2','DL2'],d1:['DL1','DT1'],d2:['DL2','DT2'],stat:['tR','tY'],statG:['tR','tG'],float:['F1','F2'],hps:['H1','H2'],lps:['P1','P2'],k1:['L1','T1'],k2:['L2','T2'],overload:['MC','MX']};
const LIMITS={float:.6,high:610,low:50,pullIn:18,dropOut:12};
const NODES=[...Object.keys(TERMINALS).filter(n=>n!=='GND'),'U1','U2','MX'],AT=Object.fromEntries(NODES.map((n,i)=>[n,i]));

/* ---------- motors ----------
   R1 X1 the run winding, Ra Xa the start winding, R2 X2 the rotor, Xm the iron, a the turns ratio. All in ohms at 60 Hz. */
const MOTORS={
 comp:{poles:2,R1:.7,X1:1.2,R2:1.24,X2:1.16,Xm:33,a:1.33,Ra:3.1,Xa:.25,uF:45,full:6.65,stick:1.15,fan:false},
 fan:{poles:6,R1:32.6,X1:32.9,R2:57.1,X2:30.4,Xm:273,a:1.284,Ra:89.5,Xa:5.1,uF:5,full:1.2,stick:.3,fan:true}};
/** The two windings as seen from outside, at slip s (1 is standing still). One field turns with the rotor and one turns against it. */
function windings(m,s,o={}){
 const f=times(par(c(0,m.Xm),c(m.R2/s,m.X2)),.5),b=times(par(c(0,m.Xm),c(m.R2/(2-s),m.X2)),.5),S=add(f,b),D=sub(f,b),jD=c(-D.im*m.a,D.re*m.a);
 return{f,b,mm:add(c(m.R1+(o.run?1e12:0),m.X1),S),aa:add(c(m.Ra+(o.start?1e12:0),m.Xa),times(S,m.a*m.a)),ma:c(-jD.re,-jD.im),am:jD}}
/** Twist, in newton meters, from the two winding currents. */
function twist(m,z,Im,Ia){const p=mag(Im),q=m.a*mag(Ia);return((p*p+q*q)*(z.f.re-z.b.re)+2*p*q*(z.f.re+z.b.re)*Math.sin(Math.atan2(Ia.im,Ia.re)-Math.atan2(Im.im,Im.re)))/(4*PI*60/m.poles)}
/** A motor on its own, straight across `volts`, with `uF` in the start winding wire. Give a slip, or leave it out and it finds its own speed. */
function motor(kind,o={}){
 const m={...MOTORS[kind],...(o.with||{})},V=o.volts??240,uF=o.uF??m.uF,broken=o.broken||{},top=120*60/m.poles;
 const at=s=>{const z=windings(m,s,broken),aa=add(z.aa,c(0,uF>1e-4?-1e6/(W*uF):-1e9)),d=sub(mul(z.mm,aa),mul(z.ma,z.am)),v=c(V),Im=div(sub(mul(v,aa),mul(z.ma,v)),d),Ia=div(sub(mul(z.mm,v),mul(z.am,v)),d);return{Im,Ia,T:twist(m,z,Im,Ia)}};
 const need=s=>load(m,s,o.load??1);let s=o.slip,start=at(1).T,state='run';if(V<1)return{state:'off',rpm:0,slip:1,amps:0,capV:0,startA:0,runA:0,lead:0,torque:0,startTorque:0,watts:0,top};
 if(s===undefined){if(Math.abs(start)<(o.stick??m.stick)){s=1;state='locked'}else{for(s=1;s>.004&&at(s).T>=need(s);s-=.004);s=Math.min(1,s+.002);if(s>.72)state='locked'}}
 const r=at(s),I=add(r.Im,r.Ia),turn=((deg(r.Ia)-deg(r.Im))%360+540)%360-180;
 return{state,slip:s,rpm:top*(1-s),top,amps:mag(I),runA:mag(r.Im),startA:mag(r.Ia),capV:uF>1e-4?mag(r.Ia)*1e6/(W*uF):0,lead:turn,torque:r.T,startTorque:start,watts:V*I.re,Im:r.Im,Ia:r.Ia,m}}
/** What the load asks for. A fan asks for more the faster it goes. A scroll starts easy and loads up. */
const load=(m,s,k)=>m.fan?m.stick*.35+(m.full*k-m.stick*.35)*Math.pow((1-s)/.896,2):m.stick*.55+(m.full*k-m.stick*.55)*(1-s)*(1-s);

/* ---------- solving every point at once ---------- */
/** Fill a grid of admittances from a list of pieces, tie each loose island to zero, and solve. Pieces: {a,b,y} or {p:[a,b],s:[a,b],Y:[[..],[..]]}, sources: {at,i}. */
function solve(list,into){
 const n=NODES.length,re=new Float64Array(n*n),im=new Float64Array(n*n),xr=new Float64Array(n),xi=new Float64Array(n),up=Array.from({length:n+1},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},join=(a,b)=>{up[find(a)]=find(b)},ix=q=>q==='GND'?-1:AT[q],put=(a,b,y)=>{if(a>=0&&b>=0){re[a*n+b]+=y.re;im[a*n+b]+=y.im}};
 for(const e of list){if(e.Y){const [p,q]=e.p.map(ix),[u,v]=e.s.map(ix),P=[[p,1],[q,-1]],S=[[u,1],[v,-1]],K=[P,S];for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(const [a,k] of K[i])for(const [b,l] of K[j])put(a,b,times(e.Y[i][j],k*l));join(p<0?n:p,q<0?n:q);join(u<0?n:u,v<0?n:v);continue}
  const a=ix(e.a),b=ix(e.b);put(a,a,e.y);put(b,b,e.y);const m=times(e.y,-1);put(a,b,m);put(b,a,m);join(a<0?n:a,b<0?n:b)}
 for(const s of into){const a=ix(s.at);if(a>=0){xr[a]+=s.i.re;xi[a]+=s.i.im}}
 const home=[],g=find(n);for(let i=0;i<n;i++){home[i]=find(i);if(home[i]===i&&i!==g)re[i*n+i]+=1}
 for(let k=0;k<n;k++){let best=k,top=0;for(let r=k;r<n;r++){const d=re[r*n+k]*re[r*n+k]+im[r*n+k]*im[r*n+k];if(d>top){top=d;best=r}}if(top<1e-60)continue;
  if(best!==k){for(let j=k;j<n;j++){let t=re[k*n+j];re[k*n+j]=re[best*n+j];re[best*n+j]=t;t=im[k*n+j];im[k*n+j]=im[best*n+j];im[best*n+j]=t}let t=xr[k];xr[k]=xr[best];xr[best]=t;t=xi[k];xi[k]=xi[best];xi[best]=t}
  const pr=re[k*n+k],pi=im[k*n+k],d=pr*pr+pi*pi;for(let r=k+1;r<n;r++){const ar=re[r*n+k],ai=im[r*n+k];if(!ar&&!ai)continue;const fr=(ar*pr+ai*pi)/d,fi=(ai*pr-ar*pi)/d;for(let j=k;j<n;j++){const br=re[k*n+j],bi=im[k*n+j];if(!br&&!bi)continue;re[r*n+j]-=fr*br-fi*bi;im[r*n+j]-=fr*bi+fi*br}xr[r]-=fr*xr[k]-fi*xi[k];xi[r]-=fr*xi[k]+fi*xr[k]}}
 for(let k=n-1;k>=0;k--){let sr=xr[k],si=xi[k];for(let j=k+1;j<n;j++){const br=re[k*n+j],bi=im[k*n+j];if(!br&&!bi)continue;sr-=br*xr[j]-bi*xi[j];si-=br*xi[j]+bi*xr[j]}const pr=re[k*n+k],pi=im[k*n+k],d=pr*pr+pi*pi;xr[k]=d?(sr*pr+si*pi)/d:0;xi[k]=d?(si*pr-sr*pi)/d:0}
 return{V:q=>q==='GND'?c(0):c(xr[AT[q]],xi[AT[q]]),same:(a,b)=>find(a==='GND'?n:AT[a])===find(b==='GND'?n:AT[b])}}

/* Control transformer, 240 to 24 V, 40 VA. Turns ratio, winding ohms, and the iron. Like a real one it reads near 26 with a light load and is down to 24.0 volts when it carries its full 1.67 amps. */
const XF={n:240/26.56,Rp:58,Xp:22,Rs:.55,Xs:.22,Xm:9000,Rc:16000};
const invert=([[a,b],[d,e]])=>{const k=inv(sub(mul(a,e),mul(b,d)));return[[mul(e,k),mul(times(b,-1),k)],[mul(times(d,-1),k),mul(a,k)]]};
const COILS={coil:{dc:11,held:c(11,71),free:c(11,13.6)},relay:{dc:18,held:c(18,94)},stat:192};
const BASE={breaker:true,disconnect:true,call:false,fanOn:false,water:0,head:350,suction:130,capH:45,capF:5,open:[],shut:[],ground:false,load:1,va:0,jammed:false};

function run(given={}){
 const o={...BASE,...given},gone=new Set(o.open),stuck=new Set(o.shut),ok=k=>!gone.has(k);
 /** Which switches are closed right now, contactor aside. */
 const shut={leg1:o.breaker,leg2:o.breaker,d1:o.disconnect,d2:o.disconnect,stat:o.call,statG:o.call||o.fanOn,float:o.water<LIMITS.float,hps:o.head<LIMITS.high,lps:o.suction>LIMITS.low,overload:true};
 for(const k in shut)shut[k]=(shut[k]||stuck.has(k))&&ok(k);
 const broken={comp:{run:gone.has('run'),start:gone.has('start')},fan:{run:gone.has('fanRun'),start:gone.has('fanStart')}};
 /** Everything that carries current. dc:true gives what an ohmmeter sees. */
 function pieces(k,slip,dc){
  const L=[],p=(a,b,y)=>L.push({a,b,y}),r=x=>c(1/x),closed={...shut,k1:k,k2:k};closed.k1=(k&&ok('k1'))||stuck.has('k1');closed.k2=(k&&ok('k2'))||stuck.has('k2');
  for(const w in WIRES)if(ok(w))p(WIRES[w][0],WIRES[w][1],r(WIRES[w][3]));for(const s in SWITCHES)if(closed[s])p(SWITCHES[s][0],SWITCHES[s][1],r(/^(k|d|leg|over)/.test(s)?.002:.02));
  if(ok('coil'))p('A1','A2',dc?r(COILS.coil.dc):inv(k?COILS.coil.held:COILS.coil.free));if(ok('relay'))p('G','C',dc?r(COILS.relay.dc):inv(COILS.relay.held));p('tR','tC',r(COILS.stat));if(o.va)p('R','C',r(576/o.va));
  if(o.ground)p('MX','GND',r(4));
  if(dc){if(ok('primary'))p('XP1','XP2',r(XF.Rp));if(ok('secondary'))p('XR','XC',r(XF.Rs));for(const [q,M,S,X] of [['comp','MR','MS','MX'],['fan','WH','BN','BK']]){if(!broken[q].run)p(M,X,r(MOTORS[q].R1));if(!broken[q].start)p(S,X,r(MOTORS[q].Ra))}return L}
  const Zm=par(c(XF.Rc),c(0,XF.Xm)),z11=add(c(XF.Rp+(ok('primary')?0:1e12),XF.Xp),Zm),z12=times(Zm,1/XF.n),z22=add(c(XF.Rs+(ok('secondary')?0:1e12),XF.Xs),times(Zm,1/XF.n/XF.n));L.push({p:['XP1','XP2'],s:['XR','XC'],Y:invert([[z11,z12],[z12,z22]])});
  for(const [q,M,S,X] of [['comp','MR','MS','MX'],['fan','WH','BN','BK']]){const z=windings(MOTORS[q],slip[q],broken[q]);L.push({p:[M,X],s:[S,X],Y:invert([[z.mm,z.ma],[z.am,z.aa]])})}
  for(const [u,a,b] of [[o.capH,'KH','KC'],[o.capF,'KF','KC']])if(u>1e-4)p(a,b,c(0,W*u/1e6));return L}
 const feed=['U1','U2'].map((at,i)=>({at,y:c(1/.035),i:c((i?-120:120)/.035)})),fed=L=>[...L,...feed.map(f=>({a:f.at,b:'GND',y:f.y}))];
 const still={comp:1,fan:1};
 // First the control side, with the contacts open. Then let the plunger move if the coil is strong enough.
 let sol=solve(fed(pieces(false,still)),feed),coil=mag(sub(sol.V('A1'),sol.V('A2'))),pulled=!o.jammed&&ok('coil')&&coil>=LIMITS.pullIn;const weak=!pulled&&!o.jammed&&ok('coil')&&coil>LIMITS.dropOut;
 const slip={...still},M={};let list=pieces(pulled,slip);sol=solve(fed(list),feed);
 // Each motor finds its own speed from the volts it is given.
 for(const [q,m,x,u] of [['comp','MR','MX',o.capH],['fan','WH','BK',o.capF]]){const v=mag(sub(sol.V(m),sol.V(x))),wired=q==='comp'?ok('w19'):ok('w22');M[q]=motor(q,{volts:v<20?0:v,uF:wired?u:0,load:q==='comp'?o.load:1,broken:broken[q]});slip[q]=M[q].state==='off'?1:M[q].slip}
 if(pulled||stuck.has('k1')||stuck.has('k2')){list=pieces(pulled,slip);sol=solve(fed(list),feed)}coil=mag(sub(sol.V('A1'),sol.V('A2')));
 const by=Object.fromEntries(Object.keys(WIRES).filter(ok).map(w=>[w,times(sub(sol.V(WIRES[w][0]),sol.V(WIRES[w][1])),1/WIRES[w][3])])),flow=w=>by[w]||c(0);
 // Read the motors back from the solved circuit, so the numbers a student measures are the numbers shown.
 M.comp.amps=mag(flow('w16'));M.comp.startA=mag(flow('w19'));M.comp.capV=mag(sub(sol.V('KH'),sol.V('KC')));M.fan.amps=mag(flow('w20'));M.fan.startA=mag(flow('w22'));M.fan.capV=mag(sub(sol.V('KF'),sol.V('KC')));
 const LOW=new Set([10,11,12,13,14,15,16,17]),cache=new Map(),memo=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)};
 const S={...o,shut,pulled,weak,coil,comp:M.comp,fan:M.fan,gone,
  /** Volts, with the meter's own 10 megohms across the probes. */
  volts:(a,b)=>a===b?0:memo('v'+[a,b].sort(),()=>{const s=solve(fed([...list,{a,b,y:c(1e-7)}]),feed);return mag(sub(s.V(a),s.V(b)))}),
  live:(a,b)=>S.volts(a,b)>1,
  ohms:(a,b)=>a===b?0:memo('o'+[a,b].sort(),()=>{if(S.volts(a,b)>1||powered(a)||powered(b))return NaN;const s=solve(pieces(pulled,slip,true),[{at:a,i:c(1)},{at:b,i:c(-1)}]);return s.same(a,b)?mag(sub(s.V(a),s.V(b))):Infinity}),
  amps:w=>mag([].concat(w).reduce((t,k)=>add(t,flow(k)),c(0))),
  /** How far a point sits above its own common: C on the 24 volt side, ground on the line side. */
  hot(t){const low=LOW.has(TERMINALS[t]?.[0]),ref=low?'XC':'GND';return sol.same(t,ref)?mag(sub(sol.V(t),sol.V(ref))):0},
  wire(w){const [a,b]=WIRES[w],low=LOW.has(TERMINALS[a][0]);return{volts:ok(w)?Math.max(S.hot(a),S.hot(b)):S.hot(a),far:S.hot(b),amps:S.amps(w),low,net:TERMINALS[a][0]}},
  say(mode,a,b){if(mode==='amps'){const v=S.amps(a);return{v,text:v<.005?'0.0':v<9.95?v.toFixed(v<1?2:1):v.toFixed(1),unit:'A~'}}
   if(mode==='ohms'){const v=S.ohms(a,b);return{v,text:Number.isNaN(v)?'LIVE':v===Infinity||v>4e7?'OL':v<.2?'0.0':v<100?v.toFixed(1):v<1000?v.toFixed(0):(v/1000).toFixed(1)+'k',unit:'Ω',beep:v<30}}
   const v=S.volts(a,b);return{v,text:v<.05?'0.0':v.toFixed(1),unit:'V~'}}};
 /** Is there power on the piece of circuit this point belongs to? A point tied to ground is judged against ground; a loose island against itself. */
 const powered=t=>sol.same(t,'GND')?mag(sol.V(t))>1:NODES.some(n=>sol.same(n,t)&&mag(sub(sol.V(n),sol.V(t)))>1);
 return S}

/** Volts left on a capacitor after `sec` seconds with a resistor across it. */
const bleed=(volts,uF,ohms,sec)=>volts*Math.exp(-sec/(ohms*uF/1e6));
/** The run capacitor check used across the site: start winding amps × 2,652 ÷ volts across the capacitor. */
const microfarads=(amps,volts)=>amps*2652/volts;
/* The path of the 24 volt call, one terminal at a time, for hopping a probe along it. */
const PATH=['XR','R','tR','tY','Y','F1','F2','H1','H2','P1','P2','A1'];
const api={run,motor,windings,bleed,microfarads,TERMINALS,WIRES,SWITCHES,MOTORS,LIMITS,PATH,BASE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).circuit=api;
})(typeof window!=='undefined'?window:globalThis);
