// Sound effects and the original slowed-phonk soundtrack, all synthesized with the Web Audio API.
// s: {settings, get view, get boss, get level, get levelIndex}
window.createSuperVAudio=function(s){
 const MASTER_LEVELS=[['low','LOW',.2],['medium','MEDIUM',.35],['high','HIGH',.5],['max','MAX',.7]];
 const MUSIC_LEVELS=[['low','LOW',.05],['medium','MEDIUM',.09],['high','HIGH',.15],['max','MAX',.22]];
 const level=(list,id)=>(list.find(l=>l[0]===id)||list[2])[2];
 let audioCtx=null,master=null,musicTimer=0,musicStep=0;
 function masterGain(){return s.settings.sound?level(MASTER_LEVELS,s.settings.masterVolume):0}
 function wake(){
  if(!audioCtx){
   audioCtx=new(window.AudioContext||window.webkitAudioContext)();
   // a gentle limiter so loud moments never clip, even at MAX volume
   const limiter=audioCtx.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=6;limiter.ratio.value=8;limiter.attack.value=.003;limiter.release.value=.2;
   master=audioCtx.createGain();master.gain.value=masterGain();master.connect(limiter);limiter.connect(audioCtx.destination)
  }
  if(audioCtx.state==='suspended')audioCtx.resume();
  if(s.settings.music&&!musicTimer)startMusic()
 }
 function tone(freq,dur=.1,type='sine',vol=.12,slide=0){if(!s.settings.sound)return;wake();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioCtx.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),audioCtx.currentTime+dur);g.gain.setValueAtTime(vol,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.connect(g);g.connect(master);o.start();o.stop(audioCtx.currentTime+dur)}
 const SOUNDS={jump:[420,.11,'square',.08,180],slash:[250,.12,'sawtooth',.09,440],bolt:[360,.18,'triangle',.1,700],dash:[120,.17,'sawtooth',.1,560],coin:[760,.09,'sine',.08,380],stomp:[180,.12,'square',.1,-70],power:[510,.3,'sine',.1,600],hit:[140,.2,'sawtooth',.12,-80],death:[230,.42,'triangle',.12,-180],boss:[90,.45,'sawtooth',.15,-45],win:[520,.55,'triangle',.1,500],fall:[95,.24,'square',.1,-35],crumble:[130,.2,'sawtooth',.09,-75],checkpoint:[620,.3,'sine',.08,250],formEnd:[330,.24,'triangle',.08,-100],phase:[145,.5,'sawtooth',.1,280],tide:[70,.9,'sine',.14,40],achievement:[660,.45,'triangle',.1,660],land:[85,.09,'sine',.11,-35],alert:[880,.13,'square',.07,520]};
 // pitch > 1 raises the sound (used for coin and stomp chains)
 function sfx(name,pitch=1){const a=SOUNDS[name];if(a)tone(a[0]*pitch,a[1],a[2],a[3],a[4]*pitch)}
 // Music: an original slowed-phonk loop (distorted 808, clap, hats, pitched cowbell with reverb), sequenced ahead of time for tight timing.
 const PHONK={bpm:100,root:369.99,bass:92.5,realmKeys:[0,-2,-5,2,-3,-6],voidTempo:.84,
  bassBars:[0,0,-4,-2],
  bass808:[[0,3,7,10],[0,3,7,10],[0,3,7,10],[0,3,7,10,12,14]],
  bell:[[0,0],[3,0],[6,1],[8,0],[10,3],[12,1],[14,0],[16,7],[19,5],[22,3],[24,1],[26,3],[28,0],[30,-2],
   [32,0],[35,0],[38,1],[40,3],[42,5],[44,3],[46,1],[48,8],[51,7],[54,5],[56,3],[58,1],[60,0],[62,1]]};
 let musicDuck=null,musicDucked=null,musicBus=null,musicDrive=null,musicVerb=null,noiseBuffer=null,musicNext=0;
 function setupMusicGraph(){
  musicBus=audioCtx.createGain();musicBus.gain.value=level(MUSIC_LEVELS,s.settings.musicVolume);musicDuck=audioCtx.createGain();musicBus.connect(musicDuck);musicDuck.connect(master);
  const curve=new Float32Array(1024);for(let i=0;i<curve.length;i++){const x=i/(curve.length-1)*2-1;curve[i]=Math.tanh(3.2*x)}
  musicDrive=audioCtx.createWaveShaper();musicDrive.curve=curve;const driveOut=audioCtx.createGain();driveOut.gain.value=.55;musicDrive.connect(driveOut);driveOut.connect(musicBus);
  const rate=audioCtx.sampleRate,ir=audioCtx.createBuffer(2,Math.floor(rate*1.8),rate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  musicVerb=audioCtx.createConvolver();musicVerb.buffer=ir;const verbOut=audioCtx.createGain();verbOut.gain.value=.35;musicVerb.connect(verbOut);verbOut.connect(musicBus);
  noiseBuffer=audioCtx.createBuffer(1,Math.floor(rate*.5),rate);const n=noiseBuffer.getChannelData(0);for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1}
 function play808(freq,t,len){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.setValueAtTime(freq*2.6,t);o.frequency.exponentialRampToValueAtTime(freq,t+.05);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.9,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(musicDrive);o.start(t);o.stop(t+len+.02)}
 function playNoise(t,len,type,freq,vol,toVerb=0){const src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=noiseBuffer;f.type=type;f.frequency.value=freq;f.Q.value=type==='bandpass'?1.2:.7;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);src.connect(f);f.connect(g);g.connect(musicBus);if(toVerb){const sv=audioCtx.createGain();sv.gain.value=toVerb;g.connect(sv);sv.connect(musicVerb)}src.start(t);src.stop(t+len+.02)}
 function playCowbell(freq,t){const g=audioCtx.createGain(),f=audioCtx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq*2.1;f.Q.value=2.5;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.55,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+.3);
  [1,1.48].forEach(r=>{const o=audioCtx.createOscillator();o.type='square';o.frequency.value=freq*r;o.connect(f);o.start(t);o.stop(t+.32)});f.connect(g);g.connect(musicBus);g.connect(musicVerb)}
 function enraged(){return !!(s.boss&&s.boss.phase===2)}
 // Void Sanctum variant: a tritone lower, slower, sparser hats, a low drone and a darker bell line
 function isVoid(){return !!(s.level&&s.level.theme==='void')}
 function playDrone(freq,t,len){const o=audioCtx.createOscillator(),o2=audioCtx.createOscillator(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();o.type='sawtooth';o2.type='sawtooth';o.frequency.value=freq;o2.frequency.value=freq*1.006;f.type='lowpass';f.frequency.setValueAtTime(180,t);f.frequency.linearRampToValueAtTime(420,t+len*.5);f.frequency.linearRampToValueAtTime(160,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+len*.3);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(f);o2.connect(f);f.connect(g);g.connect(musicBus);g.connect(musicVerb);o.start(t);o2.start(t);o.stop(t+len+.02);o2.stop(t+len+.02)}
 const VOID_BELL={7:6,8:6,5:5,3:3,1:1,0:0,'-2':-1}
 function musicStepTime(){const fast=enraged()?1.14:1,hard=s.level.hard?1.04:1;return 60/(PHONK.bpm*fast*hard*(isVoid()?PHONK.voidTempo:1))/4}
 function playMusicStep(step,t){
  const dark=isVoid(),key=Math.pow(2,(dark?PHONK.realmKeys[5]:PHONK.realmKeys[s.levelIndex]||0)/12),bar=Math.floor(step/16)%4,beat=step%16,loopStep=step%64,dur=musicStepTime();
  if(PHONK.bass808[bar].includes(beat))play808(PHONK.bass*key*Math.pow(2,PHONK.bassBars[bar]/12),t,dur*(beat===14?2:3.2));
  if(beat===4||beat===12)playNoise(t,.16,'bandpass',1700,.75,.35);
  if(dark&&beat===0)playDrone(PHONK.bass*key*Math.pow(2,PHONK.bassBars[bar]/12)/2,t,dur*16);
  if(beat%(dark?4:2)===0)playNoise(t,.035,'highpass',7500,.22);
  if(bar===3&&beat>=12){playNoise(t,.03,'highpass',8000,.16);playNoise(t+dur/2,.03,'highpass',8000,.14)}
  if(enraged()&&beat%2===1)playNoise(t,.03,'highpass',7800,.12);
  const note=PHONK.bell.find(n=>n[0]===loopStep);if(note)playCowbell(PHONK.root*key*(dark?.5:1)*Math.pow(2,(dark?(VOID_BELL[note[1]]??note[1]):note[1])/12),t)}
 function startMusic(){if(!audioCtx||musicTimer)return;setupMusicGraph();musicTimer=setInterval(()=>{
  if(!s.settings.music||!s.settings.sound){musicNext=0;return}
  const now=audioCtx.currentTime,duck=s.view!=='playing';if(duck!==musicDucked){musicDucked=duck;musicDuck.gain.setTargetAtTime(duck?.5:1,now,.25)}if(!musicNext||musicNext<now-.2)musicNext=now+.06;
  while(musicNext<now+.14){playMusicStep(musicStep,musicNext);musicNext+=musicStepTime();musicStep++}},25)}
 // apply Sound on/off, Master volume and Music volume changes
 function applyVolume(){if(!audioCtx)return;const now=audioCtx.currentTime;master.gain.setTargetAtTime(masterGain(),now,.05);if(musicBus)musicBus.gain.setTargetAtTime(level(MUSIC_LEVELS,s.settings.musicVolume),now,.05)}
 // browsers only allow sound after the first click, tap or key press
 const firstWake=()=>{removeEventListener('pointerdown',firstWake,true);removeEventListener('keydown',firstWake,true);wake()};
 addEventListener('pointerdown',firstWake,true);addEventListener('keydown',firstWake,true);
 // background tabs throttle timers, so pause all audio while the tab is hidden
 document.addEventListener('visibilitychange',()=>{if(!audioCtx)return;if(document.hidden)audioCtx.suspend();else audioCtx.resume()});
 return {wake,sfx,tone,applyVolume,resetMusic(){musicStep=0},MASTER_LEVELS,MUSIC_LEVELS};
};
