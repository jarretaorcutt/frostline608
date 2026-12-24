/* Rig.loop: hot water heat worked out as numbers. A boiler, one pump, two zones of baseboard and an expansion tank. No drawing here, so tests/rig_loop.js can check it in Node. Needs tank.js for how water grows.

   const n=Rig.loop.solve({outdoor,set,speed,z1,z2,fill,charge,...});    everything that follows from the conditions, once it has settled
     outdoor °F     set    water leaving the boiler, °F. null means just as hot as the house needs today      speed   of the pump, 0 to 1.2
     z1, z2         0 shut to 1 open, the downstairs and upstairs valves     air   0 to 1, air trapped upstairs     cold, fill   the water and the pressure it was filled at
     charge         air in the expansion tank, psi, set while no water pushes on it     warm   mean water temperature, if you want to say it yourself
   Rig.loop.top(psi,head,away)       pressure upstairs, with the pump on either side of the expansion tank
   const s=Rig.loop.make({...}); Rig.loop.step(s,seconds);               the same system through time: burner, aquastat, thermostats

   The house loses 60,000 Btu an hour at 0 °F outside, and its baseboards give that off with water at 170 °F on average. The pump moves 12 gallons a minute at full speed with both zones open, which is twice what the house needs. */
(function(root){
'use strict';
const K=typeof module==='object'&&module.exports?require('./tank.js'):root.Rig.tank;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ATM=14.7;
const SYS={gallons:18,tank:2,relief:30,ua:60000/70,room:70,design:170,burner:88000,limit:200,common:.015,zone:.1344},P={head:10.5,most:24,bend:1.6};
/** Btu an hour that `gpm` of water carries when it cools by dt. */
const carry=(gpm,dt)=>500*gpm*dt;
/** Feet of head the pump makes at a flow and a speed. The curve moves with speed the way the pump laws say. */
const head=(gpm,s=1)=>s<=0?0:Math.max(0,P.head*(s*s-Math.pow(gpm/P.most,P.bend)*Math.pow(s,2-P.bend)));
/** Flow through each zone. A valve that is part way shut, or a pocket of air, adds resistance. */
function flow({speed=1,z1=1,z2=1,air=0}){
 const open=[clamp(z1,0,1),clamp(z2,0,1)*(1-.97*clamp(air,0,1))],g=open.map(v=>v<=.001?0:v/Math.sqrt(SYS.zone)),sum=g[0]+g[1];if(speed<=0||sum<=0)return{gpm:0,gpm1:0,gpm2:0,head:head(0,Math.max(0,speed))};
 const R=SYS.common+1/(sum*sum);let lo=0,hi=P.most*speed;for(let i=0;i<50;i++){const q=(lo+hi)/2;head(q,speed)>R*q*q?lo=q:hi=q}const q=(lo+hi)/2;return{gpm:q,gpm1:q*g[0]/sum,gpm2:q*g[1]/sum,head:R*q*q}}
/** What one zone's baseboard gives off. Hotter water gives off more than its share, because warm air rises faster past the fins. */
const emit=mean=>30000*Math.pow(Math.max(0,mean-65)/(SYS.design-65),1.4),need=q=>65+(SYS.design-65)*Math.pow(Math.max(0,q)/30000,1/1.4);
/** Water in at `supply`, how much heat comes off and how cool it goes back. */
function zone(supply,gpm){if(gpm<=.01)return{q:0,ret:supply};let dt=10;for(let i=0;i<60;i++)dt=dt*.5+.5*Math.min(supply-65,emit(supply-dt/2)/(500*gpm));dt=Math.max(0,dt);return{q:carry(gpm,dt),ret:supply-dt}}
/** Pressure with the water at a mean temperature. The air in the tank is the only thing that gives. */
function pressure({mean,cold=50,fill=12,charge=12,tank=SYS.tank,gallons=SYS.gallons}){
 const grown=Math.max(0,K.grow(gallons,cold,mean)),air=charge>fill?tank:tank*(charge+ATM)/(fill+ATM),held=tank-air,low=Math.max(fill,grown>.004?charge:fill),left=air-grown;
 const psi=tank<=0||left<=.02?400:(low+ATM)*air/left-ATM;return{grown,held,taken:tank>0?clamp((held+grown)/tank,0,1):0,free:psi}}
/** Pressure at the top of the house, 18 feet above the gauge. The pump cannot change the pressure where the tank joins. So a pump that pushes away from the tank adds pressure past it, and one that pushes toward the tank takes the same amount away. */
const top=(psi,ftHead=0,away=true)=>psi-(18-(away?.5:-.5)*ftHead)/2.31;
function solve(o={}){
 const s={outdoor:0,set:null,speed:1,z1:1,z2:1,air:0,cold:50,fill:12,charge:12,tank:SYS.tank,warm:null,burn:1,...o},f=flow(s),loss=SYS.ua*(SYS.room-s.outdoor),open=(s.z1>.01)+(s.z2>.01);
 let supply,ret,q1,q2;
 if(s.set===null){const each=Math.min(loss/2,45000),q=each*open,dt=f.gpm>.01?q/(500*f.gpm):0,m=need(each);supply=m+dt/2;ret=m-dt/2;q1=s.z1>.01?each:0;q2=s.z2>.01?each:0}
 else{supply=s.set;const a=zone(supply,f.gpm1),b=zone(supply,f.gpm2);q1=a.q;q2=b.q;ret=f.gpm>.01?supply-(q1+q2)/(500*f.gpm):supply}
 const mean=s.warm??(f.gpm>.01?(supply+ret)/2:supply),p=pressure({...s,mean}),heat=q1+q2;
 // A zone that can give off more than the house loses is on part of the time, and holds 70. One that cannot falls behind.
 const room=(q,z)=>z<=.01?null:Math.min(SYS.room,s.outdoor+q/(SYS.ua/2));
 return{...s,...f,supply,ret,drop:f.gpm>.01?supply-ret:0,mean,heat,q1,q2,loss,power:Math.pow(Math.max(0,s.speed),3)*100,room1:room(q1,s.z1),room2:room(q2,s.z2),keeps:heat>=loss*.985,condense:clamp((130-ret)/25,0,1),...p,psi:Math.min(SYS.relief,p.free),relief:p.free>=SYS.relief?1:0}}

/* ---------- through time ---------- */
const make=o=>{const s={outdoor:20,set:180,diff:15,speed:1,cold:50,fill:12,charge:12,tank:SYS.tank,water:50,room1:66,room2:66,stat1:70,stat2:70,level:1,firing:false,pump:true,minutes:0,...o};look(s);return s};
function look(s){s.z1=s.room1<s.stat1-.3?1:s.room1>s.stat1+.3?0:s.z1??0;s.z2=s.room2<s.stat2-.3?1:s.room2>s.stat2+.3?0:s.z2??0;s.running=s.pump&&(s.z1||s.z2)?1:0;Object.assign(s,flow({speed:s.running?s.speed:0,z1:s.z1,z2:s.z2}));const p=pressure({...s,mean:s.water});s.grown=p.grown;s.taken=p.taken;s.psi=Math.min(SYS.relief,p.free);s.relief=p.free>=SYS.relief?1:0;s.lowWater=s.level<.45;return s}
/** Let `sec` seconds go by. The burner answers to a call for heat, the aquastat, the high limit and the low-water cutoff. */
function step(s,sec){
 const lbs=SYS.gallons*8.33+28;let left=sec;while(left>0){const dt=Math.min(5,left);left-=dt;look(s);const call=s.z1||s.z2;s.firing=!!call&&!s.lowWater&&s.water<SYS.limit&&(s.firing?s.water<s.set:s.water<s.set-s.diff);
  const a=s.z1&&s.running?emit(s.water):0,b=s.z2&&s.running?emit(s.water):0;s.water=Math.max(55,s.water+((s.firing?SYS.burner:0)-a-b-(s.water-68)*18)*dt/3600/lbs);
  s.room1+=(a-SYS.ua/2*(s.room1-s.outdoor))*dt/3600/900;s.room2+=(b-SYS.ua/2*(s.room2-s.outdoor))*dt/3600/900;s.minutes+=dt/60}
 return look(s)}
const api={SYS,carry,head,flow,emit,need,zone,pressure,top,solve,make,step};
if(typeof module==='object'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).loop=api;
})(typeof window==='undefined'?globalThis:window);
