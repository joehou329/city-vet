// ---------- Drawings. Simple shapes for now: the art thread makes the real sea lion later. lion() is the only place to change ----------
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u
const COATS=[['#8a6445','#a98260','#5f432d'],['#6f5a4c','#918074','#4a3a30'],['#a47a4e','#c6a078','#77552f'],['#7c5b4b','#a08170','#533a2e'],['#94745a','#b99c84','#654c38']]
const oval=(g,x,y,a,b,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()}
const box=(g,x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
const stroke=(g,w,c,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))q.length===2?g.lineTo(...q):q.length===4?g.quadraticCurveTo(...q):g.bezierCurveTo(...q);g.stroke()}
const leaf=(g,x,y,len,w,turn,c)=>{g.save();g.translate(x,y);g.rotate(turn);g.fillStyle=c;g.beginPath();g.moveTo(0,-w*.5);g.bezierCurveTo(len*.5,-w,len*.95,-w*.5,len,0);g.bezierCurveTo(len*.8,w*.7,len*.3,w*.8,0,w*.5);g.fill();g.restore()}
const words=(g,x,y,text,size,c='#17324a',back)=>{g.font=`700 ${size}px system-ui,"PingFang SC",sans-serif`;g.textAlign='center';g.textBaseline='middle';if(back){const w=g.measureText(text).width+size*.9;box(g,x-w/2,y-size*.8,w,size*1.6,size*.5,back)}g.fillStyle=c;g.fillText(text,x,y+1)}
const mouthOf=(a,o)=>{ // where the mouth is, from the ground under the chest, for a lion of size 1 that looks to the right
    const ill=a.ill&&!o.up,bob=quiet?0:a.ill&&a.clues?.includes('bobs')?Math.sin(o.now/160)*10:Math.sin(o.now/900+a.id*2)*2,dip=o.dip||0
    return [mix(92,98,dip),mix((ill?-82:-114)+bob-(o.up||0)*16,-22,dip)]
}
function lion(g,a,x,y,s,o){ // o: now, face 1 or -1, walk, tilt, open (mouth), up, dip, swim, shut (eyes)
    const C=COATS[a.id%5],has=c=>a.ill&&a.clues?.includes(c),thin=has('thin')?.78:1,now=o.now,w=o.walk||0,[mx,my]=mouthOf(a,o),step=Math.sin(w)*.3
    g.save();g.translate(x,y);g.scale(s*(o.face||1),s)
    if(!o.swim)oval(g,-8,3,92,9,'#17324a26')
    if(o.swim){g.beginPath();g.rect(-220,-320,440,302);g.clip()}
    g.rotate(o.tilt||0);g.translate(0,-Math.abs(Math.sin(w))*5)
    const sway=quiet?0:Math.sin(now/500+a.id)*.08
    leaf(g,-88,-12,40,17,Math.PI*.93+sway-step,C[2]);leaf(g,-86,-14,36,15,Math.PI*1.1+sway+step,C[0])
    if(!has('folds'))leaf(g,16,-26,54,22,.95-step,C[2])
    const P=[[-92,-14,9],[-64,-25,23*thin],[-20,-33,34*thin],[22,-45,34*thin],[mix(40,44,o.dip||0),mix(-74,-52,a.ill?.35:0),25*Math.sqrt(thin)],[mx-36,my-1,20],[mx-20,my-4,20]]
    const at=(i,u,k)=>{const [p0,p1,p2,p3]=[P[Math.max(0,i-1)],P[i],P[i+1],P[Math.min(P.length-1,i+2)]].map(p=>p[k]);return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u)}
    for(const [c,dy,dr] of [[C[2],0,0],[C[0],-2.5,3]]){g.fillStyle=c;g.beginPath();for(let i=0;i<P.length-1;i++)for(let u=0;u<1;u+=.1){const X=at(i,u,0),Y=at(i,u,1)+dy,R=Math.max(3,at(i,u,2)-dr);g.moveTo(X+R,Y);g.arc(X,Y,R,0,7)}g.fill()}
    g.globalAlpha=.55;oval(g,26,-38,17*thin,25*thin,C[1],.3);g.globalAlpha=1
    if(has('thin'))for(const i of [0,1,2,3])stroke(g,2.6,C[2],[-32+i*13,-51],[-26+i*13,-36,-32+i*13,-20])
    if(has('folds')){leaf(g,26,-34,58,24,Math.PI*.98,C[2]);leaf(g,28,-28,54,22,Math.PI*.93,C[1])}else leaf(g,24,-28,52,23,1.15+step,C[1])
    // the head
    const open=o.open||0
    if(open>.05){g.fillStyle='#7c2f36';g.beginPath();g.moveTo(mx-22,my+2);g.lineTo(mx+5,my+1-open*4);g.lineTo(mx-1,my+7+open*15);g.fill();g.fillStyle=C[2];g.beginPath();g.ellipse(mx-10,my+9+open*9,15,5,.25+open*.5,0,7);g.fill()}
    oval(g,mx-7,my-1,15,10,C[0],.08-open*.25);oval(g,mx-5,my+2,11,6.5,C[1],.08-open*.2);oval(g,mx+6,my-5,4.6,3.6,'#22191a')
    for(const i of [-1,0,1])stroke(g,1.1,'#fff9',[mx-4,my+2+i*2],[mx+4,my+6+i*4,mx+10,my+10+i*6])
    leaf(g,mx-37,my-9,13,7,2.5,C[2])
    const ex=mx-20,ey=my-10,shut=o.shut||!quiet&&(now+a.id*700)%3900<130
    if(shut)stroke(g,2.4,'#22191a',[ex-5,ey],[ex,ey+3,ex+5,ey]);else{oval(g,ex,ey,5.6,6.2,'#1d1516');oval(g,ex+1.8,ey-2.2,1.9,2.1,'#fff');if(a.ill){g.fillStyle=C[0];g.fillRect(ex-7,ey-8,14,6);stroke(g,1.6,C[2],[ex-6,ey-2],[ex+6,ey-1])}}
    if(!open)stroke(g,1.8,C[2],[mx+3,my+1],[mx-6,my+6,mx-16,my+(a.ill?7:2)])
    g.restore()
}
function fish(g,x,y,s,turn=0,red){g.save();g.translate(x,y);g.rotate(turn);g.scale(s,s);g.fillStyle='#6f9fb8';g.beginPath();g.moveTo(-14,0);g.lineTo(-25,-9);g.lineTo(-22,0);g.lineTo(-25,9);g.fill();oval(g,0,0,18,8,'#8fbdd3');oval(g,2,3,14,4,'#e3f0f5');oval(g,11,-2,1.8,1.8,'#17324a');if(red)pill(g,-2,0,.7);g.restore()}
function pill(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);box(g,-13,-7,26,14,7,'#fff');g.save();g.beginPath();g.rect(0,-8,14,16);g.clip();box(g,-13,-7,26,14,7,'#e0574f');g.restore();g.restore()}
function person(g,x,y,s,now,i=0){const b=quiet?0:Math.sin(now/600+i)*1.5;g.save();g.translate(x,y);g.scale(s,s);oval(g,0,2,18,5,'#17324a26');box(g,-10,-22,8,23,3,'#39506b');box(g,2,-22,8,23,3,'#39506b');box(g,-14,-54+b,28,36,10,['#0b7285','#d9793d'][i%2]);oval(g,0,-66+b,12,13,['#e8b48c','#9a6a4a'][i%2]);g.fillStyle=['#5a3a28','#2d2422'][i%2];g.beginPath();g.arc(0,-70+b,13,Math.PI,0);g.fill();oval(g,-4,-65+b,1.6,1.8,'#22191a');oval(g,4,-65+b,1.6,1.8,'#22191a');g.restore()}
function waves(g,x,y,w,h,now,c='#ffffff66',n=3){for(let i=0;i<n;i++){const Y=y+h*(i+.5)/n,o=quiet?0:Math.sin(now/1100+i*2)*12;g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();for(let X=0;X<=w;X+=9){const v=Y+Math.sin((X+o*3)/24+i*2)*3;X?g.lineTo(x+X,v):g.moveTo(x+X,v)}g.stroke()}}
// The map: every place is a part of the picture, [x, y, w, h] from 0 to 1. A phone gets another order than a wide screen
const ZONES={wide:{sea:[0,0,1,.2],beach:[.015,.25,.29,.72],pen:[.32,.25,.32,.3],exam:[.655,.25,.33,.3],pool:[.32,.6,.38,.37],iso:[.715,.6,.27,.37]},
    tall:{sea:[0,0,1,.14],beach:[.02,.17,.46,.37],pen:[.52,.17,.46,.21],exam:[.02,.57,.46,.17],iso:[.52,.41,.46,.33],pool:[.02,.77,.96,.215]}}
function zone(k,W,H){const [x,y,w,h]=ZONES[W>H*1.05?'wide':'tall'][k];return [x*W,y*H,w*W,h*H]}
const mapSize=(W,H)=>W>H*1.05?clamp(Math.min(W/1150,H/560),.35,1):clamp(Math.min(W/400,H/560),.55,1.3)*.62
function drawMap(g,W,H,now){
    const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#f3e2b8');sky.addColorStop(1,'#ecd4a0');g.fillStyle=sky;g.fillRect(0,0,W,H)
    const [,,,sh]=zone('sea',W,H);g.fillStyle='#4aa9c4';g.fillRect(0,0,W,sh);g.fillStyle='#8fd3e0';g.beginPath();g.moveTo(0,sh-4);for(let x=0;x<=W+12;x+=12)g.lineTo(x,sh+3+Math.sin(x/38+(quiet?0:now/1300))*4);g.lineTo(W+12,sh-12);g.lineTo(0,sh-12);g.fill();waves(g,0,0,W,sh*.85,now)
    const k=mapSize(W,H),f=clamp(W/60,11,17)
    for(const z of ['beach','pen','exam','iso','pool']){
        const [x,y,w,h]=zone(z,W,H),n=S.animals.filter(a=>a.place===z).length
        if(z==='beach'){box(g,x,y,w,h,18,'#f8ecc9');for(let i=0;i<5;i++)oval(g,x+w*(.13+i*.19),y+h-8-(i%2)*7,4,3,['#e6b9a0','#fff'][i%2])}
        if(z==='pen'){box(g,x,y,w,h,14,'#e9dcb6');for(let i=0;i<=8;i++)box(g,x+w*i/8-2,y-4,4,18,2,'#a9764c');box(g,x,y,w,4,2,'#a9764c')}
        if(z==='exam'){box(g,x,y,w,h,14,'#dfe9ee');box(g,x+w*.2,y+h*.72,w*.6,h*.1,6,'#9db4c0');box(g,x+w*.27,y+h*.8,6,h*.14,2,'#7e98a6');box(g,x+w*.7,y+h*.8,6,h*.14,2,'#7e98a6')}
        if(z==='iso'){box(g,x,y,w,h,14,'#f5d9c4');for(const i of [1,2])box(g,x+w*i/3-2,y+f*2,4,h-f*2-6,2,'#d99a6c')}
        if(z==='pool'){box(g,x,y,w,h,Math.min(40,h*.35),'#cfe3ea');box(g,x+8,y+8,w-16,h-16,Math.min(34,h*.3),'#62bdd6');waves(g,x+22,y+f*2,w-44,h-f*3,now)}
        words(g,x+w/2,y+f*1.2,t('place')[z]+(S.room[z]?` ${n}/${S.room[z]}`:''),f,'#17324a','#ffffffd9')
    }
    words(g,W/2,sh*.42,t('place').sea,f,'#fff')
    const [bx,by,bw,bh]=zone('beach',W,H);person(g,bx+bw-18*k-6,by+bh*.42,k*1.15,now,0)
    const [ex,ey,ew,eh]=zone('exam',W,H);person(g,ex+ew-20*k-4,ey+eh*.9,k*1.15,now,1)
    for(const a of [...S.animals].sort((a,b)=>spots[a.id].y-spots[b.id].y)){
        const p=spots[a.id];lion(g,a,p.x,p.y,k*(a.place==='sea'?.42:.68),{now,face:p.face,walk:p.walk,open:p.bark>now?Math.abs(Math.sin(now/90)):0,swim:p.still&&(a.place==='pool'||a.place==='sea')})
        const [,y]=[0,p.y-k*.62*(a.ill?112:145)],mark=a.test?.positive?['+','#c23a3a']:a.waiting?['?','#8a6fc0']:a.test?['✓','#23734f']:null
        if(a.place!=='sea'){words(g,p.x,p.y+f*.75,a.name,f*.86,'#17324a','#ffffffcc')}
        if(a.ill&&!mark&&a.place!=='sea')words(g,p.x,y,guessOf(a)?t('act')[guessOf(a)][0]:'❓',f*1.1,'#17324a','#fff') // what the player thinks it has
        if(mark&&a.place!=='sea'){oval(g,p.x,y,f*.8,f*.8,mark[1]);words(g,p.x,y,mark[0],f*1.05,'#fff')}
        if(p.bark>now)words(g,p.x+p.face*k*80,p.y-k*100,lang==='zh'?'嗷！':'Ark!',f,'#17324a','#fff')
        if(shine===a.id){g.strokeStyle='#ff9d00';g.lineWidth=4;g.beginPath();g.ellipse(p.x,p.y-k*36,k*78,k*62,0,0,7);g.stroke()}
    }
}
function backdrop(g,place,W,H,gy,now){ // where the close-up happens
    const wall=(a,b)=>{const q=g.createLinearGradient(0,0,0,gy);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,gy)},floor=c=>{g.fillStyle=c;g.fillRect(0,gy-H*.06,W,H)}
    if(place==='beach'||place==='sea'||place==='pen'){wall('#a8dcef','#dff2f5');g.fillStyle='#4aa9c4';g.fillRect(0,gy*.52,W,gy);waves(g,0,gy*.54,W,gy*.3,now);g.fillStyle='#f0dcae';g.beginPath();g.moveTo(0,gy*.9);g.quadraticCurveTo(W*.5,gy*.8,W,gy*.9);g.lineTo(W,H);g.lineTo(0,H);g.fill();for(let i=0;i<7;i++)oval(g,W*(.06+i*.15),gy+H*(.06+(i%3)*.045),4,3,['#fff','#e6b9a0'][i%2])}
    if(place==='exam'){wall('#dcebf0','#eef6f8');floor('#c4d6dd');box(g,W*.14,gy-6,W*.72,16,8,'#8fa9b6');box(g,W*.22,gy+10,10,H*.2,3,'#7390a0');box(g,W*.75,gy+10,10,H*.2,3,'#7390a0');box(g,W*.08,H*.2,W*.14,H*.12,8,'#fff');stroke(g,5,'#c23a3a',[W*.15,H*.225],[W*.15,H*.295]);stroke(g,5,'#c23a3a',[W*.12,H*.26],[W*.18,H*.26])}
    if(place==='deck'){wall('#c9e6ee','#e2f3f6');g.fillStyle='#62bdd6';g.fillRect(0,gy*.5,W,gy*.3);waves(g,0,gy*.5,W,gy*.3,now);g.fillStyle='#d5e2e8';g.fillRect(0,gy*.8,W,H);for(let i=1;i<8;i++)box(g,W*i/8,gy*.8,2,H,0,'#bccfd8')} // beside the pool
    if(place==='iso'){wall('#f3cfb4','#f9e4d4');floor('#d8b59b');for(let i=0;i<=10;i++)box(g,W*i/10-2,0,4,gy-H*.06,2,'#d99a6c88')}
    if(place==='pool'){wall('#c9e6ee','#e2f3f6');g.fillStyle='#cfe3ea';g.fillRect(0,gy*.6,W,H);g.fillStyle='#62bdd6';g.fillRect(0,gy*.66,W,H);waves(g,0,gy*.68,W,H-gy*.7,now,'#ffffff55',6)}
}
