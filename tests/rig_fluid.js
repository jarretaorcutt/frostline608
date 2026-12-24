/* The refrigerant equations behind the live charts must agree with the reference library and with the pressures the lessons print.
   Run: node tests/rig_fluid.js
   The numbers below came from CoolProp 8.1.0 (coolprop.org), which carries the same published equations, on Dec 23, 2026. For R-410A it also carries
   a separate bubble line and dew line. The two are less than 1.3 psi apart up to 140 °F, and one curve has to fall between them. */
'use strict';
const assert=require('assert'),fluid=require('../rig/fluid.js'),C=require('../rig/cycle.js');let n=0;const ok=(v,m)=>{n++;assert(v,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${a} should be within ${d} of ${b}`);
/* sat: °F, psig at the first bubble, psig at the last drop, Btu/lb liquid and vapor, Btu/lb·°F liquid and vapor, ft³/lb liquid and vapor. gas: °F, psig, Btu/lb, Btu/lb·°F, ft³/lb. */
const REF={
 'R-134a':{sat:[[-40,-7.27,-7.27,0,97.1,0,.2314,.0113,5.7839],[-20,-1.8,-1.8,6.05,100.12,.014,.228,.01156,3.4449],[0,6.47,6.47,12.2,103.09,.0277,.2254,.01185,2.1579],[20,18.43,18.43,18.47,105.99,.041,.2234,.01217,1.4094],[40,35.05,35.05,24.87,108.78,.054,.2219,.01251,.9528],[60,57.41,57.41,31.43,111.45,.0668,.2207,.0129,.6625],[80,86.69,86.69,38.17,113.94,.0793,.2197,.01334,.471],[100,124.16,124.16,45.12,116.21,.0918,.2188,.01386,.3407],[120,171.17,171.17,52.35,118.18,.1043,.2179,.01446,.2493],[140,229.23,229.23,59.91,119.73,.1168,.2166,.01521,.1833]],
  gas:[[55,130,29.81,.0633,.0128],[170,391,71.92,.1356,.0166],[105,391,46.79,.0936,.0138],[60,35,113.13,.2305,1.0086],[140,124,126.47,.2366,.3898],[200,420,126.4,.2198,.0977],[90,300,41.6,.0847,.0135]]},
 'R-410A':{sat:[[-40,10.76,10.66,0,113,0,.2693,.0122,2.2918],[-20,26.34,26.19,6.69,115.24,.0155,.2624,.01255,1.4537],[0,48.44,48.22,13.52,117.29,.0306,.2563,.01295,.9587],[20,78.67,78.36,20.52,119.08,.0453,.2508,.01339,.6522],[40,118.79,118.36,27.75,120.56,.0599,.2456,.01391,.4546],[60,170.71,170.12,35.27,121.63,.0744,.2406,.01451,.3225],[80,236.51,235.74,43.17,122.17,.0889,.2353,.01525,.2311],[100,318.53,317.56,51.58,121.93,.1038,.2295,.01619,.1659],[120,419.47,418.31,60.77,120.48,.1194,.2224,.0175,.1176],[140,542.63,541.5,71.47,116.7,.1368,.2122,.01965,.0797]],
  gas:[[55,130,123.66,.2498,.4347],[170,391,141.02,.2578,.1764],[105,391,53.6,.107,.0164],[60,35,131.27,.2909,1.4664],[140,124,144.6,.2886,.584],[200,420,148.69,.2682,.179],[90,300,47.24,.0961,.0157]]}
};
ok(fluid('R-22')===null,'a refrigerant it does not know gives null, not a guess');
for(const name of fluid.names){const f=fluid(name),{sat,gas}=REF[name];
 for(const [t,pb,pd,hf,hg,sf,sg,vf,vg] of sat){const o=f.sat(t),m=`${name} at ${t} °F`;ok(o.p<=pb+.02&&o.p>=pd-.02,`${m}: ${o.p} psig should be between ${pd} and ${pb}`);near(o.hf,hf,.03,m+' liquid heat');near(o.hg,hg,.06,m+' vapor heat');near(o.sf,sf,.0002,m+' liquid entropy');near(o.sg,sg,.0002,m+' vapor entropy');near(o.vf/vf,1,.002,m+' liquid volume');near(o.vg/vg,1,.0025,m+' vapor volume')}
 for(const [t,p,h,s,v] of gas){const o=f.at(t,p),m=`${name} at ${t} °F and ${p} psig`;near(o.h,h,.02,m+' heat');near(o.s,s,.0002,m+' entropy');near(o.v/v,1,.004,m+' volume')}
 for(let t=-40;t<=140;t+=7)near(f.tsat(f.sat(t).p),t,.01,name+' there and back');
 const d=f.dome(),top=d.top;let i=0;for(const side of [d.liquid,d.vapor])for(i=1;i<side.length;i++)ok(side[i][1]>side[i-1][1],name+': the dome climbs all the way');ok(d.vapor.at(-1)[0]-d.liquid.at(-1)[0]<16&&top[0]>d.liquid.at(-1)[0]&&top[0]<d.vapor.at(-1)[0],name+': the two sides meet at the top');
 near(f.share(50,(f.sat(f.tsat(50)).hf+f.sat(f.tsat(50)).hg)/2),.5,.001,name+': half way between the edges is half vapor')}
// The pressures the lessons and the P-T drill print for R-410A, and the table the live machine runs on.
const f=fluid('R-410A');for(const [p,t] of [[107,35],[118,40],[130,45],[143,50],[296,95],[318,100],[341,105],[365,110],[391,115],[418,120]])near(f.sat(t).p,p,1,`the printed chart at ${t} °F`);
for(const [t,p] of C.CHART)if(t<=130)near(f.sat(t).p,p,1.2,`the live machine's chart at ${t} °F`);
// The loop of a real machine closes and adds up: heat in plus work is heat out, the squeeze climbs, and the valve gives nothing away.
for(const outdoor of [70,95,115])for(const set of [{},{charge:.7},{condAir:.5},{air:.5},{valves:.4}]){const now=C.run({outdoor,...set}),L=f.loop(now),m=`${outdoor} °F ${JSON.stringify(set)}`;near(L.picks+L.work,L.gives,1e-6,m+' heat in and work is heat out');near(L.four.h,L.three.h,1e-9,m+' the valve gives no heat away');ok(L.four.share>0&&L.four.share<.5,m+' part of it flashes at the valve: '+L.four.share);ok(L.squeeze.every((q,i,a)=>!i||q[1]>a[i-1][1]&&q[0]>a[i-1][0]-.6),m+' the squeeze climbs');ok(!L.one.liquid&&!L.two.liquid&&L.three.liquid,m+' vapor in, vapor out, liquid at the valve');
 const flow=now.btuh/L.picks,share=flow*L.work/(now.watts*3.412);near(flow*L.gives/(now.btuh+now.watts*3.412),1,.05,m+' the heat the condenser throws away matches the machine');ok(share>.78&&share<.97,m+` the refrigerant gets most of the compressor's power, never more than there is: ${share}`)}
console.log(`Refrigerant equations: ${n} checks, all sound.`);
