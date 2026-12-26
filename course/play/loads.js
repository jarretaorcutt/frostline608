// needs: air flow gear/indoor gear/ducts gear/people gear/house
/* Heating and cooling loads on a model house: every path heat takes, in Btu per hour, then the size of the unit. The written version is in src/course/part4.html. */
(()=>{
let S,F;// the model house, and the can of foam
const A=Rig.air,at=(x,y,z)=>[x/12,y/12,z/12],btu=x=>(Math.round(Math.abs(x)/10)*10).toLocaleString('en-US');
/** The house as its owner bought it, on a hot afternoon in July. */
const HOT={outdoor:95,outRh:40,indoor:75,hour:16,wind:7.5,wall:11,ceiling:19,pane:'two',gaps:150,people:4,watts:600,shade:0,clear:1,unit:2},COLD={...HOT,outdoor:20,outRh:70,hour:4,clear:0,people:0,watts:200};
/** How things stand when a step begins. */
function kit(arrows,props=[],o={}){F.visible=false;S.props(...(o.board?['panel']:[]),...props);S.arrows(arrows);S.trail(!!o.trail);S.breeze(!!o.wind);S.seal(0)}
/** The name of every layer, in the same order as the stack, each beside its own color. */
const LAYERS=[['damp air','#2f7fd6'],['air leaks','#93a8b5'],['warm glass','#6fb7e0'],['ceiling','#a35f3d'],['walls','#c98b52'],['people','#e0645c'],['lights, TV','#fff1b8'],['sun','#ffc933']];
const names=c=>LAYERS.forEach(([t,q],i)=>{const g=c.tag(S.stackAt,`<b style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;background:${q}"></b>${t}`,{bare:true,cls:'live'}),l=g.el.lastChild;g.el.firstChild.style.display='none';l.style.cssText=`left:0;top:${(i-3.5)*19}px;transform:translate(-100%,-50%);padding:1px 7px;font-size:12px;line-height:15px;border-radius:5px`});
const live=(c,k,t,o)=>c.tag(S.spot(k),t,{cls:'live',...o}),clock=v=>{const h=Math.floor(v),m=v%1?':30':'';return h===12?`12${m} noon`.replace(':30 noon',':30 p.m.'):`${h%12||12}${m} ${h<12?'a.m.':'p.m.'}`};
const LEFT={at:at(-9,37,0),yaw:-46,pitch:15,dist:7.6},FRONT={at:at(-9,38,0),yaw:-16,pitch:12,dist:7.8},WIDE={at:at(2.6,38,0),yaw:-13,pitch:13,dist:9.9};

Rig.lesson({
 slug:'loads',title:'Heating and cooling loads',look:'shop',view:LEFT,
 reads:{walls:['Through the walls',(c,n)=>btu(n.paths.walls),0,'Btu/h','high'],ceil:['Through the ceiling',(c,n)=>btu(n.paths.ceiling),0,'Btu/h','high'],west:['Sun through west glass',(c,n)=>btu(30*A.PANES[n.pane].shgc*n.rays.west*(1-n.shade)),0,'Btu/h','high'],sunny:['Sun through all the glass',(c,n)=>btu(n.paths.sun),0,'Btu/h','high'],leaks:['Through the leaks',(c,n)=>btu(n.paths.leaks),0,'Btu/h','high'],air:['Air leaking in','cfm',0,'cfm',''],load:['Whole load',(c,n)=>btu(n.load),0,'Btu/h','high'],size:['In tons',(c,n)=>n.tons.toFixed(2),2,'tons','']},
 build(c){const {rig}=c;S=c.sys=Rig.Gear.house();rig.add(S.group);S.attach(rig);
  const f=F=c.data.foam=Rig.Gear.foamGun();f.visible=false;rig.add(f)},
 done:'You can look at a house and tell where its load comes from.',
 end:'<p><b>Measure, do not guess.</b> Area, R-value, glass, leaks and people all turn into Btu per hour. Add them up, then pick the unit.</p><p>This model leaves some things out, like ducts in a hot attic. On a real job, use ACCA Manual J to work out the load and Manual S to pick the equipment.</p>',
 stops:[
 {title:'Where does it come in?',say:'<p>This house is cut open so you can see in. It is 4 in the afternoon in July, 95°F outside and 75°F inside. Heat is coming in everywhere at once.</p>',
  scene:{set:HOT,read:[]},start:()=>kit(null,[],{board:true}),
  pick:{ask:'Tap the part that lets in the most heat right now.',want:'westWindows',hint:'Look at where the sun is.',hints:{houseWalls:'The walls are big, but there is insulation inside them.',roof:'The attic is very hot, but insulation keeps most of that heat up there.',fluff:'That is insulation. It slows the heat down.',sill:'Leaks matter, and we will get to them. Something else lets in more.',southWindows:'Good thinking. Now look at which side the sun is on.',otherWindows:'Those are in the shade right now.'},list:['westWindows','houseWalls','roof','sill']},
  async play(c){const p=c.now().paths;S.arrows(['sun','walls','ceiling','leaks']);live(c,'sun',`sun <b>${btu(p.sun)}</b>`);live(c,'ceiling',`ceiling <b>${btu(p.ceiling)}</b>`);live(c,'walls',`walls <b>${btu(p.walls)}</b>`);live(c,'leaks',`leaks <b>${btu(p.leaks)}</b>`);c.tell('Each number is Btu per hour. A wider arrow carries more heat.');await c.fly({at:at(-7,38,0),yaw:-30,pitch:15,dist:8.2},1900);await c.wait(4200)},
  why:'<p>Sun through the west windows alone brings in more heat than all the walls and the ceiling together. All the heat that gets in is called the <b>cooling load</b>. The cooling has to take out every bit of it.</p>'},

 {title:'Heat runs downhill',say:'<p>Heat always moves from warm to cool. The room stays at 75°F. The arrows show heat coming through the walls.</p>',
  scene:{set:{...HOT,clear:0},read:['walls']},view:{at:at(-4,39,0),yaw:-18,pitch:12,dist:8.6},start:()=>kit(['walls'],[],{board:true}),
  slide:{ask:'Cool the day down until no heat moves through the walls.',label:'Outdoor temperature',min:40,max:95,step:1,from:95,unit:'°F',key:'outdoor',best:75,goal:(v,n)=>v>=74&&v<=76||(v>76?`Still coming in, ${btu(n.paths.walls)} Btu per hour.`:'Now the heat is running out. You went past the spot.')},
  async play(c){c.tell('Now make it January.');await c.wait(1200);await c.set({outdoor:20},2800);live(c,'walls',`<b>${btu(c.now().paths.walls)}</b> going out`);await c.wait(3200)},
  why:'<p>With 75°F on both sides, nothing moves. The bigger the <b>temperature difference</b>, the more heat moves, and in winter it runs the other way. That is why every load starts with two numbers: outdoors and indoors.</p>'},

 {title:'Fill the wall',say:'<p>This is a piece of the wall at full size, with the outdoors on the left. <b>R-value</b> tells how well it holds back heat. With nothing between the studs, the wall is about R-4.</p>',
  scene:{set:{...HOT,wall:4},read:['walls']},view:{at:at(21,37,9),yaw:-42,pitch:13,dist:3.9},start:()=>kit(['slice'],['slice']),
  slide:{ask:'Add insulation until the walls let in less than 1,000 Btu per hour.',label:'Insulation',min:4,max:22,step:1,from:4,show:v=>'R-'+Math.round(v),key:'wall',best:19,goal:(v,n)=>n.paths.walls<1000||`${btu(n.paths.walls)} Btu per hour. Keep adding.`},
  async play(c){c.tag(at(23.4,43.8,13),'R-4 to R-8 saved <b>2,260</b>',{cls:'live'});await c.wait(2200);c.tag(at(18.2,42.4,3.4),'R-16 to R-20 saved <b>226</b>',{cls:'live'});await c.wait(3600)},
  why:'<p>The first layer does the most. Going from R-4 to R-8 cut the heat in half. Going from R-16 to R-20 saved only 226 Btu per hour. Fill an empty wall before you add more to a full one.</p>'},

 {title:'Do the math',say:'<p>Every solid part works the same way: <b>area ÷ R × temperature difference</b>. This ceiling is 1,008 square feet at R-19. The sun has heated the attic to 116°F. The room is 75°F.</p>',
  scene:{set:HOT,read:[]},view:{at:at(-18,40,4),yaw:-20,pitch:20,dist:5.4},start:()=>kit(['ceiling']),
  ask:{q:'How much heat comes down through the ceiling?',a:['About 1,100 Btu per hour','About 2,200 Btu per hour','About 41,000 Btu per hour'],c:1,why:['That uses 95°F, the air outside. The attic is hotter than that.','','That leaves out the insulation. Divide by 19.']},
  async play(c){const t=live(c,'ceiling','1,008 ÷ 19 × 41 = <b>2,175</b>');await c.wait(3000);c.tell('Now double the insulation.');await c.set({ceiling:38},2200);t.set(`R-38 lets in <b>${btu(c.now().paths.ceiling)}</b>`);await c.wait(3000)},
  why:'<p>The attic is hotter than the air outside, so the ceiling lets in more than you might expect. Twice the R-value let in half the heat. You will also see <b>U-value</b>. It is 1 ÷ R, so lower is better.</p>'},

 {title:'Follow the sun',say:'<p>Glass is different. Sunlight goes right through it and turns into heat inside. The front of this house faces south, so the left side faces west.</p>',
  scene:{set:{...HOT,hour:8},read:['west']},view:{at:at(-12,41,0),yaw:-36,pitch:12,dist:8.8},start:()=>kit(['sun'],[],{trail:true}),
  slide:{ask:'Find the time when the sun hits the west windows hardest.',label:'Time of day',min:6,max:20,step:.5,from:8,show:clock,key:'hour',best:16,goal:v=>v>=15.5&&v<=16.5||(v<12?'The sun is on the other side of the house. Keep going.':v<15.5?'Better. It gets stronger yet.':'The sun is getting low and weak. Go back a little.')},
  async play(c){live(c,'sun','low sun, straight in');await c.wait(3600)},
  why:'<p>West windows get their strongest sun around 4 p.m. by the sun, about 5 on a summer clock. That is the hottest part of the day. At noon the July sun is so high that the south windows get much less. Turn the same house around and the load changes.</p>'},

 {title:'Read the label',say:'<p>These windows are all the same size. <b>U-factor</b> tells how fast heat goes through the glass. <b>Solar gain</b> is the share of the sun’s heat that gets in.</p>',
  scene:{set:HOT,read:[]},view:{at:at(29,36.6,6),yaw:-6,pitch:6,dist:3.5},start:()=>kit(null,['panes']),
  pick:{ask:'Tap the best one for a west wall in a hot place.',want:'paneLow',hint:'Lower is better here, for both numbers.',hints:{paneOne:'It lets in 80% of the sun’s heat, and it leaks the most.',paneTwo:'Better, but it still lets in 65% of the sun’s heat.'},list:['paneOne','paneTwo','paneLow']},
  async play(c){await c.fly({at:at(-10,38,0),yaw:-42,pitch:15,dist:7.6},1700);S.arrows(['sun']);const t=live(c,'sun',`sun <b>${btu(c.now().paths.sun)}</b>`);await c.wait(1500);c.tell('New windows, all the way around.');await c.set({pane:'low'},1600);t.set(`sun <b>${btu(c.now().paths.sun)}</b>`);await c.wait(3200)},
  why:'<p>This <b>low-E</b> coating turns away much of the sun’s heat and still lets in light. Here it cut the sun load from 7,130 to 3,290. Where winters are long, sun through south glass is free heat, so choose for your climate.</p>'},

 {title:'Close the gap',say:'<p>Outdoor air sneaks in where the wall sits on the floor. In July that air is hot, and it is damp too.</p>',
  scene:{set:HOT,read:['air','leaks']},view:{at:at(-4,37,6),yaw:-5,pitch:14,dist:6.2},start:c=>{kit(['leaks'],[],{wind:true});const f=c.data.foam;f.visible=true;f.position.set(16/12,33.7/12,17/12);f.rotation.x=.95},
  place:{ask:'Bring the foam to the gap that should be sealed.',tool:c=>c.data.foam,spots:()=>({sill:at(-11,31.8,10.6),roofVent:at(-5,44,2.8)}),names:{sill:'The gap under the wall',roofVent:'The vent on the roof'},want:'sill',hints:{roofVent:'Never seal a roof vent. It lets heat and damp air out of the attic.'},grip:'Foam',turn:(k,tool)=>{tool.rotation.x=k?0:.95}},
  async play(c){const f=c.data.foam,x=f.position.x;await c.go(2200,t=>{S.seal(t);f.position.x=x+t*15.2/12});f.visible=false;await c.set({gaps:75},1500);live(c,'leaks',`leaks cut to <b>${btu(c.now().paths.leaks)}</b>`);await c.wait(3000)},
  why:'<p>That cut the leaks in half, from 122 to 61 <b>cfm</b>. If the house burns gas or oil, have the vents tested after you seal it, and put in a carbon monoxide alarm. A quiet alarm does not prove the air is safe. Leak heat is <b>1.08 × cfm × temperature difference</b> near sea level. Taking the water out of that damp air is extra work for the coil, about as much again.</p>'},

 {title:'A windy night',say:'<p>January, 20°F, and the gap is open again. On this calm night the leaks cost about 8,100 Btu per hour.</p>',
  scene:{set:{...COLD,wind:0},read:['leaks','walls']},view:{at:at(-6,39,2),yaw:-14,pitch:12,dist:8.2},start:()=>{kit(['leaks','walls'],[],{wind:true,board:true})},
  slide:{ask:'Raise the wind until the leaks cost twice as much.',label:'Wind',min:0,max:30,step:1,from:0,unit:'mph',key:'wind',best:20,goal:(v,n)=>v>=20&&v<=23||(v<20?`${btu(n.paths.leaks)} Btu per hour. Not double yet.`:'That is past double. Come back a little.')},
  async play(c){live(c,'leaks',`leaks <b>${btu(c.now().paths.leaks)}</b>`);live(c,'walls',`walls <b>${btu(c.now().paths.walls)}</b>, no change`);await c.wait(4200)},
  why:'<p>Wind pushes air in on one side of a house and pulls it out on the other. The walls lost about the same heat as before, but the leaks doubled. That is why a drafty house is so hard to heat on a windy night.</p>'},

 {title:'Company is coming',say:'<p>Back to July. The stack shows the whole load, with one layer for each path. The marks are <b>tons</b>. One ton is 12,000 Btu per hour.</p>',
  scene:{set:HOT,read:['load','size']},view:{at:at(-3,37.5,0),yaw:-15,pitch:14,dist:8},start:c=>{kit(null,['stack']);S.goal(true);names(c)},
  slide:{ask:'Invite people until the load reaches 2 tons.',label:'People inside',min:4,max:12,step:1,from:4,key:'people',best:10,goal:(v,n)=>n.tons>=2||`${n.tons.toFixed(2)} tons. There is room for more.`},
  async play(c){const n=Math.round(c.now().people);c.tag('family',`${n} people add <b>${btu(n*450)}</b>`,{cls:'live'});await c.wait(4000)},
  why:'<p>A person doing desk work gives off about 450 Btu per hour. About 250 of that warms the air, and the rest is moisture. Lights and TVs turn all their power into heat. 1,000 watts is 3,413 Btu per hour.</p>'},

 {title:'Pick the unit',say:'<p>The company went home. On the hottest afternoon this house takes in about 21,500 Btu per hour. That is 1.8 tons.</p>',
  scene:{set:HOT,read:['load','size']},view:{at:at(28,36,3),yaw:-10,pitch:11,dist:5.4},start:()=>kit(null,['stack','units']),
  pick:{ask:'Tap the unit that fits.',want:'unit2',hint:'It should be a little bigger than the load.',hints:{unit15:'18,000 is less than the load. The house would warm up on the hottest days.',unit4:'That is more than twice the load. The next step shows what goes wrong.'},list:['unit15','unit2','unit4']},
  async play(c){S.props('units','dial');c.tell('On the hottest afternoon it runs most of the hour. That is what you want.');await c.fly({at:at(32,38,2),yaw:-10,pitch:11,dist:5.4},1300);await c.wait(4600)},
  why:'<p>Two tons is 24,000 Btu per hour, about 12% over the load. For a unit with one speed, the usual limit is 15 to 20% over. The tons on the label are only a name, so check the maker’s table at your outdoor temperature.</p>'},

 {title:'Twice the size',say:'<p>Somebody put in the 4 ton unit to be safe. On the dial, blue means it is running. It runs for 9 minutes, then sits for 11.</p>',
  scene:{set:{...HOT,unit:4},read:[]},view:{at:at(33,38,2),yaw:-14,pitch:10,dist:5.3},start:()=>kit(null,['big','dial']),
  ask:{q:'What will the people inside notice?',a:['The house never gets cool','The house is cool but feels damp','The power bill drops by half'],c:1,why:['It has more than enough cooling. It gets there too fast.','','Starting over and over wastes power. Nothing about it saves half.']},
  async play(c){c.tag(at(40.4,51.5,-8),'three starts every hour',{cls:'live'});await c.wait(5600)},
  why:'<p>A coil needs time to get wet and start to drip. When the unit stops early, the water on the coil dries back into the room. All those starts are hard on the compressor too. Bigger is not safer.</p>'},

 {title:'Fix the house first',say:'<p>The unit is worn out, and the owner can pay for one more job. A smaller unit costs less, and it runs long enough to dry the air.</p>',
  scene:{set:HOT,read:['load','size']},view:{at:at(-3,37.5,0),yaw:-38,pitch:16,dist:8.1},start:c=>{kit(null,['stack']);names(c)},
  pick:{ask:'Tap the job that lets a 1½ ton unit carry this house.',want:['westWindows','southWindows','otherWindows'],hint:'Which path was the biggest?',hints:{sill:'Close. Sealing the gaps gets it down to 1.56 tons.',fluff:'Twice the attic insulation only gets it down to 1.70 tons.',houseWalls:'R-22 walls would only get it down to 1.72 tons.',roof:'A new roof does not change much under all that insulation.'},list:['westWindows','sill','fluff']},
  async play(c){const t=c.tag('heatStack',`<b>${c.now().tons.toFixed(2)}</b> tons`,{cls:'live',dy:-92});await c.wait(1300);await c.set({pane:'low',unit:1.5},2600);t.set(`<b>${c.now().tons.toFixed(2)}</b> tons`);await c.wait(3600)},
  why:'<p>New low-E windows took about 4,300 Btu per hour off the load, so now 1½ tons is enough. Shade over the west glass helps in the same way. Each time the house changes, run the numbers again.</p>'},

 {title:'Four in the morning',say:'<p>It is January, 20°F, and there is no sun. Heat is leaving by every path. A wider arrow carries more heat.</p>',
  scene:{set:COLD,read:[]},view:{at:at(-6,38,3),yaw:-17,pitch:13,dist:7.4},start:()=>kit(['leaks','walls','windows','ceiling'],[],{board:true}),
  order:{ask:'Tap the four ways heat gets out, from the most to the least.',want:['sill','houseWalls','southWindows','ceilingBoard'],hint:'Compare the arrows.',hints:{houseWalls:'There is a wider arrow than that one.',southWindows:'The glass is small next to the walls. Compare the arrows.',ceilingBoard:'The ceiling has the thickest insulation, so it loses the least.',westWindows:'Right idea. Use the south windows, the ones with the arrow.',fluff:'Right idea. Tap the ceiling board under it.'}},
  async play(c){const p=c.now().paths;for(const [k,t] of [['leaks','leaks'],['walls','walls'],['windows','glass'],['ceiling','ceiling']]){live(c,k,`${t} <b>${btu(p[k])}</b>`);await c.wait(700)}await c.wait(3400)},
  why:'<p>With the sun gone, the leaks are the biggest loss. A furnace is sized for a night like this one. Nobody counts on the sun, the lights or the people, because they may not be there.</p>'}
 ]});
})();
