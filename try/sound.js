// ---------- Sound. Every sound is made here in code: there are no sound files ----------
let audio=null,master=null,soundOn=localStorage.getItem('cityvet-sound')!=='off'
const VOICE=[430,290,360,400,520,280] // how high each breed barks
function sound(){ // browsers allow sound only after a tap
    try{
        if(!audio){audio=new (window.AudioContext||webkitAudioContext)();master=audio.createGain();master.gain.value=soundOn?1:0;master.connect(audio.destination)}
        if(audio.state!=='running')audio.resume()
    }catch(e){}
}
for(const k of ['pointerup','click','keydown'])document.addEventListener(k,sound,true)
function tone(out,at,f,len,v,type='triangle',to=f){ // one tone, which can slide to another
    const o=audio.createOscillator(),a=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,at+len)
    a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(v,at+.02);a.gain.exponentialRampToValueAtTime(.001,at+len);o.connect(a).connect(out);o.start(at);o.stop(at+len)
}
function hiss(out,at,len,v,f,q=1,soft=0){ // a short breath of noise. soft: it swells and fades. Otherwise it starts hard
    const n=Math.round(audio.sampleRate*len),b=audio.createBuffer(1,n,audio.sampleRate),a=b.getChannelData(0),s=audio.createBufferSource(),w=audio.createBiquadFilter()
    for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*v*(soft?Math.sin(i/n*Math.PI):Math.exp(-i/n*5))
    s.buffer=b;w.type='bandpass';w.frequency.value=f;w.Q.value=q;s.connect(w).connect(out);s.start(at)
}
const hack=(out,at)=>{hiss(out,at,.13,1,720,1.2);hiss(out,at+.17,.13,1,720,1.2)} // a cough
function bark(out,at,p){
    const o=audio.createOscillator(),w=audio.createBiquadFilter(),a=audio.createGain(),f=o.frequency
    o.type='sawtooth';f.setValueAtTime(p*.8,at);f.exponentialRampToValueAtTime(p*1.5,at+.04);f.exponentialRampToValueAtTime(p*.6,at+.17)
    w.type='bandpass';w.frequency.value=p*2.4;w.Q.value=.9;a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(.34,at+.015);a.gain.exponentialRampToValueAtTime(.001,at+.19)
    o.connect(w).connect(a).connect(out);o.start(at);o.stop(at+.2);hiss(out,at,.1,.25,p*3)
}
const tune=(out,at,list,step,v)=>list.forEach((f,i)=>tone(out,at+i*step,f,.35,v))
const SOUNDS={ // (where it goes, when, how high this dog barks)
    bark:(o,t,p)=>bark(o,t,p),cough:hack,
    happy:(o,t,p)=>{bark(o,t,p);bark(o,t+.24,p*1.08)},
    howl:(o,t,p)=>{tone(o,t,p*.9,.5,.14,'triangle',p*1.5);tone(o,t+.4,p*1.5,1.3,.16,'triangle',p*1.2)},
    stroke:(o,t)=>hiss(o,t,.3,.16,1500,.6,1),
    pant:(o,t)=>{for(let i=0;i<4;i++)hiss(o,t+i*.21,.15,i%2?.16:.24,i%2?900:1300,1,1)},
    boop:(o,t)=>tone(o,t,520,.13,.16,'sine',780),
    light:(o,t)=>{hiss(o,t,.03,.7,2600,2);hiss(o,t+.09,.03,.5,1900,2)},
    touch:(o,t)=>hiss(o,t,.4,.16,1100,.6,1),
    thermo:(o,t)=>{tone(o,t,1400,.11,.08,'sine');tone(o,t+.16,1400,.16,.08,'sine')},
    swab:(o,t)=>{hiss(o,t,.14,.3,2400,1,1);hiss(o,t+.17,.14,.3,2900,1,1)},
    needle:(o,t)=>{hiss(o,t,.24,.22,4200,1.5,1);hiss(o,t+.26,.03,.6,1600,2)},
    treat:(o,t)=>{for(const x of [0,.12,.22,.36])hiss(o,t+x,.07,.6,1700,1.4)},
    door:(o,t)=>{tone(o,t,150,.2,.34,'sine',70);hiss(o,t+.16,.04,.6,1300,2)},
    paper:(o,t)=>{hiss(o,t,.16,.35,3400,.7,1);hiss(o,t+.13,.2,.45,4300,.7,1)},
    name:(o,t)=>tone(o,t,880,.16,.07,'sine'),
    clue:(o,t)=>tune(o,t,[659,988],.13,.15),
    prize:(o,t)=>tune(o,t,[784,988,1175,1568],.09,.12),
    dawn:(o,t)=>{for(const x of [0,.17,.62])tone(o,t+x,2300,.1,.05,'sine',3100);tune(o,t+.15,[392,523,659],.18,.1)},
    won:(o,t)=>{tune(o,t,[523,659,784,1047,784,1047],.15,.16);tone(o,t+.9,1319,.9,.13)},
    lost:(o,t)=>tune(o,t,[523,440,392,440],.26,.13)
}
function hear(k,d,wait=0){if(soundOn&&audio?.state==='running')SOUNDS[k]?.(master,audio.currentTime+.01+wait,d?VOICE[d.breed]*(d.age==='puppy'?1.45:d.age==='senior'?.88:1):0)}
function dogSounds(now,act){ // every frame of the close-up: what the dog does can be heard once
    const d=V.dog,once=(k,on,name=k)=>{if(on&&!V.noisy[k])hear(name,d);V.noisy[k]=on}
    V.noisy??={};once('cough',V.cough>0);once('boop',V.boop>.5)
    if(V.calling!==act){V.calling=act;V.calls=0} // a few barks or howls are enough: after that only the picture goes on
    const voice=V.bark>.3||act==='howls'&&now%2600<1900;if(voice&&!V.noisy.voice&&++V.calls<=3)hear(act==='howls'?'howl':'bark',d);V.noisy.voice=voice
    once('hello',!V.sign&&['wiggle','joy','tilt'].includes(act),'bark')
    if(V.finger&&V.rub>0){
        if(now>(V.strokeAt||0)){V.strokeAt=now+430;hear('stroke')}
        if(V.joy>.8&&now>(V.pantAt||now+1)){V.pantAt=now+3200;hear('pant')}
        V.pantAt??=now+900
    }
}
function listen(rough){ // the dog's breath in the stethoscope: smooth, or with crackles
    if(!audio)return
    const rate=audio.sampleRate,n=Math.round(rate*2.6),b=audio.createBuffer(1,n,rate),a=b.getChannelData(0);let low=0,pop=0
    for(let i=0;i<n;i++){const air=Math.abs(Math.sin(i/rate*Math.PI/.65))**1.5;low+=(Math.random()*2-1-low)*.07;if(rough&&air>.4&&Math.random()<18/rate)pop=1;a[i]=low*air*1.3+pop*(Math.random()-.5)*.5;pop*=.985}
    const out=audio.createBufferSource();out.buffer=b;out.connect(master);out.start()
}
function soundSwitch(){ // 🔊 or 🔇, in the top bar and in the help
    for(const b of document.querySelectorAll('[data-sound]')){b.textContent=(soundOn?'🔊':'🔇')+(tall||b.closest('header')?'':' '+t(soundOn?'soundOn':'soundOff'));b.title=t(soundOn?'soundOn':'soundOff');b.setAttribute('aria-label',b.title)}
}
document.addEventListener('click',e=>{
    if(!e.target.closest?.('[data-sound]'))return
    soundOn=!soundOn;localStorage.setItem('cityvet-sound',soundOn?'on':'off');if(master)master.gain.value=soundOn?1:0;soundSwitch();hear('clue')
})
