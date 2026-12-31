// ---------- A visit on the phone: one dog, close up. The player can pet it, and the vet's work happens with the dog. ----------
// index.html decides when a visit is open and sends every action to Mesa. This file only draws and feels.
// The dog shows only what the player may know: it looks ill only when it has a visible cough.
//   canVisit()    which dogs have a close-up so far
//   openVisit()   the player opens a dog
//   drawVisit()   one frame
//   holdSwab()    the player holds the swab. done() runs when it touches the nose
//   callOwner()   the owner comes in and talks
const canVisit=d=>d.breed===2&&d.place!=='gone' // border collies first
const scene=document.getElementById('scene'),Q=scene.getContext('2d')
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches
const friends=new Map // how well each dog knows the player in this game: 0 to 1
let V=null
const ease=(v,to,dt,speed)=>v+(to-v)*(1-Math.exp(-dt*speed)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const ill=d=>d.cough!==null
function openVisit(d){
    if(V?.id===d.id)return V.dog=d
    const known=friends.get(d.id)??(d.social<1?0:.6)
    V={id:d.id,dog:d,last:performance.now(),warm:known,shy:known<.5?1:0,joy:0,wag:0,look:[0,0],gaze:[0,0],gazeAt:0,blink:0,blinkAt:performance.now()+1500,tilt:0,tiltTo:0,cough:0,
        coughAt:performance.now()+3500,finger:null,stroke:0,rub:0,lean:0,home:d.until!==null?1:0,owner:0,ownerOn:false,swab:null,nose:0,boop:0,bits:[]}
}
function holdSwab(done){V.swab=V.swab?null:{x:0,y:0,hold:0,free:true,done}}
function callOwner(on=true){V.ownerOn=on;V.talk=performance.now()+(on?3200:0)}

// ---------- Drawing helpers ----------
const shape=(fill,...p)=>{ // p: first point, then curves of 2, 4 or 6 numbers
    Q.beginPath();Q.moveTo(...p[0]);for(const q of p.slice(1))q.length===2?Q.lineTo(...q):q.length===4?Q.quadraticCurveTo(...q):Q.bezierCurveTo(...q)
    if(fill){Q.closePath();Q.fillStyle=fill;Q.fill()}
}
const oval=(x,y,w,h,fill,turn=0)=>{Q.beginPath();Q.ellipse(x,y,Math.max(.1,w),Math.max(.1,h),turn,0,7);Q.fillStyle=fill;Q.fill()}
const line=(w,color,...p)=>{shape(null,...p);Q.lineWidth=w;Q.strokeStyle=color;Q.lineCap=Q.lineJoin='round';Q.stroke()}
const slab=(x,y,w,h,r,fill)=>{Q.beginPath();Q.roundRect(x,y,w,h,r);Q.fillStyle=fill;Q.fill()}
const shade=(from,to,y1,y2)=>{const g=Q.createLinearGradient(0,y1,0,y2);g.addColorStop(0,from);g.addColorStop(1,to);return g}

// ---------- The rooms ----------
function clinicRoom(H,T){
    slab(0,0,400,H,0,shade('#cfeaf0','#eaf5f1',0,T))
    slab(0,T-86,400,90,0,'#a9d5d8');slab(0,T-90,400,6,0,'#ffffff')
    slab(24,52,92,96,8,'#fff');slab(31,59,78,82,4,shade('#8fd0ee','#d6f0d9',59,141));oval(86,82,11,11,'#fff3b8');shape('#8cc47b',[31,141],[50,112,70,128],[92,106,109,122],[109,141]);slab(68,59,4,82,0,'#fff')
    slab(292,66,88,8,3,'#b98556');slab(292,118,88,8,3,'#b98556')
    ;[[300,38,16,'#e86a5b'],[320,30,18,'#f4c04d'],[343,42,14,'#6aa9d8'],[360,34,13,'#8f79c9']].forEach(([x,y,w,c])=>{slab(x,y,w,66-y,4,c);slab(x+2,y+8,w-4,8,1,'#ffffffcc')})
    slab(304,92,30,26,5,'#fff');slab(316,97,6,16,1,'#d8394f');slab(311,102,16,6,1,'#d8394f');oval(356,108,13,10,'#d9a56c');oval(344,101,5,5,'#d9a56c');oval(368,101,5,5,'#d9a56c')
}
function homeRoom(H,T){
    slab(0,0,400,H,0,shade('#f7dcc0','#fbeedd',0,T))
    for(let x=14;x<400;x+=44)slab(x,0,14,T,0,'#ffffff30')
    slab(30,46,104,112,8,'#fff');slab(38,54,88,96,4,shade('#39467f','#8f86c4',54,150));oval(100,80,13,13,'#fff2c4');oval(94,76,12,12,'#4b558d');[[56,72],[70,104],[108,118],[52,126]].forEach(([x,y])=>oval(x,y,1.8,1.8,'#fff'));slab(80,54,4,96,0,'#fff')
    slab(286,58,70,58,6,'#a9764c');slab(293,65,56,44,3,'#fdf6e8');oval(321,92,13,10,'#d98d7a');[[307,80],[316,74],[327,74],[336,80]].forEach(([x,y])=>oval(x,y,5,6,'#d98d7a'))
    slab(0,T-34,400,H,0,'#d7a77a');slab(0,T-38,400,6,0,'#fff')
}
function table(T,H){slab(-10,T,420,16,8,'#f7fbfc');slab(-10,T+12,420,H-T,0,shade('#7fb9c4','#5c9dac',T,H));slab(-10,T+12,420,7,0,'#4b8b9b55')}
function bedBack(T){oval(200,T-24,186,74,'#6a55ab')}
function bedFront(T,H){
    slab(0,T+40,400,H,0,'#d7a77a');oval(200,T+74,196,18,'#8a5d3c44')
    shape('#8d78cf',[14,T-12],[14,T-34,52,T-26],[200,T+16,348,T-26],[386,T-34,386,T-12],[392,T+76,330,T+78],[200,T+90,70,T+78],[8,T+76,14,T-12])
    line(4,'#b3a3e4',[26,T-14],[200,T+30,374,T-14]);for(const x of [92,164,236,308])oval(x,T+48,7,7,'#b3a3e4')
}

// ---------- The dog. (0,0) is the middle of the table edge ----------
function paw(x,y,fur,line_){
    slab(x-27,y-30,54,44,20,fur);oval(x,y+3,30,16,fur)
    line(2.6,line_,[x-10,y+4],[x-9,y+13]);line(2.6,line_,[x+10,y+4],[x+9,y+13])
}
function dogBody(C,now){
    const breath=quiet?0:Math.sin(now/780)*2.4,a=V.tail
    Q.save();Q.scale(-1,1);Q.translate(74,-52);Q.rotate(a) // tail
    shape(C.coat,[-14,20],[40,-20,44,-84],[48,-122,74,-134],[96,-96,82,-48],[66,14,14,34]);shape(C.light,[45,-90],[50,-124,76,-140],[98,-112,88,-70],[72,-92,45,-90]);Q.restore()
    shape(shade(C.coat,C.dark,-150,20),[-66,-150],[-128-breath,-90,-116-breath,30],[116+breath,30],[128+breath,-90,66,-150])
    shape(C.light,[-46,-150],[-70-breath,-60,-50,30],[50,30],[70+breath,-60,46,-150])
    for(const [x,y] of [[-30,-44],[0,-30],[30,-44],[-16,-14],[16,-14]])line(3,C.crease,[x-8,y-6],[x,y+7,x+8,y-6])
}
function neckerchief(C){
    shape(C.scarf,[-76,-138],[0,-92,76,-138],[82,-116,60,-104],[24,-76,4,-44],[0,-40,-4,-44],[-24,-76,-60,-104],[-82,-116,-76,-138]);line(3,'#ffffff55',[-66,-122],[0,-82,66,-122])
    for(const [x,y] of [[-30,-92],[0,-80],[30,-92],[-10,-64],[12,-66]])oval(x,y,3.4,3.4,'#ffffffaa')
}
function ear(side,C,lift){ // half up, with a tip that folds over
    Q.save();Q.scale(side,1);Q.translate(62,-62);Q.rotate(lift)
    shape(C.coat,[-34,-4],[-30,-60,8,-78],[34,-84,44,-62],[50,-20,30,26],[-2,30,-34,-4]);shape(C.ear,[-14,-8],[-10,-46,10,-60],[24,-40,20,12],[2,14,-14,-8])
    shape(C.dark,[2,-78],[30,-92,52,-66],[66,-46,58,-22],[34,-30,18,-52],[8,-62,2,-78]);Q.restore()
}
function eye(x,y,C,shut,happy,squeeze,side){
    if(happy>.5||squeeze){squeeze?line(5,C.ink,[x+13*side,y-8],[x-6*side,y],[x+13*side,y+8]):line(5.5,C.ink,[x-17,y+5],[x,y-17,x+17,y+5]);return}
    const open=1-shut;if(open<.14)return line(5,C.ink,[x-16,y],[x,y+9,x+16,y])
    Q.save();Q.beginPath();Q.ellipse(x,y,19,21*Math.min(1,open*1.15),0,0,7);Q.clip()
    oval(x,y,19,21,C.ink);const g=V.gaze;oval(x+g[0]*4,y+g[1]*4+2,14.5,16.5,'#7b4a22');oval(x+g[0]*4,y+g[1]*4+7,9.5,8,'#b9772f');oval(x+g[0]*5,y+g[1]*5+1,8.5,10,'#15131c')
    oval(x-6+g[0]*2,y-8+g[1]*2,5.8,6.4,'#fff');oval(x+6+g[0]*2,y+7,2.8,2.8,'#ffffffcc');Q.restore()
    if(open<.92)line(4,C.dark,[x-19,y-19*open+3],[x,y-25*open,x+19,y-19*open+3])
}
function dogHead(C,now){
    const d=V.dog,g=V.gaze,shut=Math.max(V.blink,V.doze),happy=V.joy>.45&&V.finger?1:0,cough=V.cough>0,bark=cough?Math.abs(Math.sin(V.cough*9.4)):0
    ear(-1,C,V.ears);ear(1,C,V.ears)
    shape(shade(C.lit,C.coat,-100,60),[0,-98],[46,-104,84,-66],[112,-26,104,26],[98,46,110,58],[88,62,80,74],[44,100,0,100],[-44,100,-80,74],[-88,62,-110,58],[-98,46,-104,26],[-112,-26,-84,-66],[-46,-104,0,-98])
    for(const s of [-1,1]){line(3,C.dark+'66',[s*88,30],[s*80,40,s*84,50]);line(3,C.dark+'66',[s*74,48],[s*66,58,s*70,68]);line(3,C.lit,[s*52,-78],[s*60,-74,s*62,-64])}
    const mx=g[0]*7,my=g[1]*5
    shape(C.light,[-9,-98],[0,-101,9,-98],[8+mx*.4,-50,20+mx*.7,-12],[70+mx,8,70+mx,48],[62,98,0,99],[-62,98,-70+mx,48],[-70+mx,8,-20+mx*.7,-12],[-8+mx*.4,-50,-9,-98])
    for(const side of [-1,1])eye(45*side+mx*.6,-12+my*.6,C,shut,happy,cough||V.boop>.3,side)
    for(const s of [-1,1])oval(s*44+mx*.7,-46+my-V.joy*5+(V.shy>.4?-3:0),10,6,C.tan,s*.25)
    if(V.joy>.05)for(const s of [-1,1]){Q.globalAlpha=Math.min(.42,V.joy*.5);oval(s*70+mx*.6,28,17,11,'#f28b8b');Q.globalAlpha=1}
    const open=Math.max(bark,V.joy>.3&&!V.doze?Math.min(1,(V.joy-.3)*2):0) // mouth
    if(open>.05){
        shape('#7c2b38',[-24+mx,57+my],[0+mx,68+my,24+mx,57+my],[24+mx,62+my+26*open,0+mx,64+my+30*open],[-24+mx,62+my+26*open,-24+mx,57+my])
        if(!cough){const pant=quiet?0:Math.sin(now/130)*2;shape('#f2818d',[-13+mx,72+my],[0+mx,64+my,13+mx,72+my],[18+mx,80+my+24*open+pant,0+mx,84+my+24*open+pant],[-18+mx,80+my+24*open+pant,-13+mx,72+my]);line(2,'#d9616f',[mx,74+my],[mx,82+my+14*open])}
    }
    const wrinkle=V.boop*4
    line(4,C.ink,[mx,36+my],[mx,54+my]);line(4,C.ink,[-28+mx,54+my-V.joy*4],[-14+mx,68+my,mx,54+my],[14+mx,68+my,28+mx,54+my-V.joy*4])
    for(const s of [-1,1])for(const [x,y] of [[34,40],[44,50],[32,52]])oval(s*x+mx,y+my,1.9,1.9,'#b9a99c')
    shape(C.ink,[-21+mx,14+my-wrinkle],[mx,3+my-wrinkle,21+mx,14+my-wrinkle],[24+mx,28+my,mx,39+my],[-24+mx,28+my,-21+mx,14+my-wrinkle]);oval(-7+mx,15+my-wrinkle,7,3.6,'#ffffff77',-.2)
    if(cough)for(let i=0;i<3;i++){Q.globalAlpha=bark;line(4,'#fff',[60+i*17+mx,66+i*11],[72+i*17+mx,72+i*9,70+i*19+mx,84+i*9]);Q.globalAlpha=1}
    V.at={nose:[mx,22+my]}
}
function person(d,x,y,talk,now){ // the owner
    const i=d.id*7+3,skin=['#f2c9a5','#c98f62','#8a5a3c','#e8b48c'][i%4],hair=['#3a2a26','#7a4a2c','#c9a05a','#5b5560'][(i>>1)%4],shirt=['#e2795d','#4f9d8b','#5b7fc4','#d9a336'][(i>>2)%4]
    Q.save();Q.translate(x,y+(quiet?0:Math.sin(now/900)*1.5))
    oval(0,-118,48,52,hair);shape(shirt,[-74,120],[-78,-40,-26,-52],[26,-52],[78,-40,74,120]);slab(-15,-72,30,30,12,skin);shape('#ffffff55',[-20,-52],[0,-34,20,-52],[0,-44,-20,-52])
    oval(0,-108,38,42,skin);shape(hair,[-40,-112],[-38,-158,4,-156],[42,-154,40,-108],[26,-134,-8,-134],[-30,-132,-40,-112])
    const blink=!quiet&&now%3700<130;for(const s of [-14,14])blink?line(3,'#2b2430',[s-5,-108],[s+5,-108]):oval(s,-108,3.8,4.6,'#2b2430')
    line(2.6,'#2b2430aa',[-19,-119],[-14,-122,-9,-119]);line(2.6,'#2b2430aa',[9,-119],[14,-122,19,-119]);oval(0,-98,3,4,'#00000022')
    talk&&!quiet?oval(0,-86,7,2+Math.abs(Math.sin(now/90))*5,'#8c3340'):line(3,'#8c3340',[-9,-88],[0,-80,9,-88]);for(const s of [-24,24])oval(s,-94,6,4,'#e8787855');Q.restore()
}
function glove(x,y,turn){ // the vet's hand with the swab. (x,y) is the cotton tip
    Q.save();Q.translate(x,y);Q.rotate(turn);line(6,'#f4f1ea',[0,8],[0,118]);line(1.5,'#cfc8bb',[2.5,16],[2.5,110]);oval(0,0,7.5,13,'#fff');oval(-2,-3,3,6,'#eef3f8')
    slab(-20,96,46,72,20,'#6fb7dd');slab(-24,86,18,42,9,'#86c8ea');slab(2,84,16,44,8,'#86c8ea');slab(16,92,15,40,7,'#79bfe4');slab(-22,152,52,60,8,'#fff');Q.restore()
}
const heart=(x,y,s,c)=>{Q.save();Q.translate(x,y);Q.scale(s,s);shape(c,[0,6],[-13,-5,-8,-12],[-3,-15,0,-8],[3,-15,8,-12],[13,-5,0,6]);Q.restore()}

// ---------- One frame ----------
function drawVisit(now){
    const w=scene.clientWidth,h=scene.clientHeight;if(!V||!w||!h)return
    const D=Math.min(2.5,devicePixelRatio||1);if(scene.width!==Math.round(w*D)||scene.height!==Math.round(h*D)){scene.width=Math.round(w*D);scene.height=Math.round(h*D)}
    const k=w/400,H=h/k,tray=document.getElementById('tray').offsetHeight/k,T=H-tray-34,z=clamp((T-52)/305,.45,1.12) // T: the table edge. z: the size of the dog
    const dt=Math.min(.05,(now-V.last)/1000),d=V.dog;V.last=now;V.k=k
    // Feelings
    const petting=V.finger&&V.rub>0,asleep=V.home>.5&&!petting&&V.joy<.25
    V.rub=Math.max(0,V.rub-dt);V.home=clamp(V.home+(d.until!==null?1:-1)*dt*(quiet?99:1.1),0,1)
    V.joy=ease(V.joy,petting?1:V.warm>.5?.12:0,dt,petting?2.2:.7);V.owner=ease(V.owner,V.ownerOn?1:0,dt,quiet?99:5)
    V.shy=ease(V.shy,V.warm>=.5?0:1-V.warm*1.5,dt,3);V.boop=Math.max(0,V.boop-dt*1.6)
    if(now>V.blinkAt){V.blink=1;if(now>V.blinkAt+110){V.blink=0;V.blinkAt=now+(Math.random()<.2?220:1800+Math.random()*3000)}}
    if(quiet)V.blink=0
    if(ill(d)&&!V.swab&&now>V.coughAt&&!quiet){V.cough=1;V.coughAt=now+6500+Math.random()*3500}
    V.cough=Math.max(0,V.cough-dt*1.15);V.doze=ease(V.doze||0,asleep?1:ill(d)?.24:0,dt,2)
    if(now>V.gazeAt){V.gazeAt=now+1400+Math.random()*2600;V.look=[Math.random()*1.6-.8,Math.random()*.9-.4];V.tiltTo=Math.random()<.4?(Math.random()<.5?-1:1)*.13:0}
    const scale=z*(1-V.home*.04),sleepy=Math.round(V.home)*78*z,bob=quiet?0:Math.sin(now/780)*1.6
    const hx=200-V.owner*46,hy=T-188*scale+sleepy+V.shy*122*z+bob+(V.cough>0?Math.abs(Math.sin(V.cough*9.4))*12:0)
    const to=V.swab?[(V.swab.x-hx)/120,(V.swab.y-hy)/140]:V.finger?[(V.finger[0]-hx)/110,(V.finger[1]-hy)/120]:V.ownerOn?[.9,-.1]:quiet?[0,0]:V.look
    V.gaze=V.gaze.map((v,i)=>ease(v,clamp(to[i],-1,1),dt,7))
    V.lean=ease(V.lean,petting?clamp((V.finger[0]-hx)/110,-1,1):0,dt,5);V.tilt=ease(V.tilt,quiet?0:V.ownerOn?.12:V.tiltTo,dt,4)
    V.ears=ease(V.ears||0,petting?.34:V.shy>.4?.42:ill(d)?.24:-.04,dt,6)
    V.wag=ease(V.wag,V.home>.5?petting?.5:0:petting?1:V.warm>.5?ill(d)?.18:.4:0,dt,3);V.tail=quiet?0:Math.sin(now/(115+60*(1-V.wag)))*.42*V.wag+(V.shy>.4?.5:0)
    const coat=LOOK[d.breed].coats[Math.floor(d.id/6)%3],C={coat:coat[0],light:coat[1],dark:mix(coat[0],'#1c1420',.36),lit:mix(coat[0],'#ffffff',.14),tan:mix(coat[0],'#e8b070',.55),ear:mix(coat[0],'#f0a8a0',.55),crease:'#dcd6e2',ink:'#26202b',scarf:SCARF[scarf(d)]}
    // Picture
    Q.setTransform(D*k,0,0,D*k,0,0);const inBed=V.home>.5
    inBed?homeRoom(H,T):clinicRoom(H,T)
    if(V.owner>.02)person(d,400+90-V.owner*150,T-52,now<V.talk,now)
    if(inBed)bedBack(T)
    Q.save();Q.beginPath();Q.rect(-50,-50,500,(inBed?T+30:T+2)+50);Q.clip()
    Q.save();Q.translate(hx,T+V.shy*122*z+sleepy);Q.scale(scale,scale);dogBody(C,now);neckerchief(C);Q.restore()
    Q.save();Q.translate(hx+V.lean*12,hy+V.joy*4);Q.rotate((V.tilt*(1-V.shy)+V.lean*.13+(inBed&&asleep?.1:0)));Q.scale(scale,scale);dogHead(C,now);Q.restore();Q.restore()
    if(inBed)bedFront(T,H);else table(T,H)
    const px_=inBed?64:56,py=inBed?T+4:T+2;for(const s of [-1,1]){Q.save();Q.translate(hx+s*px_*z,py);Q.scale(z*.92,z*.92);paw(0,0,C.light,C.crease);Q.restore()}
    V.nosePoint=[hx+V.lean*12+V.at.nose[0]*scale,hy+V.joy*4+V.at.nose[1]*scale];V.headPoint=[hx,hy,z]
    // Swab
    const W=V.swab
    if(W){
        if(W.free){const u=quiet?0:Math.sin(now/420)*5;W.x=306;W.y=T-150*z+u} // waits beside the dog
        const near=Math.hypot(W.x-V.nosePoint[0],W.y-V.nosePoint[1])<34*z
        if(W.free||!near)W.hold=0;else W.hold+=dt
        const turn=-.5;if(near){const u=quiet?0:Math.sin(now/60)*3;glove(W.x+u,W.y,turn)}else glove(W.x,W.y,turn)
        if(!near){Q.setLineDash([6,8]);Q.beginPath();Q.ellipse(...V.nosePoint,30*z,30*z,0,0,7);Q.lineWidth=4;Q.strokeStyle='#ff9d00';Q.lineDashOffset=-now/40;Q.stroke();Q.setLineDash([])}
        else{Q.beginPath();Q.arc(...V.nosePoint,30*z,-1.57,-1.57+6.28*Math.min(1,W.hold/.6));Q.lineWidth=6;Q.strokeStyle='#2fa866';Q.stroke()}
        if(W.hold>.6){V.swab=null;V.boop=1;V.finger=null;W.done()}
    }
    // Hearts, sleep and stars
    if(petting&&V.warm>.5&&V.stroke>90){V.stroke=0;V.bits.push({x:V.finger[0]+Math.random()*40-20,y:V.finger[1]-34,t:0,kind:'heart'})}
    if(inBed&&asleep&&!quiet&&now>(V.zAt||0)){V.zAt=now+1500;V.bits.push({x:hx+70*z,y:hy-60*z,t:0,kind:'z'})}
    V.bits=V.bits.filter(b=>(b.t+=dt)<1.7);for(const b of V.bits){Q.globalAlpha=Math.min(1,(1.7-b.t)*1.4);const x=b.x+Math.sin(b.t*4)*7,y=b.y-b.t*46;if(b.kind==='heart')heart(x,y,1.1+b.t*.3,'#ef5a78');else{Q.fillStyle='#6a55ab';Q.font=`700 ${16+b.t*9}px sans-serif`;Q.fillText('z',x,y)}Q.globalAlpha=1}
    const fade=Math.sin(Math.PI*V.home);if(fade>.01&&V.home<1&&V.home>0){Q.globalAlpha=Math.min(1,fade*1.25);slab(0,0,400,H,0,'#fff8ec');Q.globalAlpha=1}
}

// ---------- Touch ----------
const spot=e=>{const r=scene.getBoundingClientRect();return [(e.clientX-r.left)/V.k,(e.clientY-r.top)/V.k]}
const onDog=p=>{const [x,y,z]=V.headPoint;return Math.abs(p[0]-x)<128*z&&p[1]>y-140*z}
scene.onpointerdown=e=>{
    if(!V?.headPoint)return
    const p=spot(e);scene.setPointerCapture?.(e.pointerId)
    if(V.swab){V.swab.free=false;moveSwab(p);return}
    V.finger=p;V.down=p
    if(Math.hypot(p[0]-V.nosePoint[0],p[1]-V.nosePoint[1])<26*V.headPoint[2]&&V.shy<.3)V.boop=1
    if(onDog(p))stroke(12)
}
const moveSwab=p=>{V.swab.x=p[0];V.swab.y=p[1]-(p[1]-V.nosePoint[1]>0?26:0)} // the tip stays above the finger
scene.onpointermove=e=>{
    if(!V?.headPoint)return
    const p=spot(e)
    if(V.swab){if(!V.swab.free)moveSwab(p);return}
    if(!V.finger)return
    const far=Math.hypot(p[0]-V.finger[0],p[1]-V.finger[1]);V.finger=p;if(onDog(p))stroke(far)
}
scene.onpointerup=scene.onpointercancel=()=>{if(!V)return;V.finger=null;if(V.swab)V.swab.free=Math.hypot(V.swab.x-V.nosePoint[0],V.swab.y-V.nosePoint[1])>34*V.headPoint[2]}
function stroke(far){
    const before=V.warm;V.rub=.7;V.stroke+=far;V.warm=Math.min(1,V.warm+far/900);friends.set(V.id,V.warm)
    if(before<.5&&V.warm>=.5){for(let i=0;i<5;i++)V.bits.push({x:V.headPoint[0]-70+i*35,y:V.headPoint[1]-60-Math.random()*40,t:-i*.12,kind:'heart'});visitMood()}
}
