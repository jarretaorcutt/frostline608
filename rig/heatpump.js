/* A 3-ton heat pump on a house, by the numbers. No pictures here.
   const n=Rig.heatpump.run({mode:'heat',outdoor:35,frost:.2,aux:'auto'});
   Output and COP follow a published single-stage unit: 35,400 Btu/h at 47 °F with a COP of 3.54, and 22,200 Btu/h at 17 °F with a COP of 2.48.
   The house is made up: it needs no heat at 65 °F and 800 Btu/h more for each degree below that. Its balance point comes out at 30 °F.
   Coil temperatures are ordinary working ones for each condition. Pressures come from the R-410A table in rig/cycle.js. */
(function(){
'use strict';
const C=typeof require==='function'&&typeof module!=='undefined'?require('./cycle.js'):window.Rig.cycle,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const HOT=[47,35400,3.54],COLD=[17,22200,2.48],LOSS=800,NONE=65,KW=3412.14,STRIP=5,CFM=1200,ENDS=65,LONGEST=10;
const line=(t,i)=>mix(COLD[i],HOT[i],(t-COLD[0])/(HOT[0]-COLD[0]));
/** Heat the unit can deliver at an outdoor temperature. Frost blocks air, so it costs output. */
const gives=(t,frost=0)=>Math.max(0,line(Math.min(t,62),1))*(1-.35*frost),cop=(t,frost=0)=>Math.max(1,line(Math.min(t,62),2))*(1-.25*frost),needs=t=>Math.max(0,(NONE-t)*LOSS);
/** The outdoor temperature where the two lines cross. */
const balance=()=>{let a=-20,b=62;for(let i=0;i<50;i++){const m=(a+b)/2;needs(m)>gives(m)?a=m:b=m}return(a+b)/2};
/** Heating: the outdoor coil has to run colder than the air outside, or no heat would come in. */
const coilOut=(t,frost=0)=>t-(9+.1*(t-17))-9*frost,coilIn=(t,room=70)=>room+23+12*clamp((t-17)/30,-.6,1.4);
const BASE={mode:'heat',outdoor:47,room:70,frost:0,aux:'auto',warm:0};
function run(o={}){
 const s={...BASE,...o},cooling=s.mode==='cool',defrost=s.mode==='defrost',off=s.mode==='off';let out,inn,btu=0,watts=0,aux=0,supply=s.room,need=needs(s.outdoor);
 if(off){out=s.outdoor;inn=s.room;return{...s,cooling:false,out,inn,suction:C.psat(Math.min(out,inn)),head:C.psat(Math.min(out,inn)),btu,watts,cop:0,need,short:need,aux,kw:0,supply,freezing:false}}
 if(cooling){out=s.outdoor+20;inn=45;btu=36000;watts=3100;supply=s.room-20;return{...s,cooling,out,inn,suction:C.psat(inn),head:C.psat(out),btu,watts,cop:btu/(watts*3.412),need:0,short:0,aux,kw:0,supply,freezing:false}}
 if(defrost){// The outdoor coil is the hot one now. Melting holds it near 32 until the ice is gone, then it warms and the control ends it.
  out=s.frost>.02?mix(46,34,s.frost):mix(46,ENDS,s.warm);inn=38;btu=-18000;watts=2300;aux=s.aux==='auto'?2:+s.aux;const heat=btu+aux*STRIP*KW;supply=s.room+heat/(1.08*CFM);return{...s,cooling:true,out,inn,suction:C.psat(inn),head:C.psat(out+16),btu,watts,cop:0,need,short:need-heat,aux,kw:aux*STRIP,supply,freezing:false}}
 out=coilOut(s.outdoor,s.frost);inn=coilIn(s.outdoor,s.room);btu=gives(s.outdoor,s.frost);const c=cop(s.outdoor,s.frost);watts=btu/(c*3.412);const short=Math.max(0,need-btu);aux=s.aux==='auto'?short>400?Math.min(3,Math.ceil(short/(STRIP*KW))):0:+s.aux;const kw=aux*STRIP;
 supply=s.room+(btu+kw*KW)/(1.08*CFM);return{...s,cooling:false,out,inn,suction:C.psat(out),head:C.psat(inn),btu,watts,cop:c,need,short,aux,kw,supply,freezing:out<32}}
const api={run,gives,cop,needs,balance,coilOut,HOT,COLD,ENDS,LONGEST,STRIP,KW,BASE};if(typeof window!=='undefined')(window.Rig=window.Rig||{}).heatpump=api;if(typeof module!=='undefined')module.exports=api;
})();
