// needs: gear/people place gear/osha-your-rights
/* Know your rights: what an employer owes its workers, and what a worker can do when it is missing. First topic of the OSHA 10 tutor, general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],ease=t=>t*t*(3-2*t);
const BASE={flyer:1,guard:1,run:0,lock:0,you:null,mate:null,boss:null,insp:null,sit:0,tv:1,days:126,report:0,cases:0,fly:0,logged:0,summary:null,planner:0,hour:14,cal:null,drawer:0,form:0,tick:0,copy:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>a[k][i]+(q-a[k][i])*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line')};
/** Something that is there or not, from one moment to the next. */
const now=(c,s)=>{c.S.set(s);c.rig.shade();c.refresh()};
const START={flyer:0};
/** Working days in the first n days after Monday, March 1, 2027. */
const work=n=>{let k=0;for(let i=1;i<=n;i++){const d=new Date(Date.UTC(2027,2,1+i)).getUTCDay();if(d&&d<6)k++}return k};
const clock=v=>{const h=(14+v)%24,a=h%12||12;return`${14+v>=24?'Tomorrow':'Today'}, ${h===0?'midnight':h===12?'noon':a+(h<12?' AM':' PM')}`};
const date=v=>{const d=new Date(Date.UTC(2027,5,7+v));return`${['June','July'][d.getUTCMonth()-5]} ${d.getUTCDate()}`};

Rig.lesson({
 slug:'your-rights',title:'Know your rights',watch:'Watch what happens.',
 view:{at:F(-62,66,0),yaw:-10,pitch:4,dist:11},
 reads:{hours:['Hours since 2 PM',c=>c.S.now.hour-14,0,'',''],work:['Working days gone by',c=>work(c.S.now.cal?.n||0),0,'',''],days:['Days since the cut',c=>c.S.now.cal?.n||0,0,'','']},
 build(c){const g=Rig.Gear.tinShop();c.S=g.userData;c.rig.add(g);c.S.attach(c.rig);put(c,START);Rig.place(c.rig,'tinshop')},
 done:'You know what you are owed, and what to do when it is missing.',
 end:'<p>A safe place, and training you understand. Speak up about a danger. Report every injury. Ask for your records. Call OSHA if you have to. And if they punish you for it, file within 30 days.</p>',
 stops:[
 {title:'Find the notice',say:'<p>First day in a sheet metal shop. One paper on this board says what your boss owes you.</p>',
  scene:{read:[]},view:{at:F(-62,66,0),yaw:-10,pitch:4,dist:11},start:c=>put(c,START),
  pick:{ask:'Tap the paper that is about your rights.',want:'yrNotice',hint:'It is blue at the top, and something hangs over it.',hints:{yrFlyer:'Lunch on Friday. What is under it?',yrShifts:'That says when you work, not what you are owed.',yrBall:'That is a game on Saturday.',yrBike:'Somebody is selling a bike.',yrCork:'You found the board. Now look for one paper on it.'},list:['yrNotice','yrFlyer','yrShifts','yrBall','yrBike']},
  async play(c){await to(c,1500,{flyer:1});c.tell('Nothing may cover it.');await c.fly({at:F(-71,65,0),yaw:-6,pitch:3,dist:5.4},1600);await c.wait(2600)},
  why:'<p>Your employer has to hang up a notice about your rights, where notices usually go. It has to stay up, and <b>nothing may cover it</b>. This one is made up for the lesson. The real one comes from OSHA or from your state.</p>'},

 {title:'Whose job is it?',say:'<p>Your boss shows you around. Sharp edges, big machines, loud noise.</p>',
  scene:{read:[]},view:{at:F(246,50,40),yaw:-14,pitch:8,dist:23},start:c=>put(c,{you:[176,118,60],boss:[214,122,-50]}),
  ask:{q:'Who has to make sure that this shop is safe to work in?',a:['You, because you work here','Your boss','OSHA'],c:1,why:['You have a part in it. But you did not buy these machines, and you do not run the shop.','','OSHA makes rules and checks. It is not here every day.']},
  async play(c){c.tell('The boss: guards, training, a safe floor.');await c.fly({at:F(300,42,30),yaw:-18,pitch:8,dist:16},2400);await c.wait(2000);c.tell('You: follow the safety rules that apply to you.');await c.fly({at:F(196,52,110),yaw:-8,pitch:6,dist:11},2000);await c.wait(2200)},
  why:'<p>The law puts it on <b>the employer</b>. The workplace has to be free of known dangers that can kill you or hurt you badly. You have to follow the safety rules that apply to what you do.</p>'},

 {title:'Something is wrong',say:'<p>A week later. The shear is running, and something is not where it belongs.</p>',
  scene:{read:[]},view:{at:F(314,42,30),yaw:-14,pitch:8,dist:18},start:c=>put(c,{guard:0,run:1}),
  pick:{ask:'Tap what can grab you.',want:'yrBelt',hint:'Look for something that turns.',hints:{yrCover:'That is a good cover. What did it cover?',yrFinger:'Those yellow bars keep fingers away from the blade. They are where they should be.',yrShear:'Yes, this machine. Which part of it is open?',yrDrill:'Its shield is down and its belt is covered.',yrSwitch:'You may need that soon. What is turning?'},list:['yrBelt','yrFinger','yrDrill','yrSwitch','yrCover']},
  async play(c){now(c,{you:[238,132,-215]});c.tell('Do not touch it. Tell your boss right away.');await c.wait(2300);now(c,{boss:[384,170,180]});await to(c,1500,{boss:[384,74,180]});now(c,{run:0,lock:1});c.tell('Power off and locked, by somebody trained to do it.');await c.wait(2600);await to(c,2400,{guard:1});c.tell('The cover is back on. Only now may the lock come off.');await c.wait(2400)},
  why:'<p>A belt and its wheels can pull in a sleeve, a glove or a hand. They have to be <b>guarded</b>. Stay off the machine and tell your boss. That is a good first step. But the law does not say that you must do it before you go to OSHA.</p>'},

 {title:'Words you understand',say:'<p>Safety training. The person next to you speaks Spanish, and only a little English.</p>',
  scene:{read:[]},view:{at:F(-178,60,40),yaw:8,pitch:7,dist:15},start:c=>put(c,{sit:1,tv:0}),
  ask:{q:'The training is only in English. What is right?',a:['It counts. Everybody was in the room.','Your coworker has to learn English first','It has to be given so your coworker understands it'],c:2,why:['Sitting there is not the same as knowing what to do.','The shear will not wait for that.','']},
  async play(c){await c.fly({at:F(-178,72,20),yaw:4,pitch:5,dist:10},1600);now(c,{tv:1});c.tell('Now both of you know.');await c.wait(3000)},
  why:'<p>Training has to be given <b>in a way you understand</b>. OSHA’s rule on fall training says just that. For safety gear, you have to show that you understood before you do the work. If you did not get it, say so.</p>'},

 {title:'You got hurt',say:'<p>A sheet edge cut your hand. A sign says 126 days without an injury. Nobody wants to spoil that.</p>',
  scene:{read:[]},view:{at:F(142,54,16),yaw:-8,pitch:13,dist:13.5},start:c=>put(c,{report:1,boss:[184,56,-35]}),
  order:{ask:'Tap in a good order: get the cut treated, tell your boss, write it down.',want:['yrKit','yrBoss','yrReport'],hint:'First stop the bleeding. The box with the green cross.',hints:{yrSign:'A number on a sign is no reason to keep quiet.',yrPhone:'For a bad injury, yes, call for help. This one needs a bandage first.',yrScreen:'Not there. This needs a hand, a voice and a pen.',yrDesk:'Look at what is on the desk.'},list:['yrKit','yrBoss','yrReport','yrSign','yrPhone']},
  async play(c){now(c,{report:2});c.tell('What, where, when, and who you told.');await c.fly({at:F(108,34,20),yaw:0,pitch:52,dist:6},1800);await c.wait(2400);await c.fly({at:F(140,72,10),yaw:-6,pitch:6,dist:8},1600);now(c,{days:0});c.tell('A true zero is worth more than a false 126.');await c.wait(2800)},
  why:'<p>Report every injury, soon, even a small one. Your boss has to tell you <b>how to report</b>, and may not punish you for doing it. A cut that nobody hears about hurts the next person at the same rack.</p>'},

 {title:'Does it go on the log?',say:'<p>Four people got hurt at work this month. None of them missed a day. This shop has to keep a log.</p>',
  scene:{read:[]},view:{at:F(107,30,20),yaw:0,pitch:62,dist:5.6},start:c=>put(c,{cases:1,days:9}),
  pick:{ask:'Three needed only first aid. Tap the one for the log.',want:'yrStitch',hint:'Which one needed more than you find in a first aid kit?',hints:{yrSplinter:'Tweezers and a bandage are first aid.',yrDust:'Rinsing an eye with water is first aid.',yrWrist:'A cold pack is first aid, and the job stayed the same.',yrLog:'That is the log. Which card belongs in it?'},list:['yrStitch','yrSplinter','yrDust','yrWrist']},
  async play(c){await to(c,1700,{fly:1});now(c,{logged:1});c.tell('More than first aid: it goes on the log.');await c.wait(3000)},
  why:'<p>Stitches count as <b>medical treatment</b>, so the cut goes on the log. So do cases with days off, lighter work, passing out, or a death. OSHA has a list of what is only first aid. Bandages, tweezers and cold packs are on it.</p>'},

 {title:'Last year on one page',say:'<p>Once a year the log is added up. This page shows how many people got hurt here last year.</p>',
  scene:{read:[]},view:{at:F(-8,60,0),yaw:-4,pitch:5,dist:18},start:c=>put(c,{summary:F(17,26,34),days:9}),
  place:{ask:'Drag the page to where it belongs.',tool:c=>c.S.summary,home:F(17,26,34),grip:'Summary of the year',spots:c=>c.S.spots,names:{board:'Free space on the notice board',poster:'On top of the blue notice',cabinet:'In the file cabinet'},want:'board',hints:{poster:'Now it covers your rights. Nothing may hang over that notice.',cabinet:'Nobody reads it in there. It is meant for all of you.'}},
  async play(c){now(c,{summary:c.S.spots.board});await c.fly({at:F(-56,78,0),yaw:-6,pitch:4,dist:10},1700);c.tell('Up by February 1.');await c.wait(1200);await to(c,2600,{planner:3});c.tell('It stays up until April 30.');await c.wait(2800)},
  why:'<p>If your employer has to keep the log, the summary hangs where everybody can see it, from <b>February 1 to April 30</b>. It counts injuries. It does not name anybody. You can ask to see the log at any time.</p>'},

 {title:'The clock is running',say:'<p>Some news cannot wait. Your boss has <b>8 hours</b> to tell OSHA about a death, and <b>24 hours</b> for a hospital stay, an amputation or a lost eye.</p>',
  scene:{read:['hours']},view:{at:F(17,90,0),yaw:-6,pitch:3,dist:8.5},start:c=>put(c,{hour:14,days:0}),
  slide:{ask:'A worker is admitted for treatment. Your boss hears at 2 PM. Set the latest time to report.',label:'Report by',min:0,max:32,step:1,from:0,best:24,show:clock,on(v,c){c.S.set({hour:14+v})},goal:v=>v===24||(v<8?'Sooner is better. But how long does the law give for a hospital stay?':v===8?'That is the limit for a death. A hospital stay has a longer one.':v<24?'That is still in time. Go to the very last hour.':'Too late. Go back to 24 hours.')},
  async play(c){now(c,{hour:38});c.tell('2 PM tomorrow. Better to call today.');await c.wait(2400);now(c,{boss:[134,54,180]});await c.fly({at:F(134,48,20),yaw:-24,pitch:12,dist:11},1900);c.tell('By phone, online or in person.');await c.wait(2600)},
  why:'<p>The clock starts when the boss, or somebody who acts for the boss, <b>finds out</b>. Every employer under OSHA has to do this, even one with three workers and no log. A stay only for watching or tests does not count.</p>'},

 {title:'Your own records',say:'<p>The shop measured the noise at your machine and tested your hearing. On Monday, March 1, you ask to see the results.</p>',
  scene:{read:['work']},view:{at:F(20,59,2),yaw:-6,pitch:4,dist:7},start:c=>put(c,{cal:{kind:'work',n:0}}),
  slide:{ask:'Your boss has 15 working days. Slide to the last one.',label:'It is now',min:0,max:28,step:1,from:0,best:21,show:v=>'March '+(1+v),on(v,c){c.S.set({cal:{kind:'work',n:v}})},goal:v=>work(v)===15&&v===21||(v===14||v===15?'You counted the weekends. Only working days count.':v<21?'Not yet. Follow the green numbers.':'That is past day 15. Go back.')},
  async play(c){now(c,{cal:{kind:'work',n:21}});c.tell('Three weeks. Weekends do not count.');await c.wait(2200);await Promise.all([to(c,1500,{drawer:1}),c.fly({at:F(56,42,14),yaw:-20,pitch:20,dist:8},1700)]);c.tell('Your file. You can copy it for free.');await c.wait(2600)},
  why:'<p>You may see and copy your own medical records, and records of what you were exposed to: noise, dust, chemicals. If it takes longer than <b>15 working days</b>, your boss has to tell you why, and when you will get it.</p>'},

 {title:'Write to OSHA',say:'<p>The belt cover is off again. You told your boss twice. Now you ask OSHA to come and look.</p>',
  scene:{read:[]},view:{at:F(100.5,30,19),yaw:0,pitch:62,dist:3.7},start:c=>put(c,{form:1}),
  order:{ask:'Go down the page: the danger, the place, your name, and then your privacy.',want:['yrWhat','yrWhere','yrWho','yrNoName'],hint:'Start at the top with what is wrong.',hints:{yrPage:'Tap one of the boxes on it.',yrWho:'That comes after the danger and the place.',yrNoName:'That comes last.',yrWhere:'First say what is wrong.'},list:['yrWhat','yrWhere','yrWho','yrNoName'],on:(n,c)=>{if(n>=4)c.S.set({tick:1})}},
  async play(c){now(c,{tick:1,copy:.03});await Promise.all([to(c,1700,{copy:1}),c.fly({at:F(106,30,19),yaw:0,pitch:62,dist:4.3},1700)]);c.tell('This is what your boss gets. No name.');await c.wait(3200)},
  why:'<p>You or somebody who speaks for you can ask for an inspection. Write down the danger, and sign it. OSHA knows your name, but <b>if you ask, your boss’s copy leaves it out</b>. Give enough detail to find the spot.</p>'},

 {title:'The inspector is here',say:'<p>An inspector walks through the shop and wants to ask you about the belt cover. Your boss is standing right there.</p>',
  scene:{read:[]},view:{at:F(218,50,108),yaw:-6,pitch:6,dist:13},start:c=>put(c,{days:71,insp:[178,112,65],you:[214,108,-60],boss:[254,120,-75]}),
  ask:{q:'You would rather not talk in front of your boss. What now?',a:['Ask to talk in private','Say that everything is fine','Walk away. Talking could cost you your job.'],c:0,why:['','Then the cover stays off, and the next sleeve gets caught.','The law protects you when you talk to an inspector. There is a better way.']},
  async play(c){await to(c,1900,{boss:[352,150,60]});c.tell('Just the two of you. Say what you saw.');await c.wait(2600);now(c,{mate:[262,128,-80]});c.tell('A worker you all picked can walk along, too.');await c.wait(3000)},
  why:'<p>The inspector may question you <b>in private</b>. A person chosen by the workers gets the chance to walk along. If nobody was chosen, the inspector talks with a fair number of workers. Tell the truth, and show what you mean.</p>'},

 {title:'They cut your hours',say:'<p>Your boss found out who called OSHA. On June 7 your hours are cut in half. Punishing you for that is against the law. You have <b>30 days</b> to file.</p>',
  scene:{read:['days']},view:{at:F(17,62,0),yaw:-5,pitch:3,dist:6},start:c=>put(c,{cal:{kind:'days',n:0}}),
  slide:{ask:'Slide to the last day to file.',label:'It is now',min:0,max:32,step:1,from:0,best:30,show:date,on(v,c){c.S.set({cal:{kind:'days',n:v}})},goal:v=>v===30||(v<30?'You still have time. Every day counts here, weekends too.':'Too late. Go back to day 30.')},
  async play(c){now(c,{cal:{kind:'days',n:30}});c.tell('July 7 is the last day.');await c.wait(2400);for(let n=29;n>1;n-=4){now(c,{cal:{kind:'days',n}});await c.wait(140)}now(c,{cal:{kind:'days',n:1}});c.tell('A better day to file: June 8.');await c.wait(2800)},
  why:'<p>Being fired, moved down or cut back because you spoke up is called <b>retaliation</b>. You have 30 days to tell OSHA. If you win, a court can order your job and your lost pay back. Write down dates and names from the first day.</p>'}
 ]});
})();
