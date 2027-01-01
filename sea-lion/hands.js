// ---------- The close-up: everything the player does by hand ----------
// V is what is open now. V.id: one sea lion. V.pool: the whole shared pool. V.hand: the treatment in the player's hand.
// A treatment reaches Mesa only after the hands have finished it, so a player who leaves early loses no hours.
let V=null
const STEPS={hungry:['fish'],algae:['drip'],lepto:['drip','pill'],test:['cup'],release:['gate']}
const geo=()=>{const W=cv.clientWidth,H=cv.clientHeight,gy=H*(V?.pool?.7:.76);return {W,H,gy,s:V?.pool?clamp(Math.min(W/620,H/430),.5,1.25):clamp(Math.min(W/310,H/320),.6,2)}}
const body=()=>S.animals.find(a=>a.id===V.id)
function openView(id){ // a number: this sea lion. 'pool': all that swim there
    const a=S.animals.find(a=>a.id===id);V={id:a?id:null,pool:id==='pool',place:a?a.place:'pool',acts:{},hand:null,hose:false,x:0,y:0,down:false,drops:[],lastBark:0};const {W}=geo(),list=a?[a]:S.animals.filter(a=>a.place==='pool')
    list.forEach((a,i)=>V.acts[a.id]={x:a.bold?W*.2:W*.62,tx:V.pool?W*(i+.6)/(list.length+.2):W*(a.bold?.5:.6),row:V.pool?i%2*.19:0,face:1,walk:0,up:0,open:0,lift:0,tilt:0,dip:0,bark:0})
}
function startHand(kind){V.hose=false;V.hand={kind,steps:[...STEPS[kind]],at:0};nextStep()}
function nextStep(){
    const h=V.hand,{W,H}=geo();h.step=h.steps.shift();h.done=0;h.left=h.kind==='hungry'?3:1;h.loaded=false;h.held=false;h.stuck=false;h.fly=null
    if(!h.step){finish();return}
    if(h.step==='fish'||h.step==='pill')Object.assign(h,home('fish'));else if(h.step!=='gate')Object.assign(h,home(h.step))
    if(V.place==='pool'||V.place==='deck')V.place=h.step==='drip'||h.step==='cup'?'deck':'pool'
    if(h.step==='gate'){V.place='pen';V.acts[V.id].x=W*.3}
    if(h.step==='pill')Object.assign(h,{px:W*.36,py:H*.9})
    tell()
}
const home=k=>{const {W,H}=geo();return k==='fish'?{x:W*.14,y:H*.84}:k==='cup'?{x:W*.84,y:H*.88}:{x:W*.87,y:H*.5}} // where a tool waits
function tell(){ // what to do with the hands now
    const h=V?.hand,D=t('do');speak(!h?'':V.bye?D.bye(body().name):h.step==='fish'?(h.left===3?D.tap:D.fish(h.left)):h.step==='pill'?(h.loaded?D.pillfish:D.pill):h.step==='drip'?(h.stuck?D.hold:D.drip):D[h.step],true)
}
async function finish(){
    const h=V.hand,view=V,a=body();V.hand=null;V.busy=true;if(V.place==='deck')V.place='pool'
    const ok=await send(h.kind,a.id);view.busy=false;if(V!==view){draw();return}
    const b=body(),c=b.last_care,R=V.acts[a.id]
    if(!ok)speak('');else if(h.kind==='test')speak(t('tested',b.name),true);else if(h.kind==='release')return
    else{speak(t(c.helped?'helped':c.helped===false?'not':'same',b.name),true);if(c.helped){hear('good');R.hop=performance.now();setTimeout(()=>bark(b,'happy'),350)}}
    draw()
}
const spot=()=>{const R=V.acts[V.id],{gy,s}=geo();return V.hand?.step==='cup'?[R.x-R.face*92*s,gy+2*s]:[R.x-R.face*6*s,gy-58*s]} // the place that glows
const near=(x,y,p,r)=>Math.hypot(x-p[0],y-p[1])<r
function bark(a,k='bark'){const R=V?.acts[a.id]||spots?.[a.id];if(R)R.bark=performance.now()+(k==='happy'?900:650);hear(k,a)}
// ---------- Finger and mouse ----------
function handDown(x,y){
    V.down=true;V.x=x;V.y=y;const h=V.hand,{W,H}=geo();V.trail=[[performance.now(),x,y]]
    if(V.hose||V.busy||V.bye)return
    if(!h){for(const [id,R] of Object.entries(V.acts))if(near(x,y,[R.x,geo().gy-60*geo().s],95*geo().s)){if(V.pool)return look(+id);bark(body());R.turn=x<R.x?-1:1}return} // nobody pets a wild animal, but it answers
    if(h.step==='pill'&&!h.loaded){if(near(x,y,[h.px,h.py],46))h.held='pill';return}
    if(h.step==='fish'||h.step==='pill'){if(h.fly)return;if(near(x,y,[h.x,h.y],64))h.held='fish';else throwFish(x,y)}
    else if(h.step==='gate')h.grip=[y,h.done]
    else if(!h.stuck&&near(x,y,[h.x,h.y],60))h.held=true
}
function handMove(x,y){
    if(!V)return;V.x=x;V.y=y;const h=V.hand;if(!V.down)return;V.trail?.push([performance.now(),x,y])
    if(!h)return
    if(h.held==='pill'){h.px=x;h.py=y}else if(h.held){h.x=x;h.y=y}
    if(h.grip)h.done=clamp(h.grip[1]+(h.grip[0]-y)/(geo().H*.3),h.done,1)
    if(h.held===true&&near(x,y,spot(),38)){h.held=false;h.stuck=true;hear('drop');tell()}
}
function handUp(){
    if(!V?.down)return;V.down=false;const h=V.hand;if(!h)return
    if(h.grip){const moved=Math.abs(V.trail.at(-1)[2]-V.trail[0][2])>8;if(!moved)h.done=Math.min(1,h.done+.34);h.grip=null;hear('gate')} // some taps open it too
    if(h.held==='pill'){const b=home('fish'),tap=V.trail.length<4;if(tap||near(h.px,h.py,[b.x,b.y],60)){h.loaded=true;hear('pill');tell()}else{const {W,H}=geo();h.px=W*.36;h.py=H*.9}}
    if(h.held==='fish'){
        const end=V.trail.at(-1),from=V.trail.findLast(p=>end[0]-p[0]>70)||V.trail[0],dt=Math.max(16,end[0]-from[0]),vx=(end[1]-from[1])/dt,vy=(end[2]-from[2])/dt,b=home('fish')
        if(Math.hypot(vx,vy)>.25||!near(end[1],end[2],[b.x,b.y],70))throwFish(end[1]+vx*260,end[2]+vy*260);else Object.assign(h,b)
    }
    h.held=false
}
function throwFish(x,y){ // the sea lion always goes for it: a good throw only makes the jump higher
    const h=V.hand,{W,H,gy,s}=geo(),R=V.acts[V.id],ill=body().ill;if(h.step==='pill'&&!h.loaded)return
    const to=[clamp(x,W*.3,W*.94),clamp(y,Math.max(40,gy-(ill?190:250)*s),gy-120*s)];R.face=to[0]>R.x?1:-1
    h.fly={t0:performance.now(),from:[h.x,h.y],to,x0:R.x,x1:clamp(to[0]-R.face*88*s,Math.min(W*.45,108*s),W-Math.min(W*.45,108*s))};h.held=false;hear('throw')
}
// ---------- Every frame ----------
function moveAll(now,dt){
    const {W,H,gy,s}=geo(),h=V.hand
    for(const [id,R] of Object.entries(V.acts)){
        if(!V)return
        const a=S.animals.find(a=>a.id===+id);if(!a)continue
        R.open=R.bark>now?Math.abs(Math.sin(now/85)):0;R.up=mix(R.up,0,.1)
        if(V.bye){leave(a,R,now,dt);continue}
        if(h?.fly){ // jump and catch
            const f=h.fly,u=(now-f.t0)/620,top=f.to[1]-(gy-114*s)
            if(u<1){R.x=mix(f.x0,f.x1,u*u);R.lift=Math.min(0,top+10*s)*Math.sin(u*Math.PI/2);R.up=u;R.open=u>.45?1:.3;R.tilt=-.35*u*R.face;h.x=mix(f.from[0],f.to[0],u);h.y=mix(f.from[1],f.to[1],u)-Math.sin(u*Math.PI)*H*.16}
            else if(!f.got){f.got=now;f.top=R.lift;hear('gulp');h.x=-99}
            else{const d=(now-f.got)/420;R.lift=f.top*Math.max(0,1-d*d);R.tilt=-.35*R.face*Math.max(0,1-d);R.open=d<.3?.6:0;if(d>1.3){h.fly=null;R.lift=R.tilt=0;R.tx=R.x;h.left--;Object.assign(h,home('fish'));if(h.left<1)nextStep();else{bark(a);tell()}}}
            continue
        }
        if(R.hop){const u=(now-R.hop)/1100;R.lift=-Math.abs(Math.sin(u*Math.PI*3))*26*s*(1-u);if(u>1){R.hop=0;R.lift=0}}
        // where it wants to be
        const wet=V.hose&&V.down;let speed=V.pool?.07:.045
        if(wet){R.tx=a.bold?V.x+(V.pool?(+id%3-1)*60*s:0):V.x<W/2?W*(.86-(+id%2)*.1):W*(.14+(+id%2)*.1);speed=.19;R.look=Math.sign(V.x-R.x)
            if(a.bold&&Math.abs(V.x-R.x)<130*s){R.open=Math.abs(Math.sin(now/110));if(V.y<gy-70*s&&!R.hop&&Math.random()<dt/500)R.hop=now;if(now>V.lastBark+1300){V.lastBark=now;bark(a)}}}
        else if(h&&!h.stuck&&h.held&&!a.bold&&h.step==='drip')R.look=Math.sign(h.x-R.x)*-1 // it does not like the needle
        else if(!h&&now>(R.next||0)){R.next=now+2600+Math.random()*4200;R.tx=clamp(R.tx+(Math.random()-.5)*W*.3,W*(a.bold?.3:.45),W*.76);if(V.pool)R.tx=W*(.12+Math.random()*.76);if(Math.random()<.35)bark(a);R.look=0}
        if(h&&!h.fly)R.tx=clamp(R.x,W*.4,W*.55)
        const edge=Math.min(W*.45,V.pool?70*s:108*s),d=clamp(R.tx,edge,W-edge)-R.x
        if(Math.abs(d)>4){const go=Math.sign(d)*Math.min(Math.abs(d),speed*dt*s*(a.ill?.6:1)*1.6);R.x+=go;R.walk+=dt/(V.pool?140:95);R.face=Math.sign(d)}else{R.walk*=.8;if(R.look)R.face=R.look;if(R.turn){R.face=R.turn;R.turn=0}}
        R.dip=mix(R.dip,a.ill&&a.clues?.includes('drinks')&&!h&&!V.pool&&!V.hose&&Math.abs(d)<5&&now%5200<2600?1:0,.08)
    }
    if(!V)return
    if(h?.step==='drip'&&h.stuck||h?.step==='cup'&&h.stuck){
        if(h.step==='cup'||V.down){h.done+=dt/(h.step==='cup'?1100:1700);if(now>h.at){h.at=now+380;hear('drop')}}
        ;[h.x,h.y]=spot();if(h.done>=1)nextStep()
    }
    if(h?.step==='gate'&&h.done>=1&&!V.bye){V.bye={t0:now};hear('gate');const R=V.acts[V.id];R.face=1;R.y=0;tell();finish()}
    if(V.hose&&V.down){const {W,H}=geo();for(let i=0;i<3;i++)V.drops.push({x:W*.5,y:H,vx:(V.x-W*.5)/32+(Math.random()-.5)*1.5,vy:(V.y-H)/32-5.5+(Math.random()-.5)*1.5,life:0});if(now>(V.noise||0)){V.noise=now+230;hear('spray')}}
    for(const p of V.drops){const k=dt/16;p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=.34*k;p.life+=k}
    V.drops=V.drops.filter(p=>p.life<70&&p.y<H+30)
}
function leave(a,R,now,dt){ // over the sand, one look back, and into the water
    const {W,H,s}=geo(),B=V.bye,p=B.p=(B.p||0)
    if(p<.55||B.looked&&now>B.looked+1500){B.p+=dt/5200*(p<1?1:.8);R.walk+=dt/95;R.face=1;R.x=mix(W*.3,W*.72,Math.min(1,B.p));R.far=Math.min(1,B.p)}
    else if(!B.looked){B.looked=now;R.face=-1;R.walk=0;setTimeout(()=>V?.bye&&bark(a,'happy'),350)}
    if(B.p>=1&&!B.wet){B.wet=now;hear('splash')}
    if(B.wet){const u=(now-B.wet)/2600;R.swim=true;R.x=mix(W*.72,W*.95,u);R.lift=u>.35&&u<.7?-Math.sin((u-.35)/.35*Math.PI)*60*s:0;if(u>.7&&!B.again){B.again=1;hear('splash')}if(u>1){closeView();return}}
}
function drawView(g,now){
    const {W,H,gy,s}=geo(),h=V.hand,a=V.pool?null:body();backdrop(g,V.bye?'pen':V.place,W,H,gy,now)
    const gate=()=>{const open=V.bye?1:h?.step==='gate'?h.done:0,y=gy*.9-open*gy*.42,x=W*.78;for(const X of [W*.62,W*.95])box(g,X-5,gy*.4,10,gy*.62,3,'#8a5f3c');for(let i=0;i<7;i++)box(g,W*.64+i*W*.046,y-gy*.34,W*.03,gy*.4,4,'#b98556');box(g,W*.63,y-gy*.2,W*.32,8,4,'#8a5f3c')
        if(h?.step==='gate'&&!V.bye){const b=quiet?0:Math.sin(now/220)*6;oval(g,x,y-gy*.12,24,24,'#ff9d00cc');stroke(g,5,'#fff',[x,y-gy*.12+10+b],[x,y-gy*.12-8+b]);stroke(g,5,'#fff',[x-8,y-gy*.12+b],[x,y-gy*.12-9+b],[x+8,y-gy*.12+b])}}
    if(V.place==='pen'&&!h&&!V.bye)for(let i=0;i<9;i++)box(g,W*i/8-5,gy*.5,10,gy*.42,3,'#b9855699')
    if(h?.step==='gate'||V.bye)gate()
    if(a?.ill&&a.clues?.includes('drinks')&&!V.hose&&!h){const R=V.acts[a.id],x=R.x+R.face*98*s;oval(g,x,gy+3*s,30*s,9*s,'#7e98a6');oval(g,x,gy,26*s,6*s,'#9fdcea')}
    if(V.place==='pool'&&V.cleaned){const u=(now-V.cleaned)/2200;if(u<1)for(let i=0;i<26;i++)oval(g,W*((i*.137)%1),H-(H-gy*.7)*((u*1.5+i*.071)%1),5+i%5*2,5+i%5*2,'#ffffff99')}
    for(const [id,R] of Object.entries(V.acts).sort((a,b)=>a[1].row-b[1].row)){
        const b=S.animals.find(x=>x.id===+id);if(!b)continue
        const swim=V.place==='pool'&&R.lift>-14*s||R.swim&&R.lift>-10*s,far=V.bye?R.far||0:0,z=s*(V.bye?mix(1,.5,far):1),y=(V.bye?mix(gy+H*.06,gy*.66,far):gy+R.row*H)+R.lift+(V.place==='pool'&&!V.bye?18*s:0)
        if(swim)oval(g,R.x,y-17*z,100*z,9*z,'#ffffff55')
        lion(g,b,R.x,y,z,{now,face:R.face,walk:V.place==='pool'?0:R.walk,tilt:R.tilt*R.face,open:R.open,up:R.up,dip:R.dip,swim})
        if(V.pool)words(g,R.x,y+16*s,b.name,15,'#17324a','#ffffffcc')
        if(R.bark>now)words(g,clamp(R.x+R.face*96*z,40,W-40),y-150*z,lang==='zh'?'嗷！':'Ark!',16,'#17324a','#fff')
    }
    for(const p of V.drops)oval(g,p.x,p.y,4,4,'#ffffffd0')
    if(V.hose){g.save();g.translate(W*.5,H+4);g.rotate(clamp(Math.atan2(V.x-W*.5,H-V.y),-1,1));box(g,-9,-46,18,60,5,'#2f7d5b');box(g,-6,-58,12,16,3,'#e0b040');g.restore()}
    if(!h||V.bye)return
    const glow=(x,y,r)=>{const p=quiet?1:1+Math.sin(now/200)*.15;oval(g,x,y,r*p,r*p,'#ffd24a77');g.strokeStyle='#ff9d00';g.lineWidth=3;g.beginPath();g.arc(x,y,r*p,0,7);g.stroke()},ring=(x,y)=>{g.strokeStyle='#ffffffaa';g.lineWidth=9;g.beginPath();g.arc(x,y,34,0,7);g.stroke();g.strokeStyle='#0b9a6b';g.beginPath();g.arc(x,y,34,-Math.PI/2,-Math.PI/2+Math.min(1,h.done)*Math.PI*2);g.stroke()}
    if(h.step==='fish'||h.step==='pill'){
        const b=home('fish');box(g,b.x-34,b.y+2,68,46,8,'#4c86a8');oval(g,b.x,b.y+2,34,9,'#37698a')
        for(let i=1;i<h.left;i++)fish(g,b.x-8+i*9,b.y-4,1.1,-1.1+i*.5)
        if(!h.fly&&!h.held)glow(b.x,b.y-4,30);fish(g,h.x,h.y-(h.held||h.fly?0:6),h.fly?1.3:1.5,h.fly?now/130:-.5,h.step==='pill'&&h.loaded)
        if(h.step==='pill'&&!h.loaded){glow(h.px,h.py,24);pill(g,h.px,h.py,1.3)}
    }
    if(h.step==='drip'){
        const X=W*.87,Y=H*.2,left=h.stuck?1-h.done:1;stroke(g,5,'#8a9aa5',[X,Y-22],[X,gy]);box(g,X-22,Y-14,44,66,10,'#ffffffd9');box(g,X-18,Y-10+58*(1-left),36,58*left,7,'#8fd0ea');stroke(g,3.5,'#8fd0ea',[X,Y+52],[X-10,(Y+h.y)/2+40,h.x+6,h.y-12])
        const p=spot();if(!h.stuck){glow(...p,22);glow(h.x,h.y,24)}stroke(g,7,'#0b7285',[h.x+12,h.y-16],[h.x+3,h.y-4]);stroke(g,2.4,'#8a9aa5',[h.x+3,h.y-4],[h.x-4,h.y+5]);if(h.stuck)ring(h.x,h.y)
    }
    if(h.step==='cup'){const p=spot();if(!h.stuck){glow(...p,24);glow(h.x,h.y,26)}box(g,h.x-15,h.y-18,30,34,6,'#ffffffe0');const n=28*(h.stuck?Math.min(1,h.done):0);box(g,h.x-12,h.y+13-n,24,n,4,'#f0cf5a');box(g,h.x-17,h.y-21,34,6,3,'#c23a3a');if(h.stuck)ring(h.x,h.y)}
}
