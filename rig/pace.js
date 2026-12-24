/* The rig, part 2 and a half: how good the picture may be on this computer. One set of rules for every page with a 3D picture.
   Nothing is drawn here and nothing is looked up. The page tells how long each frame took, and this says which rung of a ladder to stand on.

   const pace=Rig.pace(Rig.pace.ladder({dots:devicePixelRatio,area:W*H,chip}),{hold:false});
   pace.screen(ms,late);                  every beat of the screen, drawn or not. It learns the screen's own rhythm from this.
   if(pace.frame(ms,now,{late,built,page}))   every drawn frame: how long since the one before (0 after a rest). True when it is time for another rung:
     use(pace.at);                        [level, how sharp], at the START of the next frame, because a new size empties the picture.
   pace.fit(Rig.pace.ladder({...}));      the window has a new size
   pace.go(2);                            somebody asked for a level
   pace.stuck                             true on the last rung when even that is too slow

   late    the chip was still busy with an earlier frame when this one was due. If not, the wait came from somewhere else, and a plainer picture would help nobody.
   page    how long the page's own script worked on the frame before. If that is most of the wait, a chip that was still busy proves nothing: it only got its work a moment ago.
   built   a shader was built in this frame, so its time says nothing.
   aim     (frame's option) milliseconds a frame may take when the page asks for fewer of them, 33 for thirty a second.
   hold    ?rigq in the address: stay where you are, whatever happens.

   The rules
   1. Judge a run of 40 frames without its worst tenth, never a single one. The first two seconds, a shader being built, a tab that slept and the first frames on a new rung do not count.
   2. Too slow and the chip is late: go down. Sharpness first, because a light crisping hides that, then the costly touches, and flat paint only when nothing else helps.
   3. Calm for four seconds: try a rung up. If it went well the next try comes at once, so a bad start is soon forgotten. If not, back again, and leave that rung alone for a minute, then four, then nine.
      The same for a rung that holds for a while and then fails again and again, because the load goes up and down: one fall is forgiven, the next ones close it.
   4. Too slow and the chip is not late: try a plainer picture once and see. Stay there only if it really is a good deal faster. Otherwise it is the processor, or a screen that shows thirty a second, and the good picture comes back. */
(function(){
'use strict';
const Rig=window.Rig||(window.Rig={}),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),SIXTY=16.7,MINUTE=6e4,HD=1.6e6;
const SOFT=/swiftshader|llvmpipe|softpipe|software|basic render/i,STRONG=/nvidia|geforce|quadro|radeon (rx|pro)|apple|intel.{0,6} arc/i;

/** The rungs for a window, best first: [level, how sharp]. dots: dots of the screen for each point of the page. area: points in the picture. chip: its name.
    A strong chip on a screen with large dots starts half again finer, so thin seams and wires do not break into dashes. A screen with small dots may lose more sharpness: down to one dot for each point, or to about what a full HD window has. A 4K screen has four times those dots, and giving them up beats giving up the look.
    plain: this chip cannot draw the light (no half floats), so the flat paint is as good as it gets. */
function ladder({dots=1,area=0,chip='',plain=false}={}){
 const r=Math.min(dots||1,2),l=[],soft=SOFT.test(chip),strong=!soft&&STRONG.test(chip);if(strong&&area<2.4e6&&r<1.5)l.push([3,1.5/r]);
 for(const s of [1,.9,.8,.75])l.push([3,s]);let low=.75;for(const s of [.67,.6,.5])if(r*s>=1||area*(r*s)**2>=HD)l.push([3,low=s]);
 l.push([2,low],[1,low],[1,low*.89],[0,low*.89],[-1,1/r],[-1,.7/r],[-1,.5/r]);return{rungs:l,top:soft||plain?l.findIndex(q=>q[0]<0):0,area,strong}}

/** What a level means for the finishing pass and the shadows, the same on every page. Two samples and the edge filter in rig/post.js cost half of four. */
const look=([level,sharp],strong)=>({level:clamp(level,0,2),samples:strong&&level>2?4:2,crisp:clamp((1-sharp)*1.1,0,.3),shadow:level>=2?2048:1024});

function pace(from,o={}){
 let L=from,rung=o.level===undefined?L.top:Math.max(L.top,L.rungs.findIndex(r=>r[0]===o.level)),beat=SIXTY,proven=0;
 let since=0,calm=0,skip=0,crawl=0,crawlLate=0,naps=0,run=[],lates=0,began=0;
 let trial=null,tries=0,luck=0,rose=-1e9,test=null,doubt=0,testAfter=0,testFails=0;const beats=[],shut=new Map;
 const P={get at(){return L.rungs[rung]},get rung(){return rung},get beat(){return beat},get strong(){return L.strong},stuck:false,screen,frame,fit,go,/** Something big is being loaded: the next two seconds do not count. */ start(){since=0;empty()},
  /** What it is thinking, for a test page. */
  get why(){return{rung,at:L.rungs[rung],beat,trial,test,shut:[...shut.keys()],luck}}};
 const empty=()=>{run=[];lates=0};
 function move(i,now){rung=clamp(i,L.top,L.rungs.length-1);empty();skip=6;calm=now;crawl=crawlLate=0;tries=0;return true}
 const levelBelow=()=>{const l=L.rungs[rung][0],to=l>1?1:l>0?0:-1;const i=L.rungs.findIndex(r=>r[0]===to);return i>rung?i:rung+1};

 /** Only a beat with an idle chip counts. A slow chip holds up the browser too, and that must not pass for a slow screen. */
 function screen(ms,late){if(late||!(ms>3&&ms<60))return;beats.push(ms);if(beats.length>50){beats.sort((a,b)=>a-b);beat=beats[12];beats.length=0;if(proven&&Math.abs(beat-proven)>proven*.15)proven=0}}
 /** How long a frame should take. Nobody needs more than sixty a second. A slower rhythm than fifty is only believed once a plainer picture did not change it. */
 const goal=aim=>Math.max(SIXTY,beat<21||proven?beat:0,aim||0);

 function frame(ms,now,{late=false,built=false,page=0,aim=0}={}){
  if(o.hold||!(ms>0))return false;late=late&&!(page>ms*.7);if(!since)since=calm=now;
  // One long gap is a tab that slept. Three in a row is a computer that draws this slowly.
  if(ms>1500){if(++naps<3){empty();calm=now;return false}}else naps=0;
  if(now-since<2000||built){calm=Math.max(calm,now-1500);if(!naps)return false}if(skip>0){skip-=ms>105?3:1;return false}
  // Under ten a second five times in a row: no need to wait for a whole run.
  if(ms>105){crawl++;if(late)crawlLate++;if(crawl<5&&naps<3)return false;
   const chip=crawlLate>2,down=levelBelow();naps=crawl=crawlLate=0;
   if(chip){if(trial!==null)return refuse(trial,now);test=null;luck=0;if(down<L.rungs.length)return move(L.rungs[down][0]>0?L.rungs.findIndex(r=>r[0]===0):down,now);P.stuck=true;return false}
   if(test){if(ms>=test.was*.8)return judged(ms,false,now,aim);test=null}
   if(down>=L.rungs.length)P.stuck=true;else if(now>=testAfter)return tryOut(down,ms,now);return false}crawl=crawlLate=0;
  if(!run.length)began=now;run.push(ms);if(late)lates++;
  if(run.length<(trial||test||luck?20:40)&&!(now-began>1200&&run.length>5))return false;
  run.sort((a,b)=>a-b);const n=run.length,keep=n-Math.ceil(n/10);let sum=0;for(let i=0;i<keep;i++)sum+=run[i];const chip=lates>n*.4;empty();return judged(sum/keep,chip,now,aim)}

 function tryOut(to,was,now){test={from:rung,was};trial=null;luck=0;return move(to,now)}
 function judged(mean,chip,now,aim){
  const good=goal(aim),slow=mean>good*1.12;
  if(test){const t=test;test=null;doubt=0;calm=now;
   if(mean<t.was*.8){testFails=0;testAfter=now;return false}   // it helped, so the picture was the reason after all
   if(beat>=21&&t.was<=beat*1.12)proven=beat;testAfter=now+MINUTE*++testFails**2;return move(t.from,now)}
  if(slow&&!chip){calm=now;
   if(trial!==null){if(++tries<3)return false;return refuse(trial,now)}luck=0;
   if(++doubt>1&&now>=testAfter){const to=levelBelow();if(to<L.rungs.length)return tryOut(to,mean,now);P.stuck=true}return false}
  doubt=0;
  if(slow){luck=0;if(trial!==null)return refuse(trial,now);if(now-rose<15e3)return refuse(rung+1,now);
   // Far too slow: go straight to the sharpness that should do. A third of a frame does not depend on it.
   const R=L.rungs,[l,s]=R[rung];let i=rung+1;while(i+1<R.length&&R[i+1][0]===l&&mean*(.35+.65*(R[i][1]/s)**2)>good*1.12)i++;
   if(i<R.length){fell(now);return move(i,now)}P.stuck=true;return false}
  P.stuck=false;if(trial!==null){trial=null;luck++;calm=rose=now}
  if(mean>good*1.04){calm=now;return false}
  if(rung<=L.top||now-calm<(luck?300:4000))return false;
  const no=i=>(shut.get(i)?.until||0)>now;let i=rung-1;if(luck&&i>L.top&&!no(i-1))i--;if(no(i)){luck=0;calm=now;return false}
  trial=rung;return move(i,now)}
 /** This rung is too much. Go back and leave it alone for a while, longer each time. */
 function refuse(back,now){const f=shut.get(rung)||{n:0};f.n++;f.until=now+MINUTE*f.n**2;shut.set(rung,f);trial=null;luck=0;rose=-1e9;return move(back,now)}

 /** It held for a while and is too much now. The second time within ten minutes of being open the rung closes too, or the picture would change back and forth for ever. */
 function fell(now){const f=shut.get(rung);if(!f||now-Math.max(f.fell||0,f.until)>10*MINUTE){shut.set(rung,{n:0,until:0,fell:now});return}f.n++;f.fell=now;f.until=now+MINUTE*f.n**2}

 /** The same place on the ladder of another window. What was learned about its rungs is only worth something while the size is about the same. */
 function fit(to){
  const same=JSON.stringify(to.rungs)===JSON.stringify(L.rungs)&&to.top===L.top,near=Math.abs(to.area-L.area)<=L.area*.1;if(same&&near)return P;
  if(test)rung=test.from;const [l,s]=L.rungs[rung],best=rung===L.top;L=to;let i=0;to.rungs.forEach((r,k)=>{const d=q=>Math.abs(q[0]-l)*10+Math.abs(q[1]-s);if(d(r)<d(to.rungs[i]))i=k});rung=Math.max(to.top,best?to.top:i);
  trial=test=null;luck=0;rose=-1e9;shut.clear();testAfter=testFails=0;empty();skip=6;P.stuck=false;return P}
 function go(level){const i=L.rungs.findIndex(r=>r[0]===level);if(i>=0){rung=i;trial=test=null;luck=0;empty();skip=6}return P}
 return P}
Object.assign(pace,{ladder,look,soft:chip=>SOFT.test(chip)});Rig.pace=pace;
})();
