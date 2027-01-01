// ---------- A visit: one dog, close up. The player can pet it, and the vet's work happens with the dog. ----------
// index.html decides when a visit is open and sends every action to Mesa. This file only draws and feels.
// The dog shows only what the player may know: it looks ill only when it has a visible cough.
//   canVisit()    which dogs have a close-up so far
//   openVisit()   the player opens a dog
//   drawVisit()   one frame
//   holdTool()    the player holds a tool. done() runs when it has been at the right place on the dog for a moment
//   callOwner()   the owner comes in and talks
const canVisit=d=>d.place!=='gone'
const scene=document.getElementById('scene')
let Q=scene.getContext('2d')
const words=(text,x,y,size,c)=>{Q.fillStyle=c;Q.font=`700 ${size}px ${getComputedStyle(document.body).getPropertyValue('--title')||'sans-serif'}`;Q.textAlign='center';Q.textBaseline='middle';Q.fillText(text,x,y);Q.textAlign='start';Q.textBaseline='alphabetic'}
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches
const friends=new Map // how well each dog knows the player in this game: 0 to 1
let V=null
const ease=(v,to,dt,speed)=>v+(to-v)*(1-Math.exp(-dt*speed)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const ill=d=>d.cough!==null
function openVisit(d){
    if(V?.id===d.id)return V.dog=d
    const known=friends.get(d.id)??(d.social<1?0:.6)
    V={id:d.id,dog:d,last:performance.now(),awake:performance.now()+9000,warm:known,shy:known<.5?1:0,joy:0,wag:0,look:[0,0],gaze:[0,0],gazeAt:0,blink:0,blinkAt:performance.now()+1500,tilt:0,tiltTo:0,cough:0,mode:null,seen:{},sign:null,drip:null,up:0,fav:0,greet:known>=.5&&!ill(d)&&d.until===null&&!quiet?performance.now()+2600:0,
        coughAt:performance.now()+3500,finger:null,stroke:0,rub:0,lean:0,home:d.until!==null?1:0,owner:0,ownerOn:false,hand:null,nose:0,boop:0,bits:[]}
}
// at: where the tool goes. time: seconds to hold it there. up: the dog has to sit up for it
const TOOLS={swab:{at:'nose',time:.6},light:{at:'nose',time:.7},scope:{at:'chest',time:.7,up:1},touch:{at:'throat',time:1.1,up:1},thermo:{at:'ear',time:.8},needle:{at:'shoulder',time:1.1,up:1},treat:{at:'mouth',time:.3}}
function holdTool(kind,done){clearTimeout(sayEnd);$('bubble').className='';callOwner(false);V.hand={kind,x:0,y:0,hold:0,free:true,done:W=>{hear(kind);return done(W)}}} // the owner waits, and says the sentence again later
const GREET=['wiggle','joy','tilt','barks','low','howls'] // how each breed says hello to someone it likes
const FAVOR=['chest','head','ear','chin','ear','chest'] // where each breed likes a hand most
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
    slab(30,46,104,112,8,'#fff');slab(38,54,88,96,4,V.mode==='morning'?shade('#8fd0ee','#ffe3c2',54,150):shade('#39467f','#8f86c4',54,150));oval(100,80,13,13,'#fff2c4');if(V.mode!=='morning')oval(94,76,12,12,'#4b558d'),[[56,72],[70,104],[108,118],[52,126]].forEach(([x,y])=>oval(x,y,1.8,1.8,'#fff'));slab(80,54,4,96,0,'#fff')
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
const colors=d=>{const coat=LOOK[d.breed].coats[Math.floor(d.id/6)%3];return {coat:coat[0],light:coat[1],dark:mix(coat[0],'#1c1420',.36),lit:mix(coat[0],'#ffffff',.14),tan:mix(coat[0],'#e8b070',.55),ear:mix(coat[0],'#f0a8a0',.55),crease:'#dcd6e2',ink:'#26202b',shadow:mix(coat[0],'#3a2018',.2),edge:mix(coat[0],'#5b4a66',.2),dots:mix(coat[1],'#6b5a55',.4),scarf:SCARF[scarf(d)]}}
// What makes each breed itself. w, h: head size. drop, mouth: place and size of the muzzle. body: chest width
const CLOSE=[
    {ear:'tall',w:1.02,h:.95,drop:2,mouth:.86,body:.92,mask:'blaze',iris:['#6b4020','#a8682c'],tail:null}, // corgi
    {ear:'drop',w:1,h:1,drop:0,mouth:1.04,body:1.06,mask:'soft',iris:['#5a3418','#94602a'],tail:'plume'}, // golden retriever
    {ear:'half',w:1,h:1,drop:0,mouth:1,body:1,mask:'blaze',iris:['#7b4a22','#b9772f'],tail:'plume'}, // border collie
    {ear:'puff',w:.82,h:.94,drop:4,mouth:.8,body:.88,mask:'soft',iris:['#4a2c1c','#80502c'],tail:'pom'}, // poodle
    {ear:'long',w:.84,h:.98,drop:14,mouth:.98,body:.78,mask:'tan',iris:['#5a3418','#94602a'],tail:'thin'}, // dachshund
    {ear:'point',w:1.02,h:.98,drop:0,mouth:.92,body:1.06,mask:'husky',iris:['#4f9fd6','#a5dcf5'],tail:'curl'}] // husky
function curls(C,list,now){ // tight curls, for the poodle
    for(const [x,y,r] of list)oval(x,y+4,r+2,r+2,C.edge)
    for(const [x,y,r] of list)oval(x,y,r,r,C.coat)
    for(const [x,y,r] of list)if(r>12)line(3,C.edge,[x-r*.45,y+r*.05],[x-r*.3,y-r*.5,x+r*.15,y-r*.35],[x+r*.5,y-r*.1,x+r*.1,y+r*.25])
}
function dogTail(B,C){
    if(!B.tail)return
    Q.save();Q.scale(-1,1);Q.translate(74*B.body,-52);Q.rotate(V.tail)
    if(B.tail==='plume'){shape(C.coat,[-14,20],[40,-20,44,-84],[48,-122,74,-134],[96,-96,82,-48],[66,14,14,34]);shape(C.light,[45,-90],[50,-124,76,-140],[98,-112,88,-70],[72,-92,45,-90])}
    if(B.tail==='thin')shape(C.coat,[-10,14],[40,-20,54,-104],[58,-116,64,-104],[62,-14,10,34])
    if(B.tail==='pom'){line(15,C.coat,[0,10],[40,-20,48,-70]);curls(C,[[36,-92,18],[62,-96,20],[48,-116,22],[50,-88,20]])}
    if(B.tail==='curl'){shape(C.coat,[-14,20],[70,-6,72,-74],[72,-134,22,-128],[-4,-120,4,-92],[26,-104,32,-78],[34,-30,-14,-10]);shape(C.light,[22,-128],[-4,-120,4,-92],[26,-104,32,-78],[52,-104,22,-128])}
    Q.restore()
}
function dogBody(B,C,now){
    const breath=quiet?0:Math.sin(now/780)*2.4
    dogTail(B,C);Q.save();Q.scale(B.body,1)
    shape(shade(C.coat,B.ear==='puff'?C.edge:C.dark,-150,20),[-66,-150],[-128-breath,-90,-116-breath,30],[116+breath,30],[128+breath,-90,66,-150])
    if(B.ear==='puff')curls(C,[[-92,-70,24],[92,-70,24],[-104,-30,24],[104,-30,24],[-62,-96,26],[62,-96,26],[-70,-46,26],[70,-46,26],[-32,-68,26],[32,-68,26],[0,-84,26],[0,-46,28],[-36,-26,26],[36,-26,26],[-78,-6,26],[78,-6,26],[0,-8,28]])
    else if(B.mask==='tan'){for(const x of [-34,34])oval(x,-62,22,18,C.light)}
    else if(B.mask==='soft'){for(const [x,y] of [[-40,-60],[0,-46],[40,-60],[-22,-26],[22,-26],[-60,-30],[60,-30]])line(4,C.light,[x-12,y-8],[x,y+9,x+12,y-8])}
    else{shape(C.light,[-46,-150],[-70-breath,-60,-50,30],[50,30],[70+breath,-60,46,-150]);for(const [x,y] of [[-30,-44],[0,-30],[30,-44],[-16,-14],[16,-14]])line(3,C.crease,[x-8,y-6],[x,y+7,x+8,y-6])}
    Q.restore()
}
function neckerchief(C){
    shape(C.scarf,[-76,-138],[0,-92,76,-138],[82,-116,60,-104],[24,-76,4,-44],[0,-40,-4,-44],[-24,-76,-60,-104],[-82,-116,-76,-138]);line(3,'#ffffff55',[-66,-122],[0,-82,66,-122])
    for(const [x,y] of [[-30,-92],[0,-80],[30,-92],[-10,-64],[12,-66]])oval(x,y,3.4,3.4,'#ffffffaa')
}
function ear(side,B,C,lift){
    Q.save();Q.scale(side,1);Q.translate(62*B.w,-62*B.h)
    if(B.ear==='half'){ // half up, with a tip that folds over
        Q.rotate(lift);shape(C.coat,[-34,-4],[-30,-60,8,-78],[34,-84,44,-62],[50,-20,30,26],[-2,30,-34,-4]);shape(C.ear,[-14,-8],[-10,-46,10,-60],[24,-40,20,12],[2,14,-14,-8])
        shape(C.dark,[2,-78],[30,-92,52,-66],[66,-46,58,-22],[34,-30,18,-52],[8,-62,2,-78])
    }
    if(B.ear==='tall'){Q.rotate(.08+lift*.9);shape(C.coat,[-44,8],[-40,-66,-6,-98],[8,-110,20,-94],[46,-46,40,28],[0,34,-44,8]);shape(C.ear,[-24,2],[-20,-54,2,-80],[24,-46,24,14],[2,20,-24,2])}
    if(B.ear==='point'){Q.translate(-6,0);Q.rotate(lift*.9);shape(C.coat,[-38,4],[-28,-50,-2,-86],[6,-92,14,-84],[38,-40,40,24],[0,28,-38,4]);shape(C.light,[-20,0],[-14,-40,2,-64],[20,-34,22,12],[0,16,-20,0]);shape(C.ear,[-10,0],[-6,-30,3,-46],[12,-26,13,8],[0,10,-10,0])}
    if(B.ear==='drop'){Q.rotate(-lift*.35);shape(C.shadow,[-14,-16],[26,-30,46,2],[66,44,48,88],[34,108,16,86],[2,46,-14,-16]);line(3,C.coat,[14,10],[34,30,34,66])}
    if(B.ear==='long'){Q.rotate(-lift*.35);shape(C.shadow,[-16,-12],[30,-26,48,14],[68,76,50,128],[30,154,8,124],[-2,56,-16,-12]);line(3,C.lit,[16,16],[36,46,32,96])}
    if(B.ear==='puff'){Q.rotate(-lift*.3);curls(C,[[16,4,22],[30,30,25],[12,42,22],[36,60,26],[16,74,24],[28,90,24]])}
    Q.restore()
}
function eye(x,y,B,C,shut,happy,squeeze,side){
    if(happy>.5||squeeze){squeeze?line(5,C.ink,[x+13*side,y-8],[x-6*side,y],[x+13*side,y+8]):line(5.5,C.ink,[x-17,y+5],[x,y-17,x+17,y+5]);return}
    const open=1-shut;if(open<.14)return line(5,C.ink,[x-16,y],[x,y+9,x+16,y])
    Q.save();Q.beginPath();Q.ellipse(x,y,19,21,0,0,7);Q.clip()
    oval(x,y,19,21,C.ink);const g=V.gaze;oval(x+g[0]*4,y+g[1]*4+2,14.5,16.5,B.iris[0]);oval(x+g[0]*4,y+g[1]*4+7,9.5,8,B.iris[1]);oval(x+g[0]*5,y+g[1]*5+1,8.5,10,'#15131c')
    oval(x-6+g[0]*2,y-8+g[1]*2,5.8,6.4,'#fff');oval(x+6+g[0]*2,y+7,2.8,2.8,'#ffffffcc');
    const lid=y-23+40*shut // a tired lid hangs lower at the outer end
    if(open<.92){shape(C.coat,[x-22*side,y-26],[x-22*side,lid-3],[x,lid-4,x+22*side,lid+8],[x+22*side,y-26]);line(4,C.dark,[x-22*side,lid-3],[x,lid-4,x+22*side,lid+8])}
    Q.restore()
}
function headMask(B,C,mx){ // the pattern of the face, in head size
    if(B.mask==='blaze')shape(C.light,[-9,-98],[0,-101,9,-98],[8+mx*.4,-50,20+mx*.7,-12],[70+mx,8,70+mx,48],[62,98,0,99],[-62,98,-70+mx,48],[-70+mx,8,-20+mx*.7,-12],[-8+mx*.4,-50,-9,-98])
    if(B.mask==='husky'){
        shape(C.light,[0+mx*.5,-30],[16+mx*.5,-62,48+mx*.5,-58],[84,-46,88,-6],[112,20,100,50],[84,66,72,78],[40,99,0,99],[-40,99,-72,78],[-84,66,-100,50],[-112,20,-88,-6],[-84,-46,-48+mx*.5,-58],[-16+mx*.5,-62,mx*.5,-30])
        shape(C.coat,[-15+mx*.5,-60],[mx*.5,-50,15+mx*.5,-60],[7+mx*.8,-14,mx,8],[-7+mx*.8,-14,-15+mx*.5,-60]);line(5,C.light,[mx*.3,-90],[mx*.4,-72,mx*.5,-56])
    }
    if(B.mask==='tan'){shape(C.light,[mx,-8],[54+mx,0,62+mx,40],[70,92,0,99],[-70,92,-62+mx,40],[-54+mx,0,mx,-8]);shape(C.coat,[-15+mx*.7,-20],[mx*.7,-26,15+mx*.7,-20],[20+mx,2,mx,20],[-20+mx,2,-15+mx*.7,-20])}
    if(B.mask==='soft')shape(C.light,[mx*.8,-2],[56+mx,2,62+mx,46],[58,96,0,98],[-58,96,-62+mx,46],[-56+mx,2,mx*.8,-2])
}
function dogHead(B,C,now){
    const d=V.dog,g=V.gaze,shut=Math.max(V.blink,V.doze),happy=V.joy>.45&&V.finger||V.howl>.4?1:0,cough=V.cough>0,bark=cough?Math.abs(Math.sin(V.cough*9.4)):0
    const over=['drop','long','puff'].includes(B.ear),smooth=B.ear==='puff'||B.ear==='long',mx=g[0]*7,my=g[1]*5,big=d.age==='puppy'?1.3:1
    if(!over){ear(-1,B,C,V.ears);ear(1,B,C,V.ears)}
    Q.save();Q.scale(B.w,B.h)
    if(smooth)shape(shade(C.lit,C.coat,-100,60),[0,-98],[52,-102,82,-62],[100,-20,88,30],[74,96,0,100],[-74,96,-88,30],[-100,-20,-82,-62],[-52,-102,0,-98])
    else shape(shade(C.lit,C.coat,-100,60),[0,-98],[46,-104,84,-66],[112,-26,104,26],[98,46,110,58],[88,62,80,74],[44,100,0,100],[-44,100,-80,74],[-88,62,-110,58],[-98,46,-104,26],[-112,-26,-84,-66],[-46,-104,0,-98])
    headMask(B,C,mx)
    if(!smooth)for(const s of [-1,1]){const tuft=B.mask==='husky'?C.crease:C.dark+'66';line(3,tuft,[s*88,30],[s*80,40,s*84,50]);line(3,tuft,[s*74,48],[s*66,58,s*70,68]);line(3,C.lit,[s*52,-78],[s*60,-74,s*62,-64])}
    Q.restore()
    if(B.ear==='puff')curls(C,[[-58,-70,24],[58,-70,24],[-66,-44,18],[66,-44,18],[-34,-88,28],[34,-88,28],[-44,-118,26],[44,-118,26],[0,-96,30],[-16,-138,26],[18,-138,26],[0,-116,30]])
    if(over){ear(-1,B,C,V.ears);ear(1,B,C,V.ears)}
    for(const side of [-1,1]){Q.save();Q.translate(45*B.w*side+mx*.6,-12+my*.6);Q.scale(big,big);eye(0,0,B,C,shut,happy,cough||V.boop>.3,side);Q.restore()}
    if(B.ear!=='puff')for(const s of [-1,1])oval(s*44*B.w+mx*.7,-46+my-V.joy*5+(V.shy>.4?-3:0)-(big-1)*26+(ill(d)?3:0),10,6,d.age==='senior'?'#efece8':B.mask==='husky'?C.coat:B.mask==='tan'?C.light:C.tan,s*(ill(d)?.6:.25))
    if(V.joy>.05)for(const s of [-1,1]){Q.globalAlpha=Math.min(.42,V.joy*.5);oval(s*70*B.w+mx*.6,28,17,11,'#f28b8b');Q.globalAlpha=1}
    const m=B.mouth*(big>1?.78:1),drop=B.drop+(big>1?8:0);Q.save();Q.translate(0,drop);Q.scale(m,m) // the muzzle
    if(d.age==='senior')shape('#f1efec',[mx,2],[44+mx,8,48+mx,48],[40+mx,84,mx,86],[-40+mx,84,-48+mx,48],[-44+mx,8,mx,2])
    const open=Math.max(bark,V.bark,V.howl*.7,V.joy>.3&&!(V.doze>.6)?Math.min(1,(V.joy-.3)*2):0)
    if(open>.05){
        shape('#7c2b38',[-24+mx,57+my],[0+mx,68+my,24+mx,57+my],[24+mx,62+my+26*open,0+mx,64+my+30*open],[-24+mx,62+my+26*open,-24+mx,57+my])
        if(!cough&&V.bark+V.howl<.1){const pant=quiet?0:Math.sin(now/130)*2;shape('#f2818d',[-13+mx,72+my],[0+mx,64+my,13+mx,72+my],[18+mx,80+my+24*open+pant,0+mx,84+my+24*open+pant],[-18+mx,80+my+24*open+pant,-13+mx,72+my]);line(2,'#d9616f',[mx,74+my],[mx,82+my+14*open])}
    }
    const wrinkle=V.boop*4
    line(4,C.ink,[mx,36+my],[mx,54+my]);line(4,C.ink,[-28+mx,54+my-V.joy*4],[-14+mx,68+my,mx,54+my],[14+mx,68+my,28+mx,54+my-V.joy*4])
    for(const s of [-1,1])for(const [x,y] of [[34,40],[44,50],[32,52]])oval(s*x+mx,y+my,1.9,1.9,C.dots)
    shape(C.ink,[-21+mx,14+my-wrinkle],[mx,3+my-wrinkle,21+mx,14+my-wrinkle],[24+mx,28+my,mx,39+my],[-24+mx,28+my,-21+mx,14+my-wrinkle]);oval(-7+mx,15+my-wrinkle,7,3.6,'#ffffff77',-.2)
    if(V.drip){const c=V.drip==='thick'?'#b9c15a':'#a9dcf2',long=V.drip==='thick'?17:11;for(const s of [-10,10]){shape(c,[s+mx-3,33+my],[s+mx-7,40+my+long,s+mx,43+my+long],[s+mx+7,40+my+long,s+mx+3,33+my]);oval(s+mx-1.5,37+my+long*.8,1.8,2.6,'#ffffffbb')}}
    if(cough)for(let i=0;i<3;i++){Q.globalAlpha=bark;line(4,'#fff',[60+i*17+mx,66+i*11],[72+i*17+mx,72+i*9,70+i*19+mx,84+i*9]);Q.globalAlpha=1}
    Q.restore();V.at={nose:[mx*m,(22+my)*m+drop]}
}
function person(d,x,y,talk,now){ // the owner
    const i=d.id*7+3,skin=['#f2c9a5','#c98f62','#8a5a3c','#e8b48c'][i%4],hair=['#3a2a26','#7a4a2c','#c9a05a','#5b5560'][(i>>1)%4],shirt=['#e2795d','#4f9d8b','#5b7fc4','#d9a336'][(i>>2)%4]
    Q.save();Q.translate(x,y+(quiet?0:Math.sin(now/900)*1.5))
    oval(0,-118,48,52,hair);shape(shirt,[-74,120],[-78,-40,-26,-52],[26,-52],[78,-40,74,120]);slab(-15,-72,30,30,12,skin);shape('#ffffff55',[-20,-52],[0,-34,20,-52],[0,-44,-20,-52])
    oval(0,-108,38,42,skin);shape(hair,[-40,-112],[-38,-158,4,-156],[42,-154,40,-108],[26,-134,-8,-134],[-30,-132,-40,-112])
    const blink=!quiet&&now%3700<130;for(const s of [-14,14])blink?line(3,'#2b2430',[s-5,-108],[s+5,-108]):oval(s,-108,3.8,4.6,'#2b2430')
    const mood=GRUMPS(d),[a,b]=mood==='cross'?[-122,-116]:mood==='worry'?[-117,-122]:[-119,-119];for(const s of [-1,1])line(mood==='cross'?3.4:2.6,'#2b2430aa',[s*19,a],[s*14,mood==='cross'?-120:-122,s*9,b])
    oval(0,-98,3,4,'#00000022')
    talk&&!quiet?oval(0,-86,7,2+Math.abs(Math.sin(now/90))*5,'#8c3340'):line(3,'#8c3340',[-9,mood==='cross'||mood==='worry'?-82:-88],[0,mood==='cross'||mood==='worry'?-88:-80,9,mood==='cross'||mood==='worry'?-82:-88]);for(const s of [-24,24])oval(s,-94,6,4,'#e8787855');Q.restore()
}
function bone(x,y,s=1){Q.save();Q.translate(x,y);Q.rotate(-.35);Q.scale(s,s);for(const a of [-15,15])for(const b of [-6,6])oval(a,b,8,8,'#d99a52');slab(-15,-6,30,12,4,'#d99a52');line(2,'#f3c888',[-10,-2],[10,-2]);Q.restore()}
function glove(W,turn,now){ // the vet's hand with a tool. The tip of the tool is at (W.x,W.y)
    const k=W.kind,u=Math.min(1,W.hold/TOOLS[k].time);Q.save();Q.translate(W.x,W.y);let g=0 // g: how far down the hand holds it
    if(k==='light'&&!W.free){Q.globalAlpha=.45;oval(0,0,46,46,'#fff3a8');Q.globalAlpha=1}
    if(k==='scope'){line(8,'#3d4663',[8,14],[50,40,40,110],[30,170,90,230]);oval(0,0,21,21,'#8b95a8');oval(0,0,16,16,'#dfe5ec');oval(-4,-5,6,5,'#fff');g=-72}
    Q.rotate(turn)
    if(k==='swab'){line(6,'#f4f1ea',[0,8],[0,118]);line(1.5,'#cfc8bb',[2.5,16],[2.5,110]);oval(0,0,7.5,13,'#fff');oval(-2,-3,3,6,'#eef3f8')}
    if(k==='light'){slab(-9,22,18,100,7,'#454f70');slab(-12,14,24,24,6,'#5d6890');slab(-10,10,20,7,3,'#fff3a8')}
    if(k==='thermo'){shape('#eef3f8',[-5,0],[5,0],[12,34],[-12,34]);slab(-19,30,38,96,14,'#fff');slab(-13,42,26,26,5,'#bfe6d2');oval(0,80,7,7,'#f08a5d')}
    if(k==='needle'){line(2.4,'#9aa6b8',[0,0],[0,26]);slab(-11,26,22,66,5,'#e8f3fa');slab(-8,30+54*u,16,58-54*u,3,'#8fd0b0');for(const y of [42,54,66,78])line(1.5,'#7d8aa0',[3,y],[9,y]);slab(-17,90,34,6,3,'#c7d3df');line(6,'#c7d3df',[0,94],[0,122-22*u]);slab(-12,118-22*u,24,7,3,'#8b95a8');g=-8}
    if(k==='treat'){bone(0,0,1.25);g=-78}
    if(k==='touch'){slab(-9,-2,18,70,9,'#86c8ea');g=-58} // one finger strokes the throat
    slab(-20,96+g,46,72,20,'#6fb7dd');slab(-24,86+g,18,42,9,'#86c8ea');slab(2,84+g,16,44,8,'#86c8ea');slab(16,92+g,15,40,7,'#79bfe4');slab(-22,152+g,52,60,8,'#fff');Q.restore()
}
function reading(W,now,T){ // what the tool shows, once Mesa has answered
    const e=W.result,t=(now-W.shown)/1000
    if(W.kind==='thermo'){const u=Math.min(1,t/.9),x=clamp(W.x,62,338),y=Math.max(150,W.y-58);slab(x-54,y-22,108,44,14,'#232c4a');Q.fillStyle=u<1?'#fff':e.hot?'#ffb09a':'#a8f0c4';Q.font='700 23px sans-serif';Q.textAlign='center';Q.fillText((e.from+(e.value-e.from)*u).toFixed(1)+' '+e.unit,x,y+8);Q.textAlign='start'}
    if(W.kind==='scope'){ // the breath as a line: smooth, or with sharp little pops
        const y=T-68;slab(8,y,130,56,12,'#232c4a');Q.beginPath();for(let x=0;x<=112;x+=2){const p=x/21-t*4.8,q=e.rough&&Math.abs(Math.sin(p))>.6?Math.sin(x*2.7+Math.floor(t*12))*13:0;Q.lineTo(17+x,y+28-Math.sin(p)*15-q)}
        Q.lineWidth=3;Q.strokeStyle=e.rough?'#ffb09a':'#a8f0c4';Q.lineJoin='round';Q.stroke()
    }
}
const heart=(x,y,s,c)=>{Q.save();Q.translate(x,y);Q.scale(s,s);shape(c,[0,6],[-13,-5,-8,-12],[-3,-15,0,-8],[3,-15,8,-12],[13,-5,0,6]);Q.restore()}

// ---------- Two toys. They are only for fun: Mesa hears nothing of them ----------
function hairbrush(x,y){Q.save();Q.translate(x,y);Q.rotate(.5);for(let i=-3;i<4;i++)line(2.4,'#6b4a35',[i*8,-4],[i*8,9]);slab(-31,-20,62,18,9,'#e8596f');slab(26,-17,52,12,6,'#c9405a');slab(-24,-17,40,4,2,'#ffffff66');Q.restore()}
function playBall(z,T,dt){ // it flies to the dog, the dog keeps it for a moment and drops it
    const b=V.ball,[nx,ny]=V.nosePoint,my=ny+24*z;b.t+=dt
    if(b.t<.8){const u=b.t/.8;b.x=372+(nx-372)*u;b.y=T+40+(my-T-40)*u-Math.sin(u*3.14)*120*z}
    else if(b.t<2.3){if(!b.got){b.got=true;V.joy=1;V.rub=1.2;V.warm=Math.min(1,V.warm+.12);friends.set(V.id,V.warm);hear('happy',V.dog);visitSay(t('toys').caught[Math.floor(Math.random()*3)](V.dog.name));for(let i=0;i<4;i++)V.bits.push({x:nx-60+i*40,y:ny-90*z,t:-i*.1,kind:'heart'})}b.x=nx;b.y=my}
    else{const u=b.t-2.3;b.x=nx+u*190;b.y=Math.min(T-10,my+u*u*520)-Math.abs(Math.sin(Math.max(0,u-.4)*7))*16*(1-Math.min(1,u))*(u>.4)}
    oval(b.x,b.y,15*z,15*z,'#d6e85a');Q.save();Q.beginPath();Q.arc(b.x,b.y,15*z,0,7);Q.clip();for(const s of [-1,1]){Q.beginPath();Q.arc(b.x+s*19*z,b.y,13*z,0,7);Q.lineWidth=2.4;Q.strokeStyle='#fff';Q.stroke()}Q.restore()
    if(b.t>3.6)V.ball=null
}
// ---------- Wiping the exam table by hand ----------
function wipe(){
    if(!canWash())return
    const T=t('clean'),box=$('wipe'),W=400,H=260,cols=12,rows=7,left=new Set(Array.from({length:cols*rows},(_,i)=>i)),foam=[],keep=Q
    clearTimeout(sayEnd);$('bubble').className=''
    box.innerHTML=`<h2 tabindex="-1" autofocus>${T.title}</h2><p>${T.say(S.table.dogs)}</p><canvas></canvas><div class="two"><button data-x>${T.later}</button><button data-x="auto">${T.auto}</button></div>`
    const cv=box.querySelector('canvas'),mess=document.createElement('canvas');mess.width=W*2;mess.height=H*2
    Q=mess.getContext('2d');Q.scale(2,2);slab(0,0,W,H,0,'#a3947c80') // what the dogs leave: dust, hair and paw prints of each dog
    for(let i=0;i<Math.min(9,S.table.dogs);i++){let x=30+i*97%340,y=40+i*71%170,a=i*1.9;for(let n=0;n<4;n++){Q.save();Q.translate(x,y);Q.rotate(a+1.57);oval(0,4,9,7.5,'#6b513acc');for(const [u,v] of [[-9,-6],[-3,-11],[4,-11],[10,-6]])oval(u,v,3.3,4.2,'#6b513acc');Q.restore();x=(x+Math.cos(a)*36+W)%W;y=(y+Math.sin(a)*36+H)%H;a+=.2}for(let n=0;n<5;n++){const u=(i*53+n*89)%W,v=(i*37+n*61)%H;line(1.6,LOOK[i%6].coats[0][0],[u,v],[u+8,v-9,u+17,v])}}
    Q=keep
    let at=null,done=0
    const rub=(x,y)=>{
        const g=mess.getContext('2d');g.globalCompositeOperation='destination-out';g.beginPath();g.ellipse(x,y,54,44,0,0,7);g.fill();g.globalCompositeOperation='source-over'
        for(const i of left)if(Math.abs((i%cols+.5)*W/cols-x)<50&&Math.abs((Math.floor(i/cols)+.5)*H/rows-y)<42)left.delete(i)
        if(foam.length<60)foam.push([x+Math.random()*60-30,y+Math.random()*44-22,4+Math.random()*7,0])
        if(left.size<15&&!done){done=performance.now();left.clear();g.clearRect(0,0,W,H);finish()}
    }
    const spot_=e=>{const b=cv.getBoundingClientRect();return [(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]}
    const go=e=>{const p=spot_(e),q=at||p,n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/14)||1;for(let i=1;i<=n&&!done;i++)rub(q[0]+(p[0]-q[0])*i/n,q[1]+(p[1]-q[1])*i/n);at=p}
    cv.onpointerdown=e=>{if(done)return;cv.setPointerCapture?.(e.pointerId);at=null;hear('stroke');go(e)};cv.onpointermove=e=>{if(at&&!done&&(e.buttons||e.pointerType==='touch')){if(Math.random()<.06)hear('stroke');go(e)}};cv.onpointerup=cv.onpointercancel=()=>{} // the sponge stays where it was put down
    const finish=async()=>{
        const before=S,ok=await send('clean');if(ok){showMe=false;spent=before.hours-S.hours;did=null;hear('clue')}
        setTimeout(()=>{if(box.open)box.close();if(ok){draw();say(T.done)}},still?0:1100)
    }
    box.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{
        if(done)return;if(!b.dataset.x)return box.close()
        let i=0;const step=()=>{if(done||!box.open)return;const row=Math.floor(i/10);at=[row%2?380-i%10*40:20+i%10*40,30+row*50];rub(...at);i++;still?step():setTimeout(step,22)};step()
    })
    box.showModal()
    const paint=now=>{
        if(!box.open)return;requestAnimationFrame(paint)
        const D=Math.min(2,devicePixelRatio||1),w=Math.round(cv.clientWidth*D);if(!w)return;if(cv.width!==w){cv.width=w;cv.height=Math.round(w*H/W)}
        const hold=Q;Q=cv.getContext('2d');Q.setTransform(w/W,0,0,w/W,0,0)
        slab(0,0,W,H,0,shade('#dff3f4','#b9dfe3',0,H));for(const a of [60,210,330])shape('#ffffff55',[a,0],[a+34,0],[a-60,H],[a-94,H]);Q.drawImage(mess,0,0,W,H)
        for(const f of foam){f[3]+=.012;Q.globalAlpha=Math.max(0,1-f[3]);oval(f[0],f[1],f[2],f[2],'#ffffffdd');oval(f[0]-f[2]*.3,f[1]-f[2]*.3,f[2]*.3,f[2]*.3,'#bfe6f5')}Q.globalAlpha=1;while(foam[0]?.[3]>1)foam.shift()
        const [x,y]=at||[200+(quiet?0:Math.sin(now/500)*40),130];if(!done){slab(x-40,y-24,80,48,14,'#ffd24a');slab(x-40,y+8,80,16,8,'#5fae6b');for(const [u,v] of [[-22,-10],[-4,-14],[14,-6],[26,-15],[-12,0]])oval(x+u,y+v,4,3,'#e5b52f')}
        else for(let i=0;i<7;i++){const u=Math.min(1,(now-done)/700);Q.globalAlpha=1-u*.7;words('✨',60+i*47,70+i*53%130,20+u*16,'#fff');Q.globalAlpha=1}
        Q=hold
    }
    requestAnimationFrame(paint)
}

// ---------- One frame ----------
function drawVisit(now){
    const w=scene.clientWidth,h=scene.clientHeight;if(!V||!w||!h)return
    const D=Math.min(2.5,devicePixelRatio||1);if(scene.width!==Math.round(w*D)||scene.height!==Math.round(h*D)){scene.width=Math.round(w*D);scene.height=Math.round(h*D)}
    const k=w/400,H=h/k,room=document.getElementById('tray').offsetHeight/k,dt=Math.min(.05,(now-V.last)/1000),d=V.dog;V.last=now;V.k=k
    V.tray=quiet||!V.tray?room:ease(V.tray,room,dt,8);document.getElementById('mood').style.bottom=document.getElementById('pin').style.bottom=room*k+3+'px' // the words lie on the table, not on the dog
    const T=H-V.tray-48,z=clamp((T-52)/305,.45,1.12) // T: the table edge. z: the size of the dog
    // Feelings
    const petting=V.finger&&V.rub>0,asleep=V.home>.5&&!petting&&V.joy<.25&&now>V.awake // it wakes up when the player comes
    V.rub=Math.max(0,V.rub-dt);V.home=clamp(V.home+(d.until!==null?1:-1)*dt*(quiet?99:1.1),0,1)
    V.joy=ease(V.joy,petting?1:V.warm>.5?.12:0,dt,petting?2.2:.7);V.owner=ease(V.owner,V.ownerOn||V.sign==='hides'?1:0,dt,quiet?99:5)
    V.shy=ease(V.shy,V.warm>=.5?0:1-V.warm*1.5,dt,3);V.boop=Math.max(0,V.boop-dt*1.6)
    if(now>V.blinkAt){V.blink=1;if(now>V.blinkAt+110){V.blink=0;V.blinkAt=now+(Math.random()<.2?220:1800+Math.random()*3000)}}
    if(quiet)V.blink=0
    if(ill(d)&&!V.hand&&!V.sign&&now>V.coughAt&&!quiet){V.cough=1;V.coughAt=now+6500+Math.random()*3500}
    V.cough=Math.max(0,V.cough-dt*1.15);V.doze=ease(V.doze||0,asleep?1:ill(d)?.24:0,dt,2)
    if(now>V.gazeAt){V.gazeAt=now+1400+Math.random()*2600;V.look=[Math.random()*1.6-.8,Math.random()*.9-.4];V.tiltTo=Math.random()<.4?(Math.random()<.5?-1:1)*.13:0}
    // act: what the dog does now. A sign from the exam, or its hello
    const act=quiet?null:V.sign||(now<V.greet&&!V.hand&&!petting?GREET[d.breed]:null),pulse=act==='barks'?Math.max(0,Math.sin(now/130))*(now%1500<820?1:0):0
    dogSounds(now,act);V.bark=pulse;V.howl=ease(V.howl||0,act==='howls'&&now%2600<1900?1:0,dt,5);V.up=ease(V.up,V.hand&&TOOLS[V.hand.kind].up?1:0,dt,6);V.low=ease(V.low||0,act==='low'?1:act==='still'?.5:0,dt,5);V.away=ease(V.away||0,act==='reserved'?1:0,dt,3);V.behind=ease(V.behind||0,V.sign==='hides'?1:0,dt,4)
    if(act==='still')V.doze=ease(V.doze,.6,dt,8)
    if(act==='joy')V.joy=ease(V.joy,.8,dt,5)
    if(act==='tilt')V.tiltTo=.2
    if(act&&now>(V.bitAt||0)&&['sheds','howls','barks'].includes(act)){V.bitAt=now+(act==='sheds'?170:act==='howls'?520:750);V.bits.push(act==='sheds'?{x:120+Math.random()*160,y:T-Math.random()*130*z,t:0,kind:'fur'}:{x:290,y:T-190*z,t:0,kind:act==='howls'?'♪':'!'})}
    const scale=z*(1-V.home*.04)*(1-V.away*.12),sleepy=Math.round(V.home)*78*z*(1-V.up)+V.low*58*z+V.behind*34*z,bob=quiet?0:Math.sin(now/780)*1.6,hide=V.shy*(1-V.home)*(1-V.up)*122*z // a shy dog hides behind the table, not in its bed
    const hx=200-V.owner*46*(1-V.behind)+V.behind*56-V.away*44+(act==='wiggle'?Math.sin(now/75)*9:0),hy=T-188*scale+sleepy+hide+bob-V.howl*16*z-V.bark*9*z+(act==='still'?16*z:0)+(V.cough>0?Math.abs(Math.sin(V.cough*9.4))*12:0)
    const to=V.ball&&V.ball.t<.8&&V.ball.x?[(V.ball.x-hx)/120,(V.ball.y-hy)/140]:V.hand&&!V.hand.used?[(V.hand.x-hx)/120,(V.hand.y-hy)/140]:act==='reserved'||act==='no_treat'?[-1,-.5]:act==='still'?[0,1]:act==='howls'?[.2,-1]:V.behind>.5?[-.5,.2]:V.finger?[(V.finger[0]-hx)/110,(V.finger[1]-hy)/120]:V.ownerOn?[.9,-.1]:quiet?[0,0]:V.look
    V.gaze=V.gaze.map((v,i)=>ease(v,clamp(to[i],-1,1),dt,7))
    V.lean=ease(V.lean,petting?clamp((V.finger[0]-hx)/110,-1,1):0,dt,5);V.tilt=ease(V.tilt,quiet?0:V.ownerOn?.12:V.tiltTo,dt,4)
    V.ears=ease(V.ears||0,petting?.34:V.shy>.4||act==='reserved'||V.behind>.5?.42:ill(d)?.24:-.04,dt,6)
    V.wag=ease(V.wag,V.sign&&V.sign!=='sheds'&&V.sign!=='low'?0:act==='joy'||act==='wiggle'?1:V.home>.5?petting?.5:0:petting?1:V.warm>.5?ill(d)?.18:.4:0,dt,3);V.tail=quiet?0:Math.sin(now/(115+60*(1-V.wag)))*.42*V.wag+(V.shy>.4?.5:0)
    const B=CLOSE[d.breed],young=d.age==='puppy'?.74:1,C=colors(d)
    const up=hopUp(V,now,!quiet&&!petting&&!V.finger&&!V.hand&&!V.ball&&!V.brush&&!V.mode&&!act&&!ill(d)&&V.warm>.5&&V.shy<.1&&V.home<.01&&V.behind<.01&&!V.cough) // it jumps for joy
    // Picture
    Q.setTransform(D*k,0,0,D*k,0,0);const inBed=V.home>.5
    inBed?homeRoom(H,T):clinicRoom(H,T)
    const owner=()=>{if(V.owner>.02)person(d,400+90-V.owner*150,T-52,now<V.talk,now)}
    if(V.behind<.02)owner()
    if(inBed)bedBack(T)
    Q.save();Q.beginPath();Q.rect(-50,-50,500,(inBed?T+30:T+2)+50);Q.clip()
    Q.save();Q.translate(hx,T+hide+sleepy-up);Q.scale(scale,scale);Q.scale(young,1);dogBody(B,C,now);neckerchief(C);Q.restore()
    Q.save();Q.translate(hx+V.lean*12,hy+V.joy*4-up*1.12);Q.rotate((V.tilt*(1-V.shy)-V.howl*.16-(act==='no_treat'?.12:0)+V.lean*.13+(inBed&&asleep?.1:0)));Q.scale(scale,scale);dogHead(B,C,now);Q.restore();if(V.behind>=.02)owner();Q.restore()
    if(inBed)bedFront(T,H);else table(T,H)
    const px_=inBed?64:56,py=inBed?T+4:T+2;for(const s of [-1,1]){Q.save();Q.translate(hx+s*px_*z*young,py-up);Q.scale(z*.92*young,z*.92*young);paw(0,0,B.mask==='soft'?C.coat:C.light,B.mask==='soft'?C.edge:C.crease);Q.restore()}
    if(act==='no_treat')bone(hx+6,T-4,1.2)
    V.nosePoint=[hx+V.lean*12+V.at.nose[0]*scale,hy+V.joy*4+V.at.nose[1]*scale];V.headPoint=[hx,hy,z]
    const low=T+hide+sleepy,side=(x,y)=>[[hx-x*scale,y],[hx+x*scale,y]]
    V.points={nose:[V.nosePoint],mouth:[[V.nosePoint[0],V.nosePoint[1]+38*scale]],chest:[[hx,low-26*scale]],ear:B.ear==='tall'||B.ear==='point'||B.ear==='half'?side(62*B.w,hy-92*scale):side(62*B.w+12,hy-46*scale),shoulder:side(96*B.body*young,low-58*scale),head:[[hx,hy-66*scale]],chin:[[hx,hy+82*scale]],throat:[[hx,(hy+low+66*scale)/2]]}
    // The tool in the hand
    const W=V.hand
    $('visit').classList.toggle('holding',!!W) // the labels let a tool through
    if(W){
        const K=TOOLS[W.kind],all=V.points[K.at],R=30*z
        if(W.free){const u=quiet?0:Math.sin(now/420)*5;W.x=306;W.y=T-150*z+u} // waits beside the dog
        const at=W.on?all[W.on-1]:all.reduce((a,b)=>Math.hypot(W.x-b[0],W.y-b[1])<Math.hypot(W.x-a[0],W.y-a[1])?b:a)
        if(W.kept){W.x=at[0]+W.kept[0];W.y=at[1]+W.kept[1]} // after a tap it stays there, also when the dog moves
        const near=!W.free&&Math.hypot(W.x-at[0],W.y-at[1])<42*z
        if(!near)W.hold=0;else if(!W.used)W.hold+=dt
        const u=near&&!W.used&&!quiet?Math.sin(now/60)*(W.kind==='swab'?3:1):0;W.x+=u;glove(W,W.kind==='needle'||W.kind==='thermo'?(at[0]<hx?.6:-.6):W.kind==='treat'?-.3:-.5,now);W.x-=u
        if(!near){Q.setLineDash([6,8]);for(const p of all){Q.beginPath();Q.ellipse(...p,R,R,0,0,7);Q.lineWidth=4;Q.strokeStyle='#ff9d00';Q.lineDashOffset=-now/40;Q.stroke()}Q.setLineDash([])}
        else if(!W.used){Q.beginPath();Q.arc(...at,R,-1.57,-1.57+6.28*Math.min(1,W.hold/K.time));Q.lineWidth=6;Q.strokeStyle='#2fa866';Q.stroke()}
        if(W.hold>K.time&&!W.used){
            V.finger=null;if(W.kind==='swab')V.boop=1
            if(K.at==='nose'&&W.kind==='light'||W.kind==='scope'||W.kind==='thermo'){W.used=true;W.on=all.indexOf(at)+1;W.kept=[W.x-at[0],W.y-at[1]]}else V.hand=null
            W.done(W)
        }
        if(W.result)reading(W,now,T)
        if(W.until&&now>W.until)V.hand=null
    }
    if(V.ball)playBall(z,T,dt)
    if(V.brush&&!V.hand){const [x,y]=V.finger||[334,T-70*z];hairbrush(x,y)}
    // Hearts, sleep and stars
    if(petting&&V.warm>.5&&V.stroke>90){V.stroke=0;V.bits.push({x:V.finger[0]+Math.random()*40-20,y:V.finger[1]-34,t:0,kind:'heart'})}
    if(inBed&&asleep&&!quiet&&now>(V.zAt||0)){V.zAt=now+1500;V.bits.push({x:hx+70*z,y:hy-60*z,t:0,kind:'z'})}
    V.bits=V.bits.filter(b=>(b.t+=dt)<1.7);for(const b of V.bits){Q.globalAlpha=Math.min(1,(1.7-b.t)*1.4);const x=b.x+Math.sin(b.t*4)*7,y=b.y-b.t*46;if(b.kind==='heart')heart(x,y,1.1+b.t*.3,'#ef5a78');else if(b.kind==='fur'){line(3,C.edge,[x-9,y],[x,y-9,x+9,y]);line(3,C.coat,[x-7,y+3],[x,y-5,x+7,y+3])}else{Q.fillStyle='#6a55ab';Q.font=`700 ${(b.kind==='z'?16:30)+b.t*9}px sans-serif`;Q.fillText(b.kind,x,y)}Q.globalAlpha=1}
    const fade=Math.sin(Math.PI*V.home);if(fade>.01&&V.home<1&&V.home>0){Q.globalAlpha=Math.min(1,fade*1.25);slab(0,0,400,H,0,'#fff8ec');Q.globalAlpha=1}
}

// ---------- Touch ----------
const spot=e=>{const r=scene.getBoundingClientRect();return [(e.clientX-r.left)/V.k,(e.clientY-r.top)/V.k]}
const onDog=p=>{const [x,y,z]=V.headPoint;return Math.abs(p[0]-x)<128*z&&p[1]>y-140*z}
scene.onpointerdown=e=>{
    if(!V?.headPoint)return
    const p=spot(e);scene.setPointerCapture?.(e.pointerId)
    if(V.hand){if(!V.hand.used){V.hand.free=false;V.hand.kept=null;V.hand.on=0;moveTool(p)}return}
    V.finger=p;V.down=p
    if(Math.hypot(p[0]-V.nosePoint[0],p[1]-V.nosePoint[1])<26*V.headPoint[2]&&V.shy<.3)V.boop=1
    if(onDog(p))stroke(12)
}
const moveTool=p=>{const W=V.hand,at=V.points[TOOLS[W.kind].at];W.x=p[0];W.y=p[1]-(p[1]-at[0][1]>0?26*V.headPoint[2]:0)} // the tip stays above the finger, and a tap inside the ring still counts
scene.onpointermove=e=>{
    if(!V?.headPoint)return
    const p=spot(e)
    if(V.hand){if(!V.hand.free&&!V.hand.used)moveTool(p);return}
    if(!V.finger)return
    const far=Math.hypot(p[0]-V.finger[0],p[1]-V.finger[1]);V.finger=p;if(onDog(p))stroke(far)
}
scene.onpointerup=scene.onpointercancel=()=>{if(!V)return;V.finger=null;const W=V.hand
    if(W&&!W.free&&!W.used){
        const all=V.points[TOOLS[W.kind].at],n=all.findIndex(p=>Math.hypot(W.x-p[0],W.y-p[1])<42*V.headPoint[2])
        if(n<0)W.free=true;else{W.on=n+1;W.kept=[W.x-all[n][0],W.y-all[n][1]]}
    }
}
function stroke(far){
    const before=V.warm,best=V.points[FAVOR[V.dog.breed]].some(p=>Math.hypot(V.finger[0]-p[0],V.finger[1]-p[1])<46*V.headPoint[2])
    if(best&&before>=.5){far*=2;V.fav+=far;if(V.fav>240&&!V.knows){V.knows=true;visitMood()}} // its favourite place
    if(V.brush){V.comb=(V.comb||0)+far;if(V.comb-(V.combed||0)>55){V.combed=V.comb;V.bits.push({x:V.finger[0]+Math.random()*30-15,y:V.finger[1]+10,t:.3,kind:'fur'})}if(V.comb>1500&&!V.shiny){V.shiny=true;V.joy=1;hear('happy',V.dog);visitSay(t('toys').shiny(V.dog.name))}}
    V.rub=.7;V.stroke+=far;V.warm=Math.min(1,V.warm+far/900);friends.set(V.id,V.warm)
    if(before<.5&&V.warm>=.5){for(let i=0;i<5;i++)V.bits.push({x:V.headPoint[0]-70+i*35,y:V.headPoint[1]-60-Math.random()*40,t:-i*.12,kind:'heart'});visitMood()}
}
