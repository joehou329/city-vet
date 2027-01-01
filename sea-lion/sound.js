// ---------- Sound. Every sound is made here in code: there are no sound files ----------
const HERE=' '+location.pathname // the same browser may hold level 1 and other copies: every key has the address in it
let audio=null,master=null,soundOn=localStorage.getItem('sealion-sound'+HERE)!=='off'
function wake(){ // browsers allow sound only after a tap
    try{
        if(!audio){audio=new (window.AudioContext||webkitAudioContext)();master=audio.createGain();master.gain.value=soundOn?1:0;master.connect(audio.destination)}
        if(audio.state!=='running')audio.resume()
    }catch(e){}
}
for(const k of ['pointerup','click','keydown'])document.addEventListener(k,wake,true)
function tone(at,f,len,v,type='triangle',to=f){
    const o=audio.createOscillator(),a=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,at+len)
    a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(v,at+.02);a.gain.exponentialRampToValueAtTime(.001,at+len);o.connect(a).connect(master);o.start(at);o.stop(at+len)
}
function hiss(at,len,v,f,q=1,soft=0){
    const n=Math.round(audio.sampleRate*len),b=audio.createBuffer(1,n,audio.sampleRate),a=b.getChannelData(0),s=audio.createBufferSource(),w=audio.createBiquadFilter()
    for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*v*(soft?Math.sin(i/n*Math.PI):Math.exp(-i/n*5))
    s.buffer=b;w.type='bandpass';w.frequency.value=f;w.Q.value=q;s.connect(w).connect(master);s.start(at)
}
function ark(at,p){ // one bark of a sea lion: rough and deep
    const o=audio.createOscillator(),w=audio.createBiquadFilter(),a=audio.createGain(),f=o.frequency
    o.type='sawtooth';f.setValueAtTime(p*.8,at);f.exponentialRampToValueAtTime(p*1.25,at+.06);f.exponentialRampToValueAtTime(p*.7,at+.26)
    w.type='bandpass';w.frequency.value=p*3.2;w.Q.value=.8;a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(.3,at+.02);a.gain.exponentialRampToValueAtTime(.001,at+.28)
    o.connect(w).connect(a).connect(master);o.start(at);o.stop(at+.3);hiss(at,.16,.2,p*4)
}
const NOISE={
    bark:(t,p)=>{ark(t,p);ark(t+.34,p*1.05)},happy:(t,p)=>{for(const i of [0,1,2])ark(t+i*.27,p*(1+i*.06))},
    splash:t=>{hiss(t,.5,.5,900,.6);hiss(t+.07,.6,.3,2200,.6)},spray:t=>hiss(t,.3,.14,2600,.5,1),throw:t=>hiss(t,.3,.16,1200,.8,1),gulp:t=>{tone(t,300,.14,.2,'sine',120);tone(t+.12,210,.12,.16,'sine',100)},
    drop:t=>tone(t,900,.09,.1,'sine',1500),pill:t=>tone(t,620,.12,.16,'sine',880),gate:t=>{hiss(t,.35,.3,700,2);tone(t+.3,160,.2,.25,'sine',90)},
    good:t=>[659,784,988].forEach((f,i)=>tone(t+i*.12,f,.35,.13)),dawn:t=>[392,523,659].forEach((f,i)=>tone(t+i*.18,f,.4,.1)),
    won:t=>[523,659,784,1047,784,1047].forEach((f,i)=>tone(t+i*.15,f,.35,.15)),lost:t=>[523,440,392,440].forEach((f,i)=>tone(t+i*.26,f,.35,.12))
}
const hear=(k,a)=>{if(soundOn&&audio?.state==='running')NOISE[k](audio.currentTime+.01,a?170+a.id*17:0)}
