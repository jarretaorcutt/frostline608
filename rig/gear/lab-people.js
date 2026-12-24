/* Rig gear for a training lab, part 4: the people. Students in work shirts and safety glasses, and a teacher in a bright vest.
   Legs and arms are named parts, so whoever moves them can call handle.pose({legL,legR,armL,armR}) in radians. Sizes in inches, front toward +z.

   Rig.Lab.list('person',{shirt:'#1fa9c4',look:0..5,role:'teacher'})                                                              */
(function(){
'use strict';
const Lab=Rig.Lab,TONES=['#f0c8a4','#8a5a3c','#d9a074','#5f3d28','#e6b48c','#a9744f'],HAIR=['#5b3a22','#17110d','#2b1c12','#120d0a','#b98545','#2a1a10'],PANTS=['#2b3a48','#3a3f45','#27313b','#4a4238','#2f3d52','#33383d'];
Lab.make.person=(k,o)=>{
 const n=(o.look||0)%6,tone=['skinTone',TONES[n]],hair=['cloth',HAIR[n]],shirt=['cloth',o.shirt||'#1fa9c4'],pants=['cloth',PANTS[n]],boot=['rubber','#1b1f23'],teacher=o.role==='teacher';
 // Legs swing from the hip
 for(const [name,x] of [['legL',3.3],['legR',-3.3]]){const s=k.spin(name,[x,34,0],'x');
  s.tube(pants,[[0,.5,0],[x>0?.2:-.2,-16,.5],[0,-29,0]],2.75,{seg:9,steps:3,bend:6});s.box(boot,4.1,4.2,5,0,-31.3,-.5,{r:1});s.box(boot,4.1,2.6,10.6,0,-32.6,2.3,{r:1})}
 // Body
 k.lathe(pants,[[0,41],[5.9,41,.4],[6.5,35,2],[5.4,31.6,1.6],[0,31.4]],0,0,0,{seg:16});
 k.add(Rig.form.lathe([[0,58.6],[2.6,58.4,.6],[6.6,56.6,2.6],[7.9,50,4],[6.7,42,3],[6.5,39.4],[0,39.3]],{seg:18,steps:3}),shirt,0,0,0,null,[1,1,.66]);
 k.box(['rubber','#20262b'],12.6,1.5,8.6,0,40.2,0,{r:.6});
 if(teacher){k.add(Rig.form.lathe([[2.9,58.6],[6.9,56.9,2.6],[8.3,50,4],[7.2,42.4,2],[7.1,42]],{seg:18,steps:3}),['cloth','#c6ef3a'],0,0,0,null,[1,1,.69]);for(const y of [47.6,52.4])k.add(Rig.form.lathe([[8.1,y+1],[8.42,y+.8,.2],[8.36,y-.8,.2],[8,y-1]],{seg:18}),['plastic','#dfe6ea'],0,0,0,null,[1,1,.69])}
 k.rod(tone,2.05,4,0,59.6,.2,{seg:10});
 // Head, hair, safety glasses
 k.ball(tone,4.1,0,65.2,.4,{seg:16,scale:[.88,1.16,1]});k.box(tone,1.1,1.5,1.3,0,64.3,4.5,{r:.4});
 k.box(['smoked',{color:'#9fc4d4'}],7,2,1.1,0,65.9,4,{r:.45});for(const x of [-3.6,3.6])k.bit(['plastic','#22282d'],.3,.5,4.6,x,66.1,1.6);
 if(n%3===0){k.ball(hair,4.45,0,66.6,-.5,{seg:14,scale:[.92,1.02,1]})}
 else if(n%3===1){k.ball(hair,4.5,0,66.4,-.7,{seg:14,scale:[.94,1.02,.98]});k.ball(hair,2.1,0,68.4,-4.6,{seg:10})}
 else{k.ball(['cloth',o.role==='teacher'?'#1c3d52':'#2d5878'],4.55,0,67.2,.1,{seg:14,scale:[.92,.92,1.02]});k.box(['cloth','#24485f'],6.6,.5,3.6,0,68,5,{r:.24,rot:[.12,0,0]})}
 // Arms swing from the shoulder
 for(const [name,x] of [['armL',1],['armR',-1]]){const s=k.spin(name,[x*7.6,54.2,0],'x');s.ball(shirt,2.5,0,0,0,{seg:10,scale:[1,1.05,1]});s.tube(shirt,[[0,0,0],[x*.9,-6,0],[x*1,-11.6,.4]],2.2,{seg:8,steps:3,bend:4,caps:true});s.tube(tone,[[x*1,-11,.4],[x*.5,-17,1.4],[x*.1,-21,2.6]],1.35,{seg:8,steps:3,bend:4});s.ball(['rubber','#2e7d8c'],1.9,0,-22.2,3,{seg:9,scale:[.8,1.2,1]})}};
})();
