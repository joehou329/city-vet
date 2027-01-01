// ---------- Look of the game: small block models. To change the art style, change only this file. ----------
// index.html works on a flat street plan. This file turns the plan into a picture:
//   arrange(tall) picks the plan: wide (1200 x 740), or tall (748 x 1174) for an upright phone
//   MAP          size of the picture
//   screen()     plan position (and height) to picture position
//   SPOT, SIGN   where dogs may stand, and where each name sign hangs
//   paintGround  the street, painted into `ground`
//   drawDog      one dog. heading: 0 right, 1 left, 2 toward the viewer, 3 away. lift: how high it jumps
// Drawing may read the state S. It never decides anything.
const MAP={w:0,h:0}
let seed=5;const rand=()=>(seed=seed*16807%2147483647)/2147483647
let tall=false,SPOT,SIGN,MID,ZONE,SHIFT // SHIFT: how far each place moves from the wide plan
const homeX=i=>!tall?37+(i%18)*66.2:i<24?36+(i%12)*61.5:512+(i%4)*66,homeY=i=>!tall?i<18?122:724:i<12?122:i<24?1158:700+(Math.floor(i/4)-6)*125
const WIDE={ // the wide plan
    daycare:[62,335,292,192],rooms:[[62,332,112,66],[242,332,112,66],[62,462,112,66],[242,462,112,66]],
    park:[474,330,336,205],clinic:[922,362,226,82],ward:i=>[1106+(i%3)*28,310],car:i=>[942+(i%4)*68,508],
    pond:[738,470,84,52],gate:[208,556]}
function arrange(up){
    tall=up;yaw(up?.05:.12);[MAP.w,MAP.h]=up?[760,838]:[1200,620];corner=up?[62,14]:[92,14]
    SHIFT=up?{daycare:[0,0],park:[-416,434],clinic:[-448,0]}:{daycare:[0,0],park:[0,0],clinic:[0,0]}
    const by=(p,a)=>[a[0]+SHIFT[p][0],a[1]+SHIFT[p][1],...a.slice(2)],W=WIDE
    SPOT={daycare:W.daycare,rooms:W.rooms,gate:W.gate,park:by('park',W.park),pond:by('park',W.pond),clinic:by('clinic',W.clinic),ward:i=>by('clinic',W.ward(i)),car:i=>by('clinic',W.car(i))}
    SIGN={daycare:[208,240,84],park:by('park',[642,232,96]),clinic:by('clinic',[944,240,66])}
    MID={daycare:[208,430],park:by('park',[610,420]),clinic:by('clinic',[1010,410])}
    ZONE={daycare:[24,192,366,370],park:by('park',[440,186,404,376]),clinic:by('clinic',[890,192,292,370])}
    ground.width=MAP.w*2;ground.height=MAP.h*2;G.scale(2,2);painted='';sprites.clear()
}

// ---------- A very small 3D renderer ----------
let cosY,sinY,corner
const yaw=a=>{cosY=Math.cos(a);sinY=Math.sin(a)},PITCH=.8,ZOOM=.925,cosP=Math.cos(PITCH),sinP=Math.sin(PITCH)
const tilt=(x,y,z)=>[(x*cosY-y*sinY)*ZOOM,((x*sinY+y*cosY)*sinP-z*cosP)*ZOOM]
const screen=(x,y,z=0)=>{const p=tilt(x,y,z);return [p[0]+corner[0],p[1]+corner[1]]}
const LIGHT=[-.45,.35,.82],mixed={}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
function mix(a,b,u){
    u=Math.round(u*50)/50;const k=a+b+u
    if(!mixed[k]){const x=rgb(a),y=rgb(b);mixed[k]='#'+x.map((v,i)=>Math.round(v+(y[i]-v)*u).toString(16).padStart(2,'0')).join('')}
    return mixed[k]
}
function solid(g,faces,to=screen){ // paint one object, far faces first
    faces.map(f=>{
        const [p,q,r]=f.v,u=q.map((k,i)=>k-p[i]),w=r.map((k,i)=>k-p[i]),mid=[0,1,2].map(i=>f.v.reduce((s,v)=>s+v[i],0)/f.v.length)
        let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const m=Math.hypot(...n)||1
        n=n.map(k=>k/m);if(n.reduce((s,k,i)=>s+k*(mid[i]-f.o[i]),0)<0)n=n.map(k=>-k)
        return {v:f.v,c:f.c,light:Math.max(0,n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2]),
            far:(mid[0]*sinY+mid[1]*cosY)*cosP+mid[2]*sinP,seen:(n[0]*sinY+n[1]*cosY)*cosP+n[2]*sinP}
    }).filter(f=>f.seen>.001).sort((a,b)=>a.far-b.far).forEach(f=>{
        g.fillStyle=g.strokeStyle=f.light>.62?mix(f.c,'#fffbe8',(f.light-.62)*.45):mix(f.c,'#39406e',(.62-f.light)*.62)
        g.lineWidth=.7;g.lineJoin='round';g.beginPath();f.v.forEach((v,i)=>g[i?'lineTo':'moveTo'](...to(...v)));g.closePath();g.fill();g.stroke()
    })
}
function block(x,y,z,w,d,h,c,t=0){ // t makes the top smaller
    const a=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],b=[[x+t,y+t,z+h],[x+w-t,y+t,z+h],[x+w-t,y+d-t,z+h],[x+t,y+d-t,z+h]],o=[x+w/2,y+d/2,z+h/2]
    return [b,...[0,1,2,3].map(i=>[a[i],a[(i+1)%4],b[(i+1)%4],b[i]])].map(v=>({v,c,o}))
}
function roof(x,y,z,w,d,h,c,hip=.12){
    const A=[x,y,z],B=[x+w,y,z],C=[x+w,y+d,z],D=[x,y+d,z],E=[x+w*hip,y+d/2,z+h],F=[x+w*(1-hip),y+d/2,z+h],o=[x+w/2,y+d/2,z+h/3]
    return [[A,B,F,E],[D,C,F,E],[A,D,E],[B,C,F]].map(v=>({v,c,o}))
}
function ball(x,y,z,r,c){
    const size={},out=v=>{const m=Math.hypot(...v),k=v.map(q=>(q/m).toFixed(2)).join();size[k]??=.86+rand()*.24;return [x,y,z].map((o,i)=>o+v[i]/m*size[k]*r)}
    const half=(a,b)=>a.map((k,i)=>(k+b[i])/2),all=[]
    for(const i of [1,-1])for(const j of [1,-1])for(const k of [1,-1]){
        const A=[i,0,0],B=[0,j,0],C=[0,0,k],D=half(A,B),E=half(B,C),F=half(C,A)
        for(const f of [[A,D,F],[D,B,E],[F,E,C],[D,E,F]])all.push({v:f.map(out),c,o:[x,y,z]})
    }
    return all
}

// ---------- The street ----------
const ground=document.createElement('canvas'),G=ground.getContext('2d')
let put=[0,0] // where the place that is being painted moves to
const moved=faces=>faces.map(f=>({...f,v:f.v.map(([x,y,z])=>[x+put[0],y+put[1],z]),o:[f.o[0]+put[0],f.o[1]+put[1],f.o[2]]}))
const here=([x,y,z])=>screen(x+put[0],y+put[1],z)
const flat=(points,c)=>{G.fillStyle=c;G.beginPath();points.forEach((p,i)=>G[i?'lineTo':'moveTo'](...here(p)));G.closePath();G.fill()}
const area=(x,y,w,h,c)=>flat([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c)
const round=(x,y,w,h,c)=>flat(Array.from({length:28},(_,i)=>[x+Math.cos(i/28*6.283)*w,y+Math.sin(i/28*6.283)*h]),c)
const lines=(points,w,c)=>{G.strokeStyle=c;G.lineWidth=w;G.lineCap=G.lineJoin='round';G.beginPath();points.forEach((p,i)=>G[i?'lineTo':'moveTo'](...here(p)));G.stroke()}
const WALLS=['#f0b7a4','#f3dca2','#b9d8cf','#c9c3e6','#f2c6cf','#dfe3c0'],ROOFS=['#c4604c','#8877b0','#4f8a86','#c98545']
function fence(x1,y1,x2,y2,c='#fffdf5'){
    const n=Math.max(1,Math.round(Math.hypot(x2-x1,y2-y1)/26))
    for(const z of [6,13])lines([[x1,y1,z],[x2,y2,z]],2.4,c)
    for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n;lines([[x,y,0],[x,y,17]],3.4,c)}
}
let painted=''
function paintGround(){
    const R=S.today,key=Object.values(R).join()
    if(key===painted)return
    painted=key;seed=77;put=[0,0];const [PW,PH]=tall?[748,1174]:[1200,740];G.clearRect(0,0,MAP.w,MAP.h)
    solid(G,block(-2,2,-20,PW+4,PH+6,20,'#b9c98f'));area(-2,2,PW+4,PH+6,'#bfd49a')
    for(let i=0;i<260;i++){const x=rand()*(PW-10),y=4+rand()*(PH-10),s=5+rand()*9;flat([[x,y],[x+s,y+2],[x+s*.5,y+s*.6]],i%2?'#b1c98a':'#cbddaa')}
    for(const y of tall?[136,572,1006]:[136,572]){area(-2,y-5,PW+4,48,'#e6e3e4');area(-2,y,PW+4,38,'#9a9fb0');for(let x=8;x<PW-10;x+=34)area(x,y+18,17,2.5,'#fff0bd')}
    for(const [x,y] of tall?[[401,0],[440,434]]:[[401,0],[851,0]]){area(x-5,174+y,38,398,'#e6e3e4');area(x,170+y,28,408,'#9a9fb0')}
    // Daycare
    area(24,192,366,370,'#ecd49a');for(let i=0;i<60;i++){const x=34+rand()*340,y=300+rand()*250;flat([[x,y],[x+9,y+2],[x+4,y+6]],i%2?'#e2c684':'#f4e0b0')}
    // Park
    put=SHIFT.park
    area(440,186,404,376,'#8fca78');for(let i=0;i<110;i++){const x=446+rand()*380,y=192+rand()*360;flat([[x,y],[x+11,y+2],[x+6,y+8]],i%2?'#7fbd69':'#a2d68c')}
    G.save();lines([[446,540],[520,520],[560,460],[590,400],[650,362],[730,340],[838,322]],20,'#eddcb4');G.restore()
    const P=WIDE.pond;round(P[0],P[1],P[2],P[3],'#dcefe6');round(P[0],P[1],P[2]-8,P[3]-7,'#62bdd2');round(P[0]-16,P[1]-12,38,16,'#9adbe6')
    // Clinic
    put=SHIFT.clinic
    area(890,192,292,370,'#dfe6ea');area(1094,290,80,34,'#d8d0f0');for(let i=0;i<5;i++)area(908+i*68,474,3,80,'#ffffff')
    const things=[],add=(x,y,faces)=>things.push([(x+put[0])*sinY+(y+put[1])*cosY,moved(faces)])
    const shadow=(x,y,w,h)=>round(x,y,w,h,'#2b345a2e')
    put=[0,0]
    for(let i=0;i<36;i++){
        const x=homeX(i),y=homeY(i)-22,b=y-32
        shadow(x+8,y-10,32,16)
        add(x,y,block(x-25,b,0,50,32,30,WALLS[i*5%6]));add(x,y+.1,[...block(x-6,y,0,12,1,19,'#7a5a48'),...block(x-20,y,11,9,1,10,'#e8f6fb'),...block(x+11,y,11,9,1,10,'#e8f6fb')])
        add(x,y+.2,roof(x-30,b-6,30,60,44,24,ROOFS[i*7%4],.2))
    }
    const open=R.daycare!=='closed'
    shadow(222,262,184,46);add(208,284,block(44,206,0,328,78,58,open?'#f8c94c':'#cdb98a'));add(208,284.1,[...block(190,284,0,36,2,42,'#8a4d2c'),...[62,106,150,240,284,328].flatMap(x=>block(x,284,20,26,2,20,open?'#dff3fb':'#8d8578'))])
    add(208,284.2,roof(34,196,58,348,98,40,'#d0553a',.1))
    fence(30,300,30,556);fence(386,300,386,556)
    if(R.daycare==='groups'){fence(208,312,208,528,'#e2574c');fence(36,430,380,430,'#e2574c')}
    for(const [x,y,c] of [[76,540,'#e2574c'],[340,322,'#4d8fd6'],[182,452,'#5fae6b']]){shadow(x+2,y+2,9,6);solid(G,ball(x,y,8,8,c))}
    put=SHIFT.park
    const tree=(x,y,s,c)=>{shadow(x+10,y+6,34*s,20*s);add(x,y,[...block(x-4,y-4,0,8,8,42*s,'#7b5a49'),...ball(x,y,66*s,32*s,c),...ball(x+20*s,y+3,50*s,20*s,mix(c,'#ffffff',.14))])}
    tree(484,232,1,'#8d75cf');tree(548,218,.85,'#8d75cf');tree(740,214,.9,'#6fae5c');tree(804,246,1.05,'#8d75cf');tree(464,296,.7,'#6fae5c')
    shadow(596,302,34,12);add(592,300,[...block(562,292,9,58,12,4,'#b9783f'),...block(565,294,0,5,8,9,'#6b4a35'),...block(612,294,0,5,8,9,'#6b4a35'),...block(562,289,16,58,3,9,'#c98a50')])
    put=SHIFT.clinic
    shadow(1004,262,102,46);add(994,284,block(904,206,0,180,78,52,'#f4fafb'));add(994,284.1,[...block(982,284,0,26,2,38,'#2c7787'),...block(916,284,18,48,2,22,'#bfe6ee'),...block(1026,284,18,48,2,22,'#bfe6ee')])
    add(994,284.2,block(898,200,52,192,92,9,'#3f9fb0'));add(994,284.3,[...block(988,246,61,12,8,36,'#d8394f'),...block(976,246,73,36,8,12,'#d8394f')])
    add(1132,284,block(1094,206,0,78,78,40,'#f1eefb'));add(1132,284.1,block(1106,284,14,54,2,18,'#cfc7ee'));add(1132,284.2,block(1090,200,40,86,90,8,'#8d75cf'))
    for(const x of [930,990,1050])add(x,340,[...block(x,336,7,42,10,3,'#3f9fb0'),...block(x+3,338,0,4,6,7,'#2c5d68'),...block(x+35,338,0,4,6,7,'#2c5d68')])
    if(R.clinic==='car')for(let i=0;i<4;i++){
        const x=WIDE.car(i)[0]-30,y=488,c=['#d95d4e','#4d8fd6','#efb93a','#6aa96f'][i];shadow(x+30,y+18,36,18)
        add(x,y+30,[...block(x,y,6,60,30,14,c),...block(x+8,y+30,0,12,2,12,'#2b3040'),...block(x+42,y+30,0,12,2,12,'#2b3040')])
    }
    things.sort((a,b)=>a[0]-b[0]).forEach(o=>solid(G,o[1]))
    put=[0,0];const [gx]=SPOT.gate;fence(30,556,gx-22,556);if(open)fence(gx+22,556,386,556);else fence(gx-22,556,386,556,'#e2574c')
    put=SHIFT.park;if(R.park==='closed'){fence(446,560,838,560,'#e2574c');fence(446,316,838,316,'#e2574c')}
}

// ---------- Dogs. Breed gives the shape. Coat and scarf together make every dog different. ----------
const LOOK=[ // corgi, golden retriever, border collie, poodle, dachshund, husky
    {ear:'up',len:1.35,leg:.3,tail:0,coats:[['#e08a3c','#fff4e2'],['#8c5a3c','#fff4e2'],['#dcbc94','#fff8ec']]},
    {ear:'flop',len:1.35,leg:.62,tail:1,coats:[['#e3ad58','#f6dfae'],['#f1dcae','#fff6df'],['#b8703a','#dca468']]},
    {ear:'half',len:1.35,leg:.6,tail:1,coats:[['#2f3344','#ffffff'],['#7a4a30','#ffffff'],['#7f8896','#ffffff']]},
    {ear:'puff',len:1,leg:.66,tail:3,coats:[['#d9a07c','#f0cdb4'],['#f4f0ea','#ffffff'],['#55505c','#7d7786']]},
    {ear:'flop',len:1.85,leg:.24,tail:1,coats:[['#87482c','#cc8f60'],['#33303a','#c98a55'],['#d8b27a','#f0d8ac']]},
    {ear:'up',len:1.35,leg:.64,tail:2,coats:[['#75839a','#ffffff'],['#aab4c2','#ffffff'],['#b0603f','#ffffff']]}]
const SCARF=['#e8589a','#2f7fd8','#ffd23c','#2fa866','#8a5bd6','#f4f7ff']
const scarf=d=>Math.floor(d.id/6)%6
function dogFaces(d,swing){
    const L=LOOK[d.breed],[coat,light]=L.coats[Math.floor(d.id/6)%3],l=L.len,h=L.leg,F=[],p=(...a)=>F.push(...block(...a)),dark='#22222b'
    const muzzle=d.age==='senior'?'#f1efec':light,sock=d.breed===1||d.breed===3?coat:light,top=h+.42,nose=l/2
    for(const [x,y,m] of [[-l/2+.05,-.32,1],[-l/2+.05,.1,-1],[l/2-.3,-.32,-1],[l/2-.3,.1,1]]){p(x+swing*m,y,0,.24,.24,h+.1,sock);if(L.ear==='puff')p(x+swing*m-.05,y-.05,.04,.34,.34,.24,light)}
    p(-l/2-.05,-.38,h,l+.1,.76,.62,coat,.05);p(l/2-.28,-.34,h-.04,.36,.68,.42,light,.04)
    if(d.breed===5)p(-l/2,-.385,h-.01,l,.77,.2,light)
    p(nose-.12,-.38,top,.72,.76,.68,coat,.06);p(nose+.52,-.21,top+.04,.38,.42,.3,muzzle,.03);p(nose+.86,-.09,top+.2,.1,.18,.14,dark)
    if(d.breed===5)p(nose+.5,-.32,top+.05,.12,.64,.3,light);if(d.breed===2)p(nose+.5,-.09,top+.3,.12,.18,.34,light)
    for(const y of [-.3,.17])p(nose+.56,y,top+.36,.07,.13,.15,dark)
    for(const y of [-.36,.12]){
        if(L.ear==='up')p(nose+.02,y,top+.62,.22,.26,.4,coat,.07)
        if(L.ear==='half')p(nose+.02,y,top+.62,.24,.26,.22,coat,.05)
        if(L.ear==='flop'||L.ear==='puff')p(nose+.06,y<0?-.52:.36,top-.04,.3,.16,.62,mix(coat,'#3a2413',.28))
    }
    if(L.ear==='puff'){p(nose-.14,-.36,top+.6,.64,.72,.4,light,.12);p(-.1,-.44,h+.1,l/2+.12,.88,.62,light,.08)}
    if(L.tail===1)p(-l/2-.34,-.09,h+.4,.36,.18,.5,coat,.04);if(d.breed===2)p(-l/2-.34,-.09,h+.86,.3,.18,.18,light,.03)
    if(L.tail===2){p(-l/2-.26,-.13,h+.5,.3,.26,.5,coat,.03);p(-l/2-.14,-.15,h+.92,.42,.3,.24,light,.04)}
    if(L.tail===3){p(-l/2-.14,-.05,h+.5,.1,.1,.4,coat);p(-l/2-.26,-.17,h+.84,.34,.34,.32,light,.08)}
    const c=SCARF[scarf(d)];p(nose-.24,-.42,top-.1,.26,.84,.2,c,.01);p(nose-.02,-.2,top-.34,.16,.4,.32,c)
    return F
}
const TURN=[.42,Math.PI-.42,1.2,-1.1],sprites=new Map
function drawDog(g,x,y,d,s,walk,heading,shadow=true,lift=0){
    const step=walk?1+Math.floor(walk)%4:0,k=24*s*(d.age==='puppy'?.72:1),W=108*s,H=96*s,key=[d.id,d.age,s,step,heading].join()
    let im=sprites.get(key)
    if(!im){
        im=document.createElement('canvas');im.width=Math.ceil(W*2);im.height=Math.ceil(H*2)
        const q=im.getContext('2d'),a=TURN[heading],c=Math.cos(a),n=Math.sin(a);q.scale(2,2)
        const spin=([X,Y,Z])=>[(X*c-Y*n)*k,(X*n+Y*c)*k,Z*k]
        solid(q,dogFaces(d,[0,.16,0,-.16,0][step]).map(f=>({c:f.c,v:f.v.map(spin),o:spin(f.o)})),(X,Y,Z)=>{const p=tilt(X,Y,Z);return [p[0]+W/2,p[1]+H*.66]})
        sprites.set(key,im)
    }
    if(shadow){g.fillStyle='#2b345a3a';g.beginPath();g.ellipse(x+2,y+1,(heading>1?.6:1)*k*LOOK[d.breed].len*.8,k*(heading>1?.75:.42),.08,0,7);g.fill()}
    g.drawImage(im,x-W/2,y-H*.66-lift,W,H)
}
arrange(false)
