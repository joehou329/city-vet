// ---------- How dogs move while nothing else happens: they run about, jump and chase their tails ----------
// Only numbers, no drawing, so the art style can change without this file. index.html (map) and visit.js (close-up) use them.
// The movement may follow only what the player can see: the breed, the age, a cough, a confirmed flu, the mood of the 7-day game. Never a hidden infection.
//               corgi, golden retriever, border collie, poodle, dachshund, husky
const ENERGY=[.62,.55,.85,.5,.45,.8] // how much of the time it plays
const LIKES=['jump run spin jump','run jump run','run run spin','jump spin jump','run spin','run jump run'].map(x=>x.split(' ')) // what each breed does most
const dice=(...n)=>{const x=Math.sin(n.reduce((a,b)=>a*31.7+b,7.3))*43758.5453;return x-Math.floor(x)}
const unwell=d=>isPos(d)||d.cough!==null||d.mood==='sleepy'||d.mood==='picky'
const roam=d=>S.today[d.place]==='closed'?null:d.place==='daycare'?S.today.daycare==='groups'?SPOT.rooms[d.id%4]:SPOT.daycare:d.place==='park'?SPOT.park:null // where it has room to run
function inRoom(x,y,r){const [px,py,pw,ph]=SPOT.pond;return x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3]&&((x-px)/(pw+20))**2+((y-py)/(ph+8))**2>=1}
function plan(d,a,n){ // what it does in turn n: a loop over the grass, jumps, its own tail, or nothing
    if(d.place==='ward'||d.place==='gone'||unwell(d))return null
    const energy=ENERGY[d.breed]*(d.age==='puppy'?1.25:d.age==='senior'?.55:1)*(d.mood==='playful'?1.4:1);if(dice(d.id,n,1)>energy)return null
    const kind=LIKES[d.breed][Math.floor(dice(d.id,n,2)*LIKES[d.breed].length)],room=d.place==='clinic'||d.until!==null?null:roam(d)
    if(d.place==='clinic')return kind==='spin'?{kind}:null // a waiting room is small
    if(kind!=='run'||d.until!==null)return {kind:kind==='run'?'jump':kind}
    if(!room)return {kind:'run',far:0} // in front of its house: a short dash along the street
    for(let i=0;i<16;i++){ // look for a loop that stays inside and out of the pond
        const t=dice(d.id,n,3+i)*6.28,far=(170-i*9)*(d.age==='senior'?.6:1),ok=Array.from({length:30},(_,j)=>loop(t,far,j/30)).every(p=>inRoom(a.x+p[0],a.y+p[1],room))
        if(ok)return {kind,t,far}
    }
    return {kind:'jump'}
}
const loop=(t,far,u)=>{const w=u*6.28,x=(1-Math.cos(w))*far/2,y=Math.sin(w)*far*.36;return [x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]} // starts and ends where the dog stands
const TURN_MS=5200
function lively(d,a,now,calm){ // calm: the player points at this dog or has chosen it, so it stands still and is easy to click
    const at={x:0,y:0,lift:0,step:0,head:a.head};if(still)return at
    const clock=now/TURN_MS+d.id*.377,n=Math.floor(clock),u=clock-n
    if(a.turn!==n){a.turn=n;a.does=a.walking||calm?null:plan(d,a,n)}
    if(a.walking)a.does=null // the plan was for the place it leaves
    a.ease=Math.max(0,Math.min(1,(a.ease??0)+(a.walking||calm?-.09:.05)))
    const does=a.does;if(!does||!a.ease)return at
    if(does.kind==='jump'){const v=u*3.4;if(v<3)at.lift=Math.sin(v%1*Math.PI)*(d.age==='puppy'?11:15)*a.ease} // three jumps
    else if(does.kind==='spin'){if(u<.5){at.head=[0,2,1,3][Math.floor(u*16)%4];at.step=1+Math.floor(now/90);at.lift=Math.abs(Math.sin(now/90))*2}}
    else if(u<.72){
        const v=u/.72,s=v*v*(3-2*v),p=does.far?loop(does.t,does.far,s):[Math.sin(v*6.28)*17,0],q=does.far?loop(does.t,does.far,s+.01):[Math.sin(v*6.28+.05)*17,0],dx=q[0]-p[0],dy=q[1]-p[1]
        at.x=p[0]*a.ease;at.y=p[1]*a.ease;at.step=1+Math.floor(now/70);at.lift=Math.abs(Math.sin(now/75))*3.5*a.ease;at.head=Math.abs(dx)>=Math.abs(dy)?dx>0?0:1:dy>0?2:3
    }
    return at
}
// The close-up: how high the dog jumps on the table now, in picture units. ready: nothing else goes on
function hopUp(v,now,ready){
    if(!ready){v.hopAt=now+2500;return 0}
    if(!v.hopAt)v.hopAt=now+2500
    const u=(now-v.hopAt)/430,times=v.dog.age==='puppy'?3:2
    if(u<0)return 0
    if(u>=times){v.hopAt=now+(3800+dice(v.id,now)*5200)/(ENERGY[v.dog.breed]+.3);return 0}
    return Math.sin(u%1*Math.PI)*(v.dog.age==='senior'?12:30)
}
