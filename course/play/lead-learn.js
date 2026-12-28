// needs: gear/people place gear/osha-lead-learn
/* It almost happened: a pipe comes off a rack and hits nobody. A lead makes it safe, finds out why, fixes the cause and tells the crew. A lesson of the OSHA 30 tutor, construction and general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],ease=t=>t*t*(3-2*t);
const BASE={top:'edge',fallen:1,stops:'none',fold:0,bucket:1,wet:1,tape:0,tents:0,ideas:0,truck:[206,-24],driver:0,lift:0,bundle:null,board:null,stamps:0,placed:0,root:0,card:0,crossed:0,marks:2,told:0,aid:0,logged:0,people:{}};
const put=(c,s={})=>{for(const [o,h] of [[c.S.card,c.S.homes.card],[c.S.box,c.S.homes.box]]){o.visible=false;o.position.set(...h)}c.S.set({...BASE,...s},true);c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>a[k][i]+(q-a[k][i])*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh();c.rig.shade()},'line')};
const set=(c,v)=>{c.S.set(v);c.refresh();c.rig.shade()};
/** The shop after it was made safe, and after it was fixed. */
const SAFE={top:'safe',tape:1},FIXED={top:'safe',fallen:0,stops:'fold',bucket:0,wet:0};
const SHOP={at:F(26,50,-70),yaw:17,pitch:9,dist:24},RACK={at:F(-34,62,-60),yaw:26,pitch:6,dist:13.5},BOARD={at:F(-200,67,-156),yaw:0,pitch:2,dist:13.6},TABLE={at:F(-200,33,-76),yaw:0,pitch:33,dist:8.6};

Rig.lesson({
 slug:'lead-learn',title:'It almost happened',watch:'Watch what happens.',
 view:SHOP,
 reads:{},
 build(c){const g=Rig.Gear.llShop();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'llShop');c.rig.tick((dt,t)=>c.S.tick(dt,t))},
 done:'Nobody got hurt, and now nobody will get hurt this way.',
 end:'<p>On your next shift, ask one person on your crew: “What almost happened to you this week?” Then say thank you, go and look at it together, and fix one thing before you go home. Tell that person when it is done.</p>',
 stops:[
 {title:'It missed everybody',say:'<p>Tuesday, 9:40. A loud crash. The forklift set a load on the rack, and two pipes rolled off. They hit nobody. Amina wants to pick them up. You are the lead.</p>',
  scene:{read:[]},view:{at:F(8,56,-62),yaw:20,pitch:8,dist:19},start:c=>put(c,{people:{amina:[72,-32,-1.5,'hips'],tomasz:[150,30,-2.2,'stand']}}),
  pick:{ask:'It is not over yet. Tap what can still hurt somebody.',want:'llHang',hint:'Do not look at the floor. What could come down next?',hints:{llPipes:'They have come to rest. Look up. Could another one come down?',llLow:'Each of those arms has a red stop at its end. Look higher.',llBare:'Good eye, there is no stop. And what lies right there?',llTruck:'It is parked, with its forks down. Look at the rack.',llTracks:'They tell you something. But what can still fall?',llBucket:'Remember that bucket. First, what can still fall?',llAmina:'Amina is the one who could get hurt. By what?',llRackSign:'Good to know. But what can still fall?'},list:['llHang','llPipes','llLow','llTruck','llBucket']},
  async play(c){set(c,{people:{amina:[152,-62,-1.7,'stand'],tomasz:[172,-88,-1.6,'stand'],kofi:[146,-14,-2,'stand']}});c.tell('“Everybody back. Is anybody hurt?”');await c.wait(2300);set(c,{tape:1});await c.fly({at:F(48,50,-60),yaw:14,pitch:10,dist:26},1700);c.tell('Cones and tape around all of it. Nobody goes in to clean up.');await c.wait(2900)},
  why:'<p>The first minutes have an order. <b>People first:</b> get them out, and ask each one if they are hurt. <b>Then the next fall:</b> what is loose now? <b>Then the line:</b> tape, so nobody walks in or cleans up. Only after that do you ask why.</p>'},

 {title:'Who has to be told?',say:'<p>OSHA wants to hear about a death within <b>8 hours</b>. For a hospital stay, a lost eye or an amputation it is <b>24 hours</b>. Here are four things that happened at work last month.</p>',
  scene:{read:[]},view:BOARD,start:c=>put(c,{...SAFE,board:'cases'}),
  order:{ask:'Two of them have to be reported to OSHA. Tap the one with the shorter clock first.',want:['llCaseHeart','llCaseHosp'],on:(n,c)=>set(c,{stamps:Math.max(c.S.now.stamps,n==='llCaseHeart'?1:2)}),hint:'Which worker died? And who is in the hospital to be treated?',hints:{llCasePipe:'Nobody was hurt. You still want to know why it fell, but OSHA does not need a call.',llCaseWatch:'A night in the hospital, yes. But read why. Was it for treatment?',llCaseHosp:'Yes, that one counts. But another one has a shorter clock.',llCaseHeart:'You already have that one. Which other one counts?'},list:['llCasePipe','llCaseHeart','llCaseHosp','llCaseWatch']},
  async play(c){set(c,{stamps:3});c.tell('A heart attack at work counts. OSHA decides if it looks into it.');await c.wait(3000);c.tell('Only to be watched, or only for tests: no call.');await c.wait(2700)},
  why:'<p>A near miss needs no call to OSHA. A <b>death</b> at work does, even from a heart attack. So does a hospital stay <b>for treatment</b>. The clock starts when you, or anybody who acts for the company, hear about it. So tell your boss right away, day or night.</p>'},

 {title:'Gone in ten minutes',say:'<p>It is safe now, and the tape is up. It rains outside. Before anybody moves a thing, you take pictures. But one of these clues will not wait for you.</p>',
  scene:{read:[]},view:{at:F(24,36,-62),yaw:14,pitch:20,dist:21},start:c=>put(c,SAFE),
  pick:{ask:'Tap the clue that will be gone in ten minutes.',want:'llTracks',hint:'Which one goes away by itself?',hints:{llPipes:'They stay until somebody moves them. And nobody may, because of your tape.',llBare:'That will look the same tomorrow. What will not?',llBucket:'A good clue, and it waits for you. What will not?',llRackSign:'That is bolted on. It will wait.',llTruck:'It is parked. What did it leave behind?',llTape:'You just put that up. Look inside it.',llLow:'They will still be there tomorrow.'},list:['llTracks','llPipes','llBare','llBucket','llRackSign']},
  async play(c){set(c,{tents:1});c.tell('Marker, photo, next. The wheel tracks first.');await c.wait(2200);await to(c,2600,{wet:.32});c.tell('Ten minutes later. Almost dry. But you have the photo.');await c.wait(2500);await c.fly({at:F(-26,44,-46),yaw:26,pitch:12,dist:12.5},1700);c.tell('An arm with no stop, and two stops in a bucket. Remember that.');await c.wait(2800)},
  why:'<p>Take the wide picture first, then go close. Start with what <b>dries, melts, gets swept up or gets moved</b>. Put something in the picture that shows the size. Write down the time, the weather and who was there. Ten minutes of photos can save you a week of guessing.</p>'},

 {title:'Ask, do not blame',say:'<p>Tomasz drove the forklift. Tomasz is pale, and says: “I know. It is my fault.” You want to find out what really happened.</p>',
  scene:{read:[]},view:{at:F(176,56,-8),yaw:-12,pitch:6,dist:14},start:c=>put(c,{...SAFE,tents:1,wet:.32,truck:[226,-62],people:{tomasz:[172,18,.1,'chin'],kofi:[272,10,-.6,'table']}}),
  ask:{q:'What do you ask first?',a:['“Why were you not paying attention?”','“You set it down too fast, right?”','“Walk me through it. What did you see?”'],c:2,why:['Now Tomasz will defend, not tell. And you have already picked the answer.','That is your guess, with a question mark on it. Let Tomasz tell it.','']},
  async play(c){c.tell('“I set the load down. It pushed the front pipe, and it just rolled off.”');await c.fly({at:F(172,58,8),yaw:-6,pitch:4,dist:8.6},1700);await c.wait(2700);c.tell('“There was no stop on the arm. There never is when I load up there.”');await c.wait(3100)},
  why:'<p>Ask <b>open questions</b>, the kind nobody can answer with yes or no. Then be quiet and listen. Talk to each person alone, and soon, before all the stories turn into one. You are looking for what to fix, <b>not for whom to punish</b>.</p>'},

 {title:'Keep asking why',say:'<p>You know what happened. Now go back, one step at a time. Take each answer and ask “why” again, until you reach something you can fix for good.</p>',
  scene:{read:[]},view:BOARD,start:c=>put(c,{...SAFE,board:'why'}),
  order:{ask:'The pipe fell. Why? Tap the answers in order, the nearest reason first.',want:['llWhy1','llWhy2','llWhy3','llWhy4','llWhy5'],on:(n,c)=>set(c,{placed:Math.max(c.S.now.placed,+n.slice(-1))}),hint:'Read the last card and ask: why was that?',hints:{llWhy5:'That is far back in the story. What came right before the last card?',llWhy4:'True, but one step too far. Ask “why” about the last card.',llWhy3:'True, but one step too far. Ask “why” about the last card.',llWhy2:'Close. But what did the pipe do first?',llWhy1:'You already have that one. Why did it happen?'},list:['llWhy1','llWhy2','llWhy3','llWhy4','llWhy5']},
  async play(c){await c.wait(900);c.tell('If you stop at card 1, you blame the pipe. At card 3, you blame Tomasz.');await c.wait(3300);set(c,{root:1});c.tell('Card 5 is something the company can fix. So it stays fixed.');await c.wait(2700)},
  why:'<p>This is called <b>five whys</b>. It may take three or seven. You are done when you reach a cause that <b>somebody can change</b>: a tool, a plan, a check that nobody did. Most of the time there is more than one cause. Write them all down.</p>'},

 {title:'“Be more careful”',say:'<p>The rack has a stop, a part that keeps the pipes from rolling off. It comes off for every load, and then it lies in the bucket. Your crew brings you four ideas.</p>',
  scene:{read:[]},view:{at:F(61,47,-24),yaw:4,pitch:9,dist:14.6},start:c=>put(c,{...SAFE,tape:0,fallen:0,wet:0,truck:null,ideas:1}),
  pick:{ask:'Tap the one that still works on a bad day, when everybody is in a hurry.',want:'llFold',hint:'Which one does its job when nobody thinks of it?',hints:{llPoster:'Who reads it on day 30? And everybody was careful on Tuesday, too.',llLetter:'It scares Tomasz. Does the next driver have a stop on that arm?',llChain:'Better. It cannot get lost. But who puts it back in, on every load, all year?',llBucket:'That is how it was on Tuesday.',llBare:'That is the problem. Which of the four ideas fixes it?'},list:['llPoster','llLetter','llChain','llFold']},
  async play(c){set(c,{ideas:0,stops:'fold',bucket:0,truck:[150,-90],driver:1,lift:6,bundle:'forks'});await c.fly({at:F(20,64,-70),yaw:15,pitch:5,dist:18.5},1600);c.tell('First the stops tip down.');await to(c,900,{fold:1});c.tell('The load travels low. It goes up only at the rack.');await to(c,2000,{truck:[48,-90]});await to(c,1500,{lift:93});await to(c,1500,{truck:[-9,-90]});await to(c,700,{lift:86.7});set(c,{bundle:'arms'});await to(c,400,{lift:82});await to(c,1400,{truck:[48,-90]});await to(c,700,{fold:0});c.tell('And they come up again, by themselves.');await c.fly({at:F(-30,86,-62),yaw:24,pitch:4,dist:9.5},1500);set(c,{lift:0,truck:null});await c.wait(2300)},
  why:'<p>“Be more careful” is not a fix. It asks people never to be tired. A good fix <b>changes the thing, not only the person</b>, and works without anybody thinking of it. Get the part from the company that made the rack. Do not weld or drill on a rack yourself.</p>'},

 {title:'Is it a work injury?',say:'<p>Not every case is so clear. This one is on your desk: Dee hurt their back playing football. Monday they lifted a box at work, and it got so bad that they cannot work for two days.</p>',
  scene:{read:[]},view:{at:F(-200,62,-156),yaw:0,pitch:2,dist:15.4},start:c=>{put(c,{...FIXED,board:'work'});c.S.card.visible=true},
  place:{ask:'Drag the card to where it belongs.',tool:c=>c.S.card,home:F(-200,29.6,-155),grip:'Bad back',spots:c=>({work:c.S.spots.work,not:c.S.spots.not,partly:c.S.spots.partly}),names:{work:'Counts as work',not:'Does not count',partly:'Partly'},want:'work',hints:{not:'It started on a field, yes. But would they miss two days without the box?',partly:'The log has no box for that. It goes on the log, or it does not.'}},
  async play(c){set(c,{card:1});c.tell('The box made it clearly worse: two days off that would not have happened.');await c.wait(3200)},
  why:'<p>If something at work <b>caused it, was part of it, or made it clearly worse</b>, it counts. At work, you start with “yes” and look for an exception on OSHA’s list. Their own lunch is on it. A car crash in the company lot on the way in is on it. An old injury is not.</p>'},

 {title:'The wrist',say:'<p>Tuesday’s report said “nobody hurt”. On Wednesday Amina’s wrist is swollen, from jumping back. The clinic looks at it. Amina keeps working, all jobs as before.</p>',
  scene:{read:[]},view:TABLE,start:c=>put(c,{...FIXED,aid:1}),
  pick:{ask:'Which of these would make it more than first aid, so it goes on the injury log? Tap it.',want:'llBrace',hint:'Three of them help it feel better. One of them holds the wrist still.',hints:{llWrap:'Soft and stretchy. That is on the first aid list.',llCold:'Hot and cold are both on the first aid list.',llPills:'From the store, at the normal dose: that is on the first aid list.'},list:['llWrap','llCold','llPills','llBrace']},
  async play(c){await c.fly({at:F(-176,34,-79),yaw:4,pitch:26,dist:4.6},1500);c.tell('The steel bars keep the wrist from moving. That is medical treatment.');await c.wait(2900);set(c,{logged:1});await c.fly({at:F(-200,36,-80),yaw:0,pitch:31,dist:8.2},1500);c.tell('So it goes on the log, and Tuesday was more than a near miss.');await c.wait(2700)},
  why:'<p>OSHA has a full list of what is <b>first aid</b>. What is not on it is medical treatment. Soft wraps are on it. A brace with <b>stiff parts that hold the wrist still</b> is not. It does not matter who puts it on, a doctor or you. And ask people again the next day: pain comes late.</p>'},

 {title:'A prize for silence',say:'<p>The office wants to give out a prize for safety. Four ideas hang on the board. Three of them will teach your crew to keep quiet.</p>',
  scene:{read:[]},view:BOARD,start:c=>put(c,{...FIXED,board:'prize'}),
  pick:{ask:'Tap the prize that gets you more reports, not fewer.',want:'llPrizeTell',hint:'Think of Amina and the wrist. When does the crew win something?',hints:{llPrizeZero:'It is the 29th, and your hand is cut. Do you take $50 from every friend you have?',llPrizeLose:'Now the whole crew is angry at the one who got hurt. Who speaks up next time?',llPrizeDays:'Without a report. That is not the same as without an injury.'},list:['llPrizeZero','llPrizeTell','llPrizeLose','llPrizeDays']},
  async play(c){set(c,{crossed:1});c.tell('Three of them pay people to say nothing.');await c.wait(2600);c.tell('This one pays for the news you need.');await c.wait(2400)},
  why:'<p>OSHA’s rule: your way to report injuries is not reasonable if it would <b>scare off a normal worker</b> from telling the truth. And nobody may be treated worse for reporting. The rule does not name prizes. So ask this about each one: who loses something when a person speaks up?</p>'},

 {title:'Two out of forty',say:'<p>Last year 2 people in your shop had an injury that went on the log. 40 people work there, full time. Is that a lot? To compare with other shops, you count for <b>100 people</b>.</p>',
  scene:{read:[]},view:BOARD,start:c=>put(c,{...FIXED,board:'rate',marks:2}),
  slide:{ask:'Say it goes the same way in every shop. How many get hurt out of 100 people?',label:'People hurt, out of 100',min:2,max:12,step:1,from:2,best:5,unit:'',on(v,c){c.S.set({marks:v})},goal:v=>v===5||(v<5?'Some groups of 20 still have nobody. Your shop has one in each group.':'Now some groups have two. Your shop has one in each group of 20.')},
  async play(c){set(c,{marks:5});c.tell('5 for every 100 people. That is the injury rate.');await c.wait(2700);set(c,{board:'early'});c.tell('But that is last year. These numbers warn you before it hurts.');await c.wait(3500)},
  why:'<p>The rate tells you how last year went. It <b>cannot warn you</b>. And in a small shop, zero may just be luck. So count things that come before an injury, too: near misses that people told you about, and <b>fixes done on time</b>. If the first number drops to zero, ask why.</p>'},

 {title:'Tell the crew',say:'<p>Everybody heard the crash. If you say nothing, they make up their own story. You have one sheet on the board, and room for four strips. One strip stays off.</p>',
  scene:{read:[]},view:BOARD,start:c=>put(c,{...FIXED,board:'note'}),
  order:{ask:'Build the sheet from top to bottom. Tap the strips in order.',want:['llNote1','llNote2','llNote3','llNote4'],on:(n,c)=>set(c,{placed:Math.max(c.S.now.placed,+n.slice(-1))}),hint:'Tell it like a story: the fall, the reason, the fix, and then their part.',hints:{llNote5:'Put that up, and nobody will tell you about the next one.',llNote4:'That is how the sheet ends. What do they need to know before that?',llNote3:'Good news. But first they need to know why you changed something.',llNote2:'Soon. First say what happened.',llNote1:'You already have that one. What comes next?'},list:['llNote1','llNote2','llNote3','llNote4','llNote5']},
  async play(c){await c.wait(1000);set(c,{people:{kofi:[-268,-116,2.3,'stand'],amina:[-136,-110,-2.7,'stand']}});await c.fly({at:F(-196,62,-130),yaw:4,pitch:5,dist:18},1700);c.tell('Short, with no name in it, on the board the next day.');await c.wait(2900)},
  why:'<p>Say <b>what happened, why, what is new, and what each person does now</b>. Leave out the name. Everybody knows it anyway, and it helps nobody. If Tomasz agrees, thank Tomasz in front of the crew for telling you about the stop. That is what the others will remember.</p>'},

 {title:'Make it easy',say:'<p>Tomasz knew about that stop for weeks and told nobody. The form was four pages long, and it was in your office. Now you have a box with short cards and a pencil.</p>',
  scene:{read:[]},view:{at:F(-200,56,-120),yaw:0,pitch:7,dist:20},start:c=>{put(c,{...FIXED,board:'early'});c.S.box.visible=true},
  place:{ask:'Where does it go? Drag the box to the best place.',tool:c=>c.S.box,home:F(-196,30.2,-74),grip:'Box for near misses',spots:c=>({clock:c.S.spots.clock,cabinet:c.S.spots.cabinet,shelf:c.S.spots.shelf}),names:{clock:'By the time clock',cabinet:'In the drawer of your cabinet',shelf:'On the high shelf'},want:'clock',hints:{cabinet:'Then everybody has to come and ask you for it. Would you?',shelf:'Who sees it up there? And who has a ladder at the end of a shift?'}},
  async play(c){await c.fly({at:F(-258,54,-140),yaw:10,pitch:7,dist:13.5},1600);set(c,{people:{amina:[-246,-118,-2.4,'stand']},told:1});c.tell('“The light over door 2 flickers.” One minute, one card.');await c.wait(2600);set(c,{told:3,people:{amina:[-204,-118,-1.7,'stand'],kofi:[-242,-120,-2.2,'stand']}});c.tell('Say thanks. Look at it the same day. Tell them what came of it.');await c.wait(3000)},
  why:'<p>People tell you things when it is <b>quick, safe and worth it</b>. Quick: one card, or just a word to you. Safe: no trouble for the one who tells. Worth it: they see that something happens. If a card lies there for a month, you have taught them not to write one.</p>'}
 ]});
})();
