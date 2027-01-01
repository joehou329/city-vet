// ---------- The opening of the short game: 15 seconds on the street, which can be skipped ----------
// It uses only what the player can see on the map: dogs that cough and the confirmed dog.
let filmSeen=false
function film(done){
    const sick=S.dogs.filter(d=>d.cough!==null&&!isPos(d)&&d.place!=='gone'),at=p=>sick.find(d=>d.place===p)
    const pos=S.dogs.find(isPos),star=at('daycare')||at('park')||sick[0]||pos // when no other dog coughs, it is the story of the confirmed dog
    if(filmSeen||still||!star)return done()
    filmSeen=true
    const yard=star.place==='park'?'park':'daycare',next=sick.find(d=>d!==star&&d.place!==yard)||sick.find(d=>d!==star)
    const pals=S.dogs.filter(d=>d.cough===null&&!isPos(d)&&d.place===yard).slice(0,2),T=t('film'),box=$('film')
    box.innerHTML=`<canvas></canvas><p aria-live="polite"></p><button>${T.skip}</button>`
    const cv=box.querySelector('canvas'),g=cv.getContext('2d'),say=box.querySelector('p'),begin=performance.now()
    const spot=d=>[actors[d.id].x,actors[d.id].y],[mx,my]=MID[yard],on=(p,w,h)=>[...screen(...p,20),w,h],whole=[MAP.w/2,MAP.h/2,MAP.w,MAP.h]
    const run=(t,lag)=>{const a=Math.PI/2+(Math.min(t,4)-4)*1.7-lag;return [mx+Math.cos(a)*92,my+Math.sin(a)*46,Math.sin(a)>0?1:0]} // round the yard, and then stop
    const shots=[[0,on([mx,my],300,230)],[4,on([mx,my+46],210,160)],...next?[[7,on(spot(next),330,250)],[8.3,on(spot(next),210,170)]]:[],[10,on(spot(pos),220,180)],[12.8,whole]] // when, where, how much of the street
    const lines=[[0,''],...next?[[8.6,T.again]]:[],[10.6,T.food],[12.9,''],[13.4,T.who]]
    const coughs=[[star,4.4],[star,5],...next?[[next,8.4],[next,9]]:[]],marks=[pos,...sick]
    const stop=filmSound(coughs.map(c=>c[1]))
    let alive=true
    box.querySelector('button').onclick=()=>box.close()
    box.onclose=()=>{alive=false;stop();box.innerHTML='';done()}
    box.showModal()
    const paint=now=>{
        if(!alive)return
        requestAnimationFrame(paint)
        const t=Math.max(0,now-begin)/1000,W=cv.clientWidth,H=cv.clientHeight,r=Math.min(2,devicePixelRatio||1)
        if(t>16.5)return box.close()
        if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}
        const i=shots.findLastIndex(s=>t>=s[0]),u=i?Math.min(1,(t-shots[i][0])/1.1):1,e=u*u*(3-2*u),v=shots[i][1].map((n,j)=>i?shots[i-1][1][j]+(n-shots[i-1][1][j])*e:n),k=Math.min(W/v[2],H/v[3])
        g.setTransform(r,0,0,r,0,0);g.fillStyle='#b9d596';g.fillRect(0,0,W,H)
        g.setTransform(r*k,0,0,r*k,r*(W/2-v[0]*k),r*(H/2-v[1]*k));g.drawImage(ground,0,0,MAP.w,MAP.h)
        const home=t>=12.8,cast=t>=10?[]:[star,...pals],show=[]
        for(const d of S.dogs){
            const n=cast.indexOf(d),p=spot(d)
            if(d.place==='gone'||n<0&&t<10&&d.place===yard&&Math.hypot((p[0]-mx)/135,(p[1]-my)/105)<1&&d!==next)continue // room to play
            const [x,y,face]=n<0?[...p,actors[d.id].head]:run(t,n*.95)
            show.push({d,face:n>0&&t>4?1:face,walk:n>=0&&t<4?1+t*9+n:0,xy:screen(x,y)})
        }
        const ballAt=t<4?run(t,-.8):[run(4,-.8)[0]-90*(1-Math.exp(4-t)),run(4,-.8)[1]+14*(1-Math.exp(4-t))]
        if(t<10){const [x,y]=screen(...ballAt),up=t<4?Math.abs(Math.sin(t*6))*9:0;blob(g,x,y+1,6,3,'#2b345a3a');blob(g,x,y-6-up,6,6,'#e8573f');blob(g,x-2,y-8-up,2,2,'#ffffff99')}
        for(const {d,face,walk,xy:[x,y]} of show.sort((a,b)=>a.xy[1]-b.xy[1])){
            const c=coughs.find(c=>c[0]===d&&t>=c[1]&&t<c[1]+.6),p=c?(t-c[1])/.6:0,f=face===1?-1:1
            if(d===pos&&t>9.5&&!home)owner(g,actors[d.id].x-f*34,actors[d.id].y-6)
            g.save();g.translate(x+f*Math.sin(p*3.14)*4,y+Math.sin(p*3.14)*2);g.scale(.4,.4);drawDog(g,0,0,d,2.5,walk,face);g.restore()
            if(c)for(const o of [-5,1,6])blob(g,x+f*(30+p*26),y-20+o*(.5+p),2.5+p*6,2.5+p*5,`rgba(255,255,255,${.95-p*.9})`)
            const m=marks.indexOf(d),pop=home?clamp((t-13.2-m*.2)*5,0,1):0
            if(m>=0&&pop){const y2=y-54,w=11*pop*Math.max(1,1/k);blob(g,x,y2,w+2,w+2,'#fff');blob(g,x,y2,w,w,m?'#d8700f':'#c9304a');g.fillStyle='#fff';g.font=`900 ${w*1.5}px system-ui`;g.textAlign='center';g.textBaseline='middle';g.fillText(m?'!':'+',x,y2+w*.08)}
        }
        if(t>10&&!home){const [x,y]=screen(...spot(pos),60),ring=(t*1.1)%1<.5?Math.sin(t*50)*.22:0;g.save();g.translate(x+42,y-22);g.rotate(ring);g.font='26px system-ui';g.textAlign='center';g.fillText('☎️',0,0);g.restore()}
        const line=lines.findLast(l=>t>=l[0])[1];if(say.textContent!==line){say.textContent=line;say.className=line?'on':''}
    }
    requestAnimationFrame(paint)
}
const owner=(g,x,y)=>{solid(g,[...block(x-6,y-5,0,12,10,15,'#39456b'),...block(x-8,y-6,15,16,12,20,'#e07a5f'),...block(x-5,y-5,36,11,10,12,'#e8b48c'),...block(x-6,y-6,46,13,12,5,'#4a2f22')])}
function filmSound(coughs){ // a light tune, which stops for the cough. Returns a way to end it
    sound();if(!audio)return ()=>{}
    const out=audio.createGain(),t0=audio.currentTime+.05;out.gain.value=.5;out.connect(audio.destination)
    const note=(at,f,len,v,type='triangle')=>{const o=audio.createOscillator(),a=audio.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(0,t0+at);a.gain.linearRampToValueAtTime(v,t0+at+.02);a.gain.exponentialRampToValueAtTime(.001,t0+at+len);o.connect(a).connect(out);o.start(t0+at);o.stop(t0+at+len)}
    ;[523,659,784,659,880,784,659,587,523,659,784,1047,880,784,659,784].forEach((f,i)=>note(i*.25,f,.3,.16))
    ;[[5.8,330],[6.4,294],[7.2,330],[7.8,392],[9.6,294],[12.9,392],[13.2,494],[13.5,587],[14.1,784]].forEach(([at,f])=>note(at,f,.9,.14))
    for(const at of [10.1,10.25,10.4,11.1,11.25,11.4])note(at,1180,.12,.05,'square')
    for(const c of coughs)for(const at of [c,c+.17]){
        const n=Math.round(audio.sampleRate*.13),b=audio.createBuffer(1,n,audio.sampleRate),a=b.getChannelData(0),s=audio.createBufferSource(),q=audio.createBiquadFilter()
        for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/n*5)
        s.buffer=b;q.type='bandpass';q.frequency.value=720;q.Q.value=1.2;s.connect(q).connect(out);s.start(t0+at)
    }
    return ()=>out.disconnect()
}
