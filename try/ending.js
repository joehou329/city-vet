// ---------- The last picture of a 14-day game. Mesa says which ending it is (truth.ending). Every dog in it is from this game ----------
// It paints with the brushes of visit.js: Q is the canvas and V is how one dog feels. Both are set here for a moment and put back.
//   showEnding()  puts the picture into a canvas and keeps it moving while the page is open
const EW=800,EH=440
const FEEL={glad:{joy:.85,ears:-.04,wag:1},calm:{joy:.2,ears:.1,wag:.5},sad:{joy:0,ears:.42,wag:.12,doze:.3,gaze:[0,.7]},tired:{joy:0,ears:.34,wag:.05,doze:.55,gaze:[0,.5]},cough:{joy:0,ears:.3,wag:0}}
function sitter(d,x,y,s,now,feel='calm',look,back){ // one dog that sits, from the front or from behind
    const keep=V,B=CLOSE[d.breed],C=colors(d),young=d.age==='puppy'?.76:1,f=FEEL[feel],own=d.id*700,t=now+own,hack=feel==='cough'&&t%3400<700?1-t%3400/700:0
    V={dog:feel==='cough'?d:{...d,cough:null},gaze:look||f.gaze||[Math.sin(t/1900)*.5,.1],blink:!quiet&&t%4100<120?1:0,doze:f.doze||0,joy:f.joy,finger:f.joy>.6&&t%5200<1500,howl:0,bark:0,boop:0,shy:0,drip:null,cough:hack,ears:f.ears,tail:quiet?0:Math.sin(t/(130+90*(1-f.wag)))*.42*f.wag}
    const hop=quiet?0:feel==='glad'?Math.abs(Math.sin(t/330))*10:Math.sin(t/800)*1.5
    Q.save();Q.translate(x,y);Q.scale(s*young,s*young);oval(0,26,130*B.body,20,'#2b345a2e')
    if(back){
        Q.save();Q.translate(0,10);dogTail(B,C);Q.restore();Q.save();Q.scale(B.body,1);shape(shade(C.lit,C.dark,-150,30),[-52,-150],[-118,-60,-112,10],[-108,34,-70,32],[70,32],[108,34,112,10],[118,-60,52,-150]);Q.restore()
        if(B.ear==='puff')curls(C,[[-78,-20,26],[78,-20,26],[-60,-66,26],[60,-66,26],[-26,-40,28],[26,-40,28],[0,-84,28],[-40,0,26],[40,0,26],[0,4,26]])
        slab(-62*B.body,-136,124*B.body,24,12,C.scarf);Q.translate(0,-188-hop*.3);Q.rotate(Math.sin(t/1700)*.04+(look?look[0]*.1:0));ear(-1,B,C,V.ears);ear(1,B,C,V.ears)
        Q.save();Q.scale(B.w,B.h);shape(shade(C.lit,C.coat,-100,60),[0,-98],[56,-102,88,-58],[108,-10,84,50],[56,96,0,96],[-56,96,-84,50],[-108,-10,-88,-58],[-56,-102,0,-98]);Q.restore()
        if(B.ear==='puff')curls(C,[[-54,-60,26],[54,-60,26],[-58,-10,26],[58,-10,26],[-20,-90,28],[22,-90,28],[0,-40,30],[-30,30,26],[30,30,26],[0,10,26]])
    }else{
        dogBody(B,C,now);for(const k of [-1,1])oval(k*80*B.body,10,38,26,B.mask==='soft'||B.ear==='puff'?C.coat:C.dark)
        neckerchief(C);for(const k of [-1,1]){Q.save();Q.translate(k*40,22);Q.scale(.95,.95);paw(0,0,B.mask==='soft'?C.coat:C.light,B.mask==='soft'?C.edge:C.crease);Q.restore()}
        Q.translate(0,-184-hop+(hack?Math.abs(Math.sin(hack*9.4))*12:0));Q.rotate(Math.sin(t/1500)*(feel==='glad'?.08:.03)+(feel==='sad'?.06*(d.id%2?1:-1):0));dogHead(B,C,now)
    }
    Q.restore();V=keep
}
function runner(d,x,y,s,now,way=1){ // one dog that runs, from the side
    const L=LOOK[d.breed],C=colors(d),p=quiet?d.id:now/95+d.id*1.7,l=62*L.len/1.35,h=18+40*L.leg,w=L.len>1.5?15:19,up=Math.abs(Math.sin(p/2))*9,k=s*(d.age==='puppy'?.76:1),puff=L.ear==='puff'
    Q.save();Q.translate(x,y);Q.scale(k*way,k);oval(6,2,l*.95,6,'#2b345a33');Q.translate(0,-up)
    const leg=(a,turn,c)=>{const b=Math.sin(p+turn)*.75;line(10,c,[a,-h],[a+Math.sin(b)*h*.5,-h*.45,a+Math.sin(b)*h*.9,-4+Math.max(0,Math.cos(p+turn))*-7])}
    leg(-l*.66,.5,C.dark);leg(l*.56,3.5,C.dark)
    Q.save();Q.translate(-l*.9,-h-w*.9);Q.rotate(Math.sin(p*1.3)*.25)
    if(L.tail===1)line(d.breed===4?7:13,C.coat,[4,4],[-20,-4,-30,-24]);if(L.tail===2)line(14,C.coat,[4,4],[-26,-14,-8,-32]);if(L.tail===3){line(6,C.coat,[4,4],[-6,-10,-8,-22]);oval(-9,-27,10,10,C.coat)}if(d.breed===2)oval(-29,-25,6,8,'#fff')
    Q.restore()
    oval(0,-h-w*.6,l,w,C.coat);oval(l*.1,-h-w*.1,l*.72,w*.5,C.light);if(puff)for(const a of [-.7,-.3,.1,.5])oval(l*a,-h-w*.8,15,15,C.coat)
    leg(-l*.72,0,d.breed===1||puff?C.coat:C.light);leg(l*.62,3,d.breed===1||puff?C.coat:C.light)
    line(22,C.coat,[l*.7,-h-w*.8],[l*.95,-h-w-20]);Q.translate(l*1.02,-h-w-30);Q.rotate(Math.sin(p)*.06)
    line(9,C.scarf,[-20,14],[-8,26,4,22])
    if(L.ear==='up'||L.ear==='half')shape(C.dark,[-18,-12],[-24,-40,-8,L.ear==='up'?-46:-32],[4,-30,4,-16])
    oval(0,0,25,22,C.coat);oval(17,7,18,11,d.age==='senior'?'#f1efec':C.light);shape('#c9506a',[8,13],[18,27,28,13],[18,17,8,13]);oval(33,2,5,4,C.ink);oval(9,-5,3.6,4.4,C.ink);oval(10,-6.5,1.3,1.5,'#fff')
    if(L.ear==='up')shape(C.coat,[-16,-12],[-16,-44,0,-48],[12,-32,10,-16]);if(L.ear==='half')shape(C.coat,[-16,-12],[-12,-36,2,-34],[14,-26,8,-14])
    if(L.ear==='flop'){Q.translate(-10,-10);Q.rotate(.5+Math.sin(p)*.35);oval(-3,15,9,20,C.shadow)}if(puff){for(const [a,b,r] of [[-6,-24,13],[8,-22,11],[-16,-10,11]])oval(a,b,r,r,C.coat);oval(-14,10,10,15,C.edge)}
    Q.restore()
}
// People. arms: where each hand goes
const SKIN=['#f2c9a5','#c98f62','#8a5a3c','#e8b48c'],HAIR=['#3a2a26','#7a4a2c','#c9a05a','#5b5560'],SHIRT=['#e2795d','#4f9d8b','#5b7fc4','#d9a336']
function folk(x,y,s,now,{i=1,mood='smile',vet=false,arms=[],turn=0}){
    const skin=SKIN[i%4],hair=HAIR[(i>>1)%4],shirt=vet?'#ffffff':SHIRT[(i>>2)%4]
    Q.save();Q.translate(x,y+(quiet?0:Math.sin(now/900+i)*1.5));Q.scale(s,s)
    oval(turn*-4,-118,48,54,hair);shape(shirt,[-78,90],[-82,-44,-26,-54],[26,-54],[82,-44,78,90])
    if(vet){shape('#7cc3c9',[-22,-54],[0,-12,22,-54]);line(3,'#d3dce6',[0,-20],[0,90]);line(5,'#3d4663',[-24,-52],[-26,-6,0,4],[26,-6,24,-52]);oval(0,8,9,9,'#8b95a8');oval(0,8,5,5,'#dfe5ec');slab(30,0,26,18,4,'#eef3f8');slab(40,3,5,12,1,'#d8394f');slab(36.5,6.5,12,5,1,'#d8394f')}
    slab(-15,-74,30,30,12,skin);oval(turn*5,-108,38,42,skin);shape(hair,[-40,-112],[-40,-160,4,-158],[44,-156,41,-108],[26,-136,-8,-136],[-30,-134,-40,-112])
    const low=mood==='sad'||mood==='cry',a=turn*9,shut=!quiet&&(now+i*900)%3900<130||mood==='rest'
    for(const k of [-14,14]){shut?line(3,'#2b2430',[k+a-6,-106],[k+a,-102,k+a+6,-106]):oval(k+a,-107+(low?2:0),3.8,4.6,'#2b2430');oval(k*1.7+a,-93,6,4,'#e8787855');mood==='cross'?line(3.4,'#2b2430',[k*1.5+a,-121],[k*.45+a,-115]):line(2.6,'#2b2430aa',[k*.5+a,low?-122:-119],[k+a,low?-120:-123,k*1.5+a,low?-116:-119])}
    mood==='smile'||mood==='rest'?line(3,'#8c3340',[a-9,-88],[a,-80,a+9,-88]):line(3,'#8c3340',[a-8,-83],[a,-89,a+8,-83])
    for(const [hx,hy,k=hx<0?-1:1] of arms){line(30,'#39406e22',[k*60,-16],[k*90,24,hx,hy+3]);line(27,vet?'#f3f6fb':shirt,[k*60,-20],[k*90,22,hx,hy]);oval(hx,hy,15,14,skin)}
    Q.restore()
}
// Scenery
const sky=(...c)=>{const g=Q.createLinearGradient(0,0,0,EH*.72);c.forEach((x,i)=>g.addColorStop(i/(c.length-1),x));slab(0,0,EW,EH,0,g)}
const hill=(y,up,c)=>shape(c,[-20,y+20],[EW*.3,y-up,EW*.62,y],[EW*.85,y+up*.5,EW+20,y-up*.3],[EW+20,EH+10],[-20,EH+10])
const cloud=(x,y,s,c='#ffffffcc')=>{for(const [a,b,r] of [[-34,4,20],[-8,-8,27],[24,0,22],[46,8,15]])oval(x+a*s,y+b*s,r*s*1.2,r*s*.8,c)}
const bush=(x,y,s,c,trunk=true)=>{if(trunk)slab(x-7*s,y-54*s,14*s,58*s,4,'#8a6650');for(const [a,b,r] of [[-26,-62,30],[26,-60,30],[0,-92,36],[0,-60,34]])oval(x+a*s,y+b*s,r*s,r*s,c);oval(x-10*s,y-104*s,17*s,12*s,'#ffffff2e')}
const flower=(x,y,c,s=1)=>{line(2.4*s,'#5d9a52',[x,y],[x+1,y-14*s]);for(let i=0;i<5;i++)oval(x+1+Math.cos(i*1.257)*5*s,y-16*s+Math.sin(i*1.257)*5*s,4*s,4*s,c);oval(x+1,y-16*s,3*s,3*s,'#ffe08a')}
const words=(text,x,y,size,c,max=EW)=>{Q.fillStyle=c;Q.font=`700 ${size}px ${getComputedStyle(document.body).getPropertyValue('--title')||'sans-serif'}`;Q.textAlign='center';Q.textBaseline='middle';Q.fillText(text,x,y,max);Q.textAlign='start';Q.textBaseline='alphabetic'}
const cross=(x,y,s)=>{slab(x-5*s,y-15*s,10*s,30*s,2*s,'#d8394f');slab(x-15*s,y-5*s,30*s,10*s,2*s,'#d8394f')}
function houseFront(x,y,w,h,wall,top,night){slab(x,y-h,w,h,4,wall);shape(top,[x-12,y-h+4],[x+w*.18,y-h-44],[x+w*.82,y-h-44],[x+w+12,y-h+4]);if(night)slab(x,y-h,w,h,4,'#2f355f30')}
function windowDog(d,x,y,w,h,now,feel,glow){ // a dog looks out of its window
    slab(x-6,y-6,w+12,h+12,7,'#fff');Q.save();Q.beginPath();Q.roundRect(x,y,w,h,4);Q.clip();slab(x,y,w,h,0,glow);sitter(d,x+w/2,y+h+w*.3,w/250,now,feel);Q.restore();slab(x-10,y+h+3,w+20,8,3,'#f4efe6')
}
const friendsFirst=()=>{ // the dogs the player knows best come first, and not twice the same breed
    const list=S.dogs.filter(d=>d.place!=='gone').sort((a,b)=>(friends.get(b.id)||0)+!!b.report+!!b.exam*2+b.tests.length-(friends.get(a.id)||0)-!!a.report-!!a.exam*2-a.tests.length),seen=new Set,first=list.filter(d=>!seen.has(d.breed)&&seen.add(d.breed))
    return [...first,...list.filter(d=>!first.includes(d))]
}
const atHome=c=>{const home=c.filter(d=>d.until!==null&&d.place!=='ward'),more=c.filter(d=>d.until===null&&d.place==='home');return [...home,...more,...c.filter(d=>!home.includes(d)&&!more.includes(d))]}
const PICTURE={
    hero(c,now){ // every dog runs in the park
        sky('#8fd3f0','#d8f1ee','#fdf3d2');oval(660,80,44,44,'#fff6c9');oval(660,80,66,66,'#fff6c955');const drift=quiet?0:now/90%1000;cloud(150+drift%900-60,70,1);cloud((470+drift)%940-70,48,.7)
        hill(190,50,'#b5dc98');bush(70,196,.9,'#8d75cf');bush(150,184,.7,'#6fae5c');bush(742,186,.95,'#8d75cf');bush(560,178,.6,'#6fae5c');hill(222,26,'#a2d385');oval(430,258,130,18,'#dcefe6');oval(430,257,120,14,'#7ccbdc')
        const pace=(v,i)=>((quiet?0:now*v)+i)%(EW+170)-85,far=c.slice(9)
        far.forEach((d,i)=>{const row=i%3;runner(d,pace(.05+row*.012,i*EW/far.length*1.21),232+row*26,.42+row*.09,now)})
        hill(318,14,'#90c974');c.slice(3,9).forEach((d,i)=>runner(d,pace(.1,i*162+40),344+i%2*16,.95,now))
        const b=pace(.1,1010),j=quiet?30:Math.abs(Math.sin(now/260))*46;oval(b,354,13,4,'#2b345a33');oval(b,338-j,12,12,'#e8573f');oval(b-4,334-j,4,3,'#ffffff99')
        hill(404,8,'#7fbd69');c.slice(0,3).forEach((d,i)=>sitter(d,160+i*240,i===1?442:452,.66,now,'glad'))
        for(let i=0;i<16;i++)flower(20+i*52,432+i*7%10,['#fff','#ffb3c8','#ffe08a','#c9b6ff'][i%4],1)
        if(!quiet)for(let i=0;i<5;i++){const u=(now/2600+i/5)%1;Q.globalAlpha=1-u;heart(190+i*105+Math.sin(u*6+i)*12,250-u*90,1.1,'#e8596f');Q.globalAlpha=1}
    },
    farewell(c,now){ // sunset, a photo and a collar
        sky('#6f6bb0','#e79a9b','#ffd9a0');oval(560,232,58,58,'#fff0c4');oval(560,232,92,92,'#fff0c433');cloud(180,90,1.1,'#ffd7d066');cloud(650,70,.8,'#ffd7d055');hill(262,46,'#8d83b8');hill(300,30,'#7f9f7c')
        bush(96,352,1.9,'#a86f9c');hill(352,16,'#6f9668');const lost=S.dogs.filter(d=>d.place==='gone').slice(0,3),many=lost.length>1,pals=c.slice(0,2)
        lost.forEach((d,n)=>{
            const C=colors(d),x=many?230+n*130+(lost.length<3)*50:330,k=many?.78:1
            Q.save();Q.translate(x,330);Q.scale(k,k);Q.rotate(n%2?.03:-.03);slab(-78,-146,156,174,8,'#8a5f43');slab(-68,-136,136,154,4,'#fdf6e8');words(d.name,0,2,20,'#5b463a',124);Q.beginPath();Q.rect(-60,-128,120,114);Q.clip();slab(-60,-128,120,114,0,shade('#bfe6f0','#e4f3da',-128,-14));sitter(d,0,4,.5,now,'glad');Q.restore()
            Q.save();Q.translate(many?x:452,many?382:362);Q.scale(k,k);Q.lineWidth=13;Q.strokeStyle='#2b345a33';Q.beginPath();Q.ellipse(0,3,38,15,-.05,0,7);Q.stroke();Q.lineWidth=11;Q.strokeStyle=C.scarf;Q.beginPath();Q.ellipse(0,0,38,15,-.05,0,7);Q.stroke();oval(2,26,12,12,'#f2c94c');heart(2,27,.55,'#fff');Q.restore()
        })
        for(const [x,y,k] of [[250,376,'#fff'],[268,388,'#ffb3c8'],[236,392,'#ffe08a'],[404,390,'#c9b6ff'],[420,400,'#fff'],[505,392,'#ffb3c8'],[388,402,'#ffe08a']])flower(x,y,k,1.35)
        pals.forEach((d,i)=>sitter(d,594+i*136,410+i*8,.58,now,'calm',[i?-.9:-.6,0],true))
        if(!quiet)for(let i=0;i<7;i++){const u=(now/7000+i/7)%1;Q.globalAlpha=Math.sin(u*3.14)*.8;oval(120+i*100+Math.sin(u*5+i)*22,330-u*230,2.6,2.6,'#fff3c4');Q.globalAlpha=1}
    },
    tired(c,now,cross){c=atHome(c); // the street is empty, the dogs sit at the windows
        sky('#8f97bd','#c3bdd2','#e9d6cf');cloud(140,54,1,'#ffffff77');cloud(600,44,1.2,'#ffffff66')
        const walls=['#f0b7a4','#f3dca2','#b9d8cf','#c9c3e6'],tops=['#c4604c','#8877b0','#4f8a86','#c98545']
        for(let i=0;i<4;i++){const x=14+i*198;houseFront(x,322,178,206,walls[i],tops[i],true);if(c[i])windowDog(c[i],x+28,146,122,112,now,i===2?'sad':'tired','#ffe9b8');slab(x+66,272,40,50,3,'#7a5a48');oval(x+98,298,2.5,2.5,'#f2c94c')}
        slab(0,322,EW,22,0,'#dcd8df');slab(0,342,EW,100,0,'#8d92a6');for(let i=0;i<7;i++)slab(20+i*120+40,388,62,7,2,'#f2e4b4')
        slab(598,330,54,9,3,'#a9764c');oval(300,366,13,4,'#2b345a33');oval(300,354,13,13,'#e8573f');oval(296,350,4,3,'#ffffff88') // a ball nobody plays with
        const u=quiet?.4:now/5200%1;Q.save();Q.translate(-30+u*870,396-Math.sin(u*14)*22);Q.rotate(u*22);shape('#d08a3c',[-9,0],[0,-10,11,0],[0,9,-9,0]);Q.restore()
        if(cross)[[250,9],[440,4],[690,14]].forEach(([x,i])=>folk(x,430,.66,now,{i,mood:'cross',arms:[[34,26,-1],[-34,34,1]]}));else folk(690,420,.62,now,{i:5,vet:true,mood:'rest',arms:[[-36,52],[36,52]]})
    },
    clinic(c,now){ // the clinic is closed to be cleaned
        sky('#a9dcea','#e3f2ee');bush(64,330,1.5,'#6fae5c');bush(754,330,1.3,'#8d75cf');slab(120,70,560,262,8,'#f4fafb');slab(104,54,592,34,8,'#3f9fb0');cross(400,112,1.3);slab(0,330,EW,112,0,'#d9dfe4');slab(0,330,EW,8,0,'#c3ccd3')
        for(const x of [164,540]){slab(x-6,136,108,104,6,'#fff');slab(x,142,96,92,4,shade('#bfe6ee','#dff3ee',142,234));slab(x+45,142,5,92,0,'#fff')}
        slab(322,150,156,182,6,'#2c7787');slab(332,160,136,172,4,'#7cc3c9');slab(397,160,6,172,0,'#2c7787')
        Q.save();Q.translate(400,186);Q.rotate(quiet?0:Math.sin(now/700)*.05);line(3,'#5a4632',[-44,22],[0,-10],[44,22]);slab(-74,20,148,50,9,'#fff');slab(-69,25,138,40,6,'#c9304a');words(t('ending').closed,0,46,23,'#fff',128);Q.restore()
        shape('#4d8fd6',[498,290],[568,290],[560,346],[506,346]);line(4,'#8b95a8',[500,290],[533,250,566,290]);for(const [x,y,r] of [[510,288,11],[528,282,14],[548,287,12],[562,290,8],[536,272,8]])oval(x,y,r,r,'#ffffffee');line(8,'#c98a50',[612,344],[574,150]);for(let i=0;i<5;i++)line(7,'#eef3f8',[606+i*4,336],[596+i*9,364])
        sitter(c[0],130,420,.66,now,'sad',[.8,-.5]);sitter(c[1],282,426,.58,now,'calm',[.6,-.6]);sitter(c[2],708,424,.62,now,'sad',[-.9,-.4])
        if(!quiet)for(let i=0;i<6;i++){const u=(now/3600+i/6)%1;Q.globalAlpha=(1-u)*.8;Q.lineWidth=2;Q.strokeStyle='#fff';Q.beginPath();Q.arc(520+i*9+Math.sin(u*7+i)*10,270-u*150,4+i%3*3,0,7);Q.stroke();Q.globalAlpha=1}
    },
    almost(c,now){ // nearly there: the dogs comfort the vet on the grass
        sky('#f6b48f','#fbdcae','#fdf1d2');oval(400,206,70,70,'#fff6d6');oval(400,206,110,110,'#fff6d644');cloud(140,80,1,'#ffffff88');cloud(660,64,1.1,'#ffffff77');hill(226,40,'#c4cf8e');for(const [x,w,r] of [[96,'#f0b7a4','#c4604c'],[596,'#b9d8cf','#8877b0'],[684,'#f3dca2','#4f8a86']])houseFront(x,238,64,54,w,r)
        hill(272,18,'#a5cb7c');bush(40,300,1.2,'#8d75cf');hill(330,10,'#8abf6a')
        sitter(c[3],262,352,.5,now,'calm',[.9,.2]);sitter(c[4],548,350,.5,now,'calm',[-.9,.2]);folk(400,372,1.16,now,{i:3,vet:true,mood:'smile',arms:[[-120,10],[120,10]]})
        sitter(c[0],244,430,.72,now,'glad',[.8,-.3]);sitter(c[1],556,430,.72,now,'glad',[-.8,-.3]);if(c[2])sitter(c[2],400,458,.4,now,'calm',[0,-.9])
        for(let i=0;i<9;i++)flower(24+i*94+i%2*16,430+i*5%12,['#fff','#ffb3c8','#ffe08a'][i%3],1.1)
    },
    spreading(c,now){ // night in the clinic: still work to do, and the dogs keep the vet company
        sky('#39467f','#57609a');slab(0,0,EW,EH,0,'#4b558d');slab(0,250,EW,10,0,'#6b76b0');slab(0,260,EW,190,0,'#424b80')
        slab(40,40,150,140,8,'#dfe5f5');slab(48,48,134,124,4,shade('#1f2a5c','#4b4f92',48,172));oval(146,80,17,17,'#fff2c4');oval(139,75,15,15,'#25305f');for(const [x,y] of [[70,70],[96,112],[120,60],[74,146],[160,140]])oval(x,y,2,2,'#fff');slab(112,48,5,124,0,'#dfe5f5')
        slab(226,28,300,178,8,'#b98556');slab(235,37,282,160,4,'#e9efd6');
        const new_=S.truth.cases.filter(x=>x.day>1&&x.where);[['daycare','#f2d288'],['park','#a9d58c'],['clinic','#bcd9e4']].forEach(([p,k],n)=>{ // each dot is one new case of this game, at the place where it happened
            const x=243+n*91,all=new_.filter(x=>x.where===p||p==='clinic'&&x.where==='table').length;slab(x,46,84,142,6,k);words(t(p),x+42,62,14,'#3d4663',80)
            for(let i=0;i<Math.min(all,15);i++){const r=5.5+(quiet?0:Math.sin(now/500+i+n)*1),a=x+14+i%4*19,b=90+Math.floor(i/4)*25;oval(a,b,r+4,r+4,'#c9304a44');oval(a,b,r,r,'#c9304a')}
        })
        line(6,'#8b95a8',[640,300],[640,180],[600,150]);shape('#f4c04d',[570,166],[588,126],[622,134],[628,172]);shape('#fff3a82e',[566,170],[630,174],[720,420],[380,420]);folk(400,372,1.1,now,{i:3,vet:true,mood:'sad',arms:[[-64,14],[64,14]]})
        slab(214,384,372,18,7,'#c98a50');slab(232,400,340,50,0,'#a9764c');slab(330,368,70,16,2,'#fff');slab(338,373,44,3,1,'#b9c2d6');slab(470,358,30,27,5,'#fff');line(4,'#fff',[500,364],[514,370,500,380]);if(!quiet)for(const a of [0,9])line(2.6,'#ffffff66',[480+a,352],[474+a+Math.sin(now/400)*4,340,482+a,328])
        sitter(c[0],130,432,.72,now,'calm',[.9,-.3]);sitter(c[1],672,434,.7,now,'calm',[-.9,-.3]);if(c[2])sitter(c[2],286,446,.42,now,'sad',[.8,-.8]);bone(560,418,1.3)
    },
    strict(c,now){if(endKey(S.truth)==='kept')return PICTURE.tired(c,now,true);c=atHome(c); // everything is shut, and the owners have had enough
        sky('#b8c9dd','#e6e6e4');cloud(190,60,1.1,'#ffffffaa');cloud(620,76,.9,'#ffffff99');hill(236,26,'#b4cc96');houseFront(250,262,300,112,'#d8c79c','#b98a7c');for(const x of [280,350,420,490])slab(x,180,36,34,3,'#8d8578')
        hill(286,8,'#a5c184');sitter(c[0],310,346,.5,now,'sad',[.3,.6]);sitter(c[1],486,346,.5,now,'sad',[-.5,.6]);oval(398,352,13,4,'#2b345a33');oval(398,340,13,13,'#e8573f');oval(394,336,4,3,'#ffffff88')
        for(let i=0;i<14;i++){const x=206+i*30;slab(x-6,268,12,98,4,'#fffdf5');shape('#fffdf5',[x-6,270],[x,258],[x+6,270])}slab(196,286,408,11,3,'#f2ecdc');slab(196,338,408,11,3,'#f2ecdc')
        line(7,'#8b95a8',[206,300],[400,352,594,300]);slab(326,300,148,54,9,'#fff');slab(331,305,138,44,6,'#c9304a');words(t('ending').shut,400,328,24,'#fff',128)
        slab(0,366,EW,80,0,'#dcd8d0');[[92,9,-1],[194,4,1],[640,14,-1],[728,3,1]].forEach(([x,i,k],n)=>{folk(x,438,.84,now,{i,mood:'cross',turn:x<400?.7:-.7,arms:[[34,26,-1],[-34,34,1]]});if(n%2===0){const y=262+(quiet?0:Math.sin(now/500+n)*3);slab(x+14,y,62,36,15,'#fff');shape('#fff',[x+24,y+30],[x+20,y+48],[x+42,y+32]);for(const a of [0,1,2])line(3.4,'#8c3340',[x+27+a*12,y+22-a*2],[x+34+a*12,y+13])}})
    },
    careless(c,now){ // a dog with the flu is out, and the owners take theirs home
        sky('#c6d6c9','#eee7cf');cloud(160,58,1,'#ffffff99');cloud(600,70,1.1,'#ffffff88');hill(210,40,'#b7cf93');bush(60,240,1,'#8d75cf');bush(740,232,1.1,'#6fae5c');hill(262,16,'#a5c97f');shape('#eddcb4',[330,440],[360,330,410,262],[440,262],[470,340,520,440]);slab(566,262,110,10,3,'#b9783f');for(const x of [574,660])slab(x,270,8,24,2,'#6b4a35')
        const out=(S.truth.loose||[]).map(l=>dog(l.dog)),here=d=>d.place!=='gone',pos=out.find(here)||S.dogs.find(d=>isPos(d)&&here(d))||S.truth.cases.map(x=>dog(x.id)).find(here),rest=c.filter(d=>d!==pos)
        folk(112,388,.86,now,{i:6,mood:'sad',turn:.6,arms:[[58,46]]});folk(700,388,.86,now,{i:13,mood:'sad',turn:-.6,arms:[[-58,46]]});line(5,'#c9304a',[162,428],[176,392,196,366]);line(5,'#2f7fd8',[650,428],[636,392,614,366]);sitter(rest[0],206,434,.6,now,'calm',[-.9,-.3]);sitter(rest[1],604,434,.6,now,'calm',[.9,-.3])
        if(!pos)return
        sitter(pos,404,420,.82,now,'cough',[0,.3]);const u=quiet?.4:now/1700%1;for(const [a,y,r] of [[1,-16,9],[1.15,2,7],[.9,16,6]]){Q.globalAlpha=(1-u)*.85;oval(440+u*80*a,318+y*(.5+u),r+u*9,r+u*8,'#fff');Q.globalAlpha=1}
    }
}
function paintEnding(cv,kind,cast,now){
    const keep=Q,D=Math.min(2,devicePixelRatio||1),w=Math.round(cv.clientWidth*D),h=Math.round(w*EH/EW);if(!w)return
    if(cv.width!==w){cv.width=w;cv.height=h}
    Q=cv.getContext('2d');Q.setTransform(w/EW,0,0,w/EW,0,0);PICTURE[kind](cast,now);Q=keep
}
function showEnding(cv,kind){
    const cast=friendsFirst(),tick=now=>{if(!cv.isConnected||!$('end').open)return;paintEnding(cv,kind,cast,now);if(!quiet)requestAnimationFrame(tick)}
    requestAnimationFrame(tick)
}
