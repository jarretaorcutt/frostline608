/* Inside the gold mine, part 9: short sounds, made on the spot. Solid rock rings and loose rock thuds. You have to hear that one to learn it.
   Quiet when the site is muted, and nothing plays before a visitor does something. */
(function(){
'use strict';
const In=window.Inside,A=window.AudioContext||window.webkitAudioContext;if(!In||!A)return;
const M=In.mine||(In.mine={zones:{}});let c=null,out=null,hush=null;
function ready(){if(window.FrostSound&&window.FrostSound.muted)return false;try{if(!c){c=new A();out=c.createGain();out.gain.value=.42;out.connect(c.destination);const n=c.sampleRate*2;hush=c.createBuffer(1,n,c.sampleRate);const d=hush.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}if(c.state==='suspended')c.resume().catch(()=>{});return true}catch{return false}}
const env=(g,t,up,dur,v)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+up);g.gain.exponentialRampToValueAtTime(.0001,t+dur)};
/** One note. f to g in Hz over dur seconds, v is how loud. */
function note(at,f,dur,v,type='sine',g=f,up=.003){const t=c.currentTime+at,o=c.createOscillator(),e=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(g!==f)o.frequency.exponentialRampToValueAtTime(g,t+dur);env(e,t,up,dur,v);o.connect(e);e.connect(out);o.start(t);o.stop(t+dur+.05)}
/** A rush of air or gravel: noise through a filter that slides from f to g. */
function rush(at,type,f,g,dur,v,up=.01,q=.7){const t=c.currentTime+at,s=c.createBufferSource(),l=c.createBiquadFilter(),e=c.createGain();s.buffer=hush;s.loop=true;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);l.frequency.exponentialRampToValueAtTime(g,t+dur);env(e,t,up,dur,v);s.connect(l);l.connect(e);e.connect(out);s.start(t,Math.random()*1.5);s.stop(t+dur+.05)}
const ring=at=>{for(const [f,v,d] of [[1870,.16,.55],[2960,.1,.4],[4410,.05,.26]])note(at,f,d,v);rush(at,'highpass',3200,3000,.03,.16,.001)},thud=at=>{note(at,150,.16,.42,'sine',74);rush(at,'lowpass',420,160,.11,.4,.002)};
const HEAR={
 tap(){ring(0);ring(.34);thud(.86);thud(1.2)},                                      // two on good rock, two on the loose piece
 fall(){rush(0,'bandpass',900,500,.32,.12,.02);thud(.78);note(.78,58,.5,.6,'sine',34);for(let i=0;i<7;i++)rush(.84+i*.07*(1+i*.12),'bandpass',1500-i*110,700,.06,.2/(1+i*.4),.002,1.4)},
 fan(){rush(0,'bandpass',90,620,3.2,.3,1.9,.6);note(0,46,3.2,.13,'triangle',188,1.6)},fanOff(){rush(0,'bandpass',620,90,2.2,.26,.05,.6);note(0,188,2.2,.12,'triangle',40,.03)},
 diesel(){for(let i=0;i<4;i++)note(i*.13,92,.1,.16,'sawtooth',66);rush(.5,'lowpass',210,300,2,.5,.2);note(.5,38,2,.2,'sawtooth',52,.15)},electric(){note(0,210,1.5,.07,'triangle',520,.4);note(0,420,1.5,.03,'sine',1040,.4)},quit(){rush(0,'lowpass',260,70,.9,.3,.02);note(0,50,.8,.14,'sawtooth',24)},
 hiss(){rush(0,'highpass',3600,2600,1.9,.17,.06)},whir(){for(let i=0;i<16;i++)rush(i*.17,'bandpass',980,620,.15,.1,.05,2)},drill(){rush(0,'bandpass',620,1300,3.6,.07,.4,3)},clank(){note(0,320,.3,.13,'triangle',300);note(0,811,.22,.07);rush(0,'bandpass',1800,900,.06,.24,.002)},tink(){note(0,3120,.3,.08);note(.004,4890,.2,.04)}};
/** Play one by name. Says nothing when it cannot. */
M.hear=n=>{if(HEAR[n]&&ready())try{HEAR[n]()}catch{}};
})();
