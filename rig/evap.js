/* The rig: a live evaporative cooler on a house, and a small absorption chiller.
   const e=Rig.Evap.make({db:105,wb:68});     a dry afternoon.  Give rh instead of wb if that is what you have.
   e.set({rh:60}); e.now()                    air out, humidity, water used, how the room is doing ...
   e.set({mode:'indirect'})                   the house air passes on the dry side and picks up no water
   e.days(30)                                 a month of running. Without the bleed the minerals stay behind and crust the pad.
   e.set({bleed:.5})                          the bleed valve: false or 0 is shut, true or 1 is open, and part way works.
   Rig.Evap.absorb({heat:1,air:0})            a lithium bromide loop: heat in, cold out. Air leaking in spoils the vacuum.

   A teaching model. The rule at its heart is the one in the written lesson:
     air out = dry bulb - effectiveness x (dry bulb - wet bulb)
   Moist air follows the ASHRAE psychrometric equations at sea level. tests/rig_evap.js checks the lesson's worked examples. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ATM=14.696;
const pws=t=>{const c=(t-32)/1.8;return .088649*Math.exp(17.62*c/(243.12+c))},wsat=t=>{const p=pws(t);return .62198*p/(ATM-p)};
/** Pounds of water in each pound of dry air, from dry bulb and wet bulb. */
const wetness=(db,wb)=>Math.max(0,((1093-.556*wb)*wsat(wb)-.24*(db-wb))/(1093+.444*db-wb));
const humid=(db,w)=>clamp(100*(w*ATM/(.62198+w))/pws(db),0,100),fromRh=(db,rh)=>{const p=pws(db)*rh/100;return .62198*p/(ATM-p)};
const seek=(f,a,b)=>{for(let i=0;i<44;i++){const m=(a+b)/2;f(m)>0?b=m:a=m}return(a+b)/2};
const wetbulb=(db,w)=>seek(t=>wetness(db,t)-w,-20,db),dew=w=>seek(t=>wsat(t)-w,-40,120),enth=(db,w)=>.24*db+w*(1061+.444*db);
/** The rule. */
const after=(db,wb,eff)=>db-eff*(db-wb);

const BASE={db:105,wb:68,eff:.8,dry:.6,mode:'direct',cfm:4500,pump:true,fan:true,windows:1,bleed:true,scale:0,wet:1,ua:500,gain:5000};
function make(o={}){
 const s={...BASE,...o},w={days:0};
 const damp=v=>{if(v.rh!==undefined){s.wb=wetbulb(s.db,fromRh(s.db,v.rh));delete s.rh}else if(v.db!==undefined&&v.wb===undefined)s.wb=Math.min(s.wb,s.db)};damp(o);
 const api={s,w,set(v){Object.assign(s,v);damp(v);return api},
  /** Days of running. Water leaves and minerals stay. Bleeding some water off carries most of them away. */
  days(n=1){s.scale=clamp(s.scale+n*mix(.018,.0012,+s.bleed),0,1);w.days+=n;return api},
  now(){
   const wOut=wetness(s.db,s.wb),on=s.fan?1:0,water=s.pump?s.wet:0,pad=s.eff*(1-.62*s.scale)*water,direct=s.mode==='direct',eff=direct?pad:s.dry*(1-.5*s.scale)*water;
   const air=after(s.db,s.wb,eff),wAir=direct?wetness(air,s.wb):wOut;// a wet pad moves the air along its wet bulb line. A dry plate adds nothing.
   // A house with nowhere for air to leave pushes back, and little new air gets in.
   const cfm=on*s.cfm*mix(.22,1,s.windows),room=cfm>1?(1.08*cfm*air+s.ua*s.db+s.gain)/(1.08*cfm+s.ua):s.db+s.gain/s.ua,wRoom=cfm>1?wAir+3/(cfm*4.3):wOut+.002;
   const lb=on*s.cfm*(direct?mix(.22,1,s.windows):1)*4.3*Math.max(0,(direct?wAir:wetness(after(s.db,s.wb,.8),s.wb))-wOut);
   return{...s,rh:humid(s.db,wOut),dew:dew(wOut),w:wOut,out:air,drop:s.db-air,limit:s.wb,reach:eff*100,wOut:wAir,rhOut:humid(air,wAir),added:(wAir-wOut)*7000,flow:cfm,room,rhRoom:humid(room,wRoom),dewRoom:dew(wRoom),
    gph:lb/8.34,bled:lb/8.34/2*+s.bleed,minerals:s.bleed?3:3+Math.min(27,w.days*.6),days:w.days}}};
 return api}

/* ---------- absorption: a lithium bromide loop. The refrigerant is water. ---------- */
/** heat: 0 to 1, how hard the burner or steam is pushing. air: 0 to 1, how much has leaked in. pump: the solution pump. */
function absorb(o={}){
 const s={heat:1,air:0,pump:true,tower:85,load:1,...o},go=s.pump?clamp(s.heat,0,1):0,strong=go*(1-.75*clamp(s.air,0,1)),chilled=clamp(54-10*strong,44,54),evap=chilled-4+6*(1-strong),cond=s.tower+15*Math.max(.15,go);
 return{...s,gen:mix(s.tower+10,195,go),evap,cond,absorber:s.tower+15,chilled,back:54,low:pws(evap)+.35*s.air,high:pws(cond)+.35*s.air,vapor:strong,strong,rust:s.air}}
const api={make,absorb,after,wetness,wetbulb,humid,fromRh,dew,enth,pws,wsat,ATM};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).Evap=api;
})(typeof window!=='undefined'?window:globalThis);
