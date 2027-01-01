// ---------- The page: it shows the state and sends actions. Mesa decides everything ----------
const $=id=>document.getElementById(id),cv=$('cv'),KEY=k=>'sealion-'+k+HERE
let S=null,lang=localStorage.getItem(KEY('lang'))||'en',hints=localStorage.getItem(KEY('hints'))!=='off',busy=false,glow=null,shine=null,spots={},talk={at:0,n:0}
const oldId=sessionStorage.getItem(KEY('id')),id=oldId||'sl'+crypto.getRandomValues(new Uint32Array(3));sessionStorage.setItem(KEY('id'),id)
const t=(k,...a)=>{const v=TEXT[lang][k];return typeof v==='function'?v(...a):v},zh=()=>lang==='zh',one=i=>S.animals.find(a=>a.id===i),name=i=>one(i).name,names=l=>l.map(name)
async function play(action,target,extra){
    if(busy)return false
    busy=true
    try{
        const r=await (window.engine||fetch)('/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,target,...extra})})
        if(r.status===400)return false
        if(!r.ok)throw 0
        S=await r.json();$('error').hidden=true;return true
    }catch(e){$('error').textContent=t('offline');$('error').hidden=false;return false}finally{busy=false}
}
async function send(action,target){ // a player's action. If it is refused, find out whether the server still has this game
    if(busy)return false
    if(await play(action,target))return true
    if($('error').hidden&&!await play('look')&&$('error').hidden){$('error').textContent=t('lost');$('error').hidden=false}
    draw();return false
}
// ---------- What the player thinks. It is a note on this page: Mesa never needs it, and nothing says if it is right before the care does ----------
const FITS={lepto:['folds','drinks'],algae:['bobs'],hungry:['thin']},ILLS=Object.keys(FITS)
let guesses=JSON.parse(sessionStorage.getItem(KEY('guess'))||'{}')
const keep=()=>sessionStorage.setItem(KEY('guess'),JSON.stringify(guesses))
const guessOf=a=>{const g=guesses[a.id];return g&&a.clues&&g.clues===a.clues+''?g.ill:null} // new clues need a new thought
const careWords=(a,past)=>{const c=a.last_care;return c.helped===null?t('same',a.name):t(c.helped?'helped':'not',a.name,c.kind)+(c.helped||past?'':t('tomorrow'))}
function whatPage(i,plan){
    const a=one(i),W=t('what'),g=guessOf(a),fits=k=>a.ill&&a.clues.some(c=>FITS[k].includes(c))||k==='lepto'&&a.test?.positive
    const seen=`<p class="seen">${W.see}: ${[...(a.ill?a.clues.map(c=>t('clue')[c][0].toLowerCase()):[t('well').toLowerCase()]),...(a.test?[W.tested(a.test.positive)]:[])].join(zh()?'，':'; ')}</p>`
    if(!plan||!g)page(`<h1>${W.ask(a.name)}</h1>${seen}<h3>${W.pick}</h3><div class="ills">${ILLS.map(k=>`<button data-ill="${k}" class="${hints&&fits(k)?'fits':''} ${g===k?'on':''}"><strong>${t('act')[k][0]} ${W.name[k]}</strong><span>${W.from[k]}</span><span>${W.signs} ${FITS[k].map(c=>hints&&a.ill&&a.clues.includes(c)?`<mark>${W.sign[c]}</mark>`:W.sign[c]).join(zh()?'，':', ')}</span><span>${W.spread[k]}</span></button>`).join('')}</div><button class="main" style="background:none;color:inherit" data-close>${W.later}</button>`,()=>whatPage(i))
    else{
        const home=g==='lepto'||a.test?.positive?'iso':'pool',P=t('place')[home],can=a.can.includes(home),sign=a.ill?a.clues.filter(c=>FITS[g].includes(c)).map((c,n)=>n?t('clue')[c][0].toLowerCase():t('clue')[c][0]):[]
        page(`<h1>${W.plan(a.name,W.name[g])}</h1><p>${sign.length?W.fit(sign.join(zh()?'，':', '),W.name[g]):a.test?.positive&&(g==='lepto'||!a.ill)?W.tested(true)+(zh()?'。':'.'):!a.ill||a.clues[0]==='quiet'?W.quiet:W.off(W.name[g])}</p><div class="plan"><span>${t('act')[g][0]}</span><div><b>${t('act')[g][1]}</b><br>${W.care[g]}</div><span>${t('act')[home][0]}</span><div><b>${P}</b><br>${a.test?.positive&&g!=='lepto'?W.known:W.where[g]}</div><span>🧪</span><div><b>${t('act').test[1]}</b><br>${W.test}</div></div>${a.place==='exam'&&!can?`<p>${W.full(P)}</p>`:''}<button class="main" ${a.place==='exam'&&can?`data-go="${home}">${W.go(P)}`:`data-close>${W.ok}`}</button><button class="main" style="background:none;color:inherit" data-what="${i}">${W.change}</button>`,()=>whatPage(i,true))
    }
}
function rowWords(a){ // one line for each patient: where it stands now
    const L=t('list'),T=a.test,clues=a.ill&&a.clues?a.clues.map(c=>t('clue')[c][0]).join(zh()?'，':', ')+(zh()?'。':'. '):''
    return a.place==='sea'?L.sea:!a.clues?L.new:clues+(a.place==='exam'?L.table:a.ill?a.cared_today?L.tried:T?.positive?L.pos:L.treat:a.waiting?L.wait:T?.positive?a.last_care?.kind==='lepto'?L.again:L.pos:T?a.fresh?L.neg:L.swam:a.last_care?.kind==='lepto'?L.again:L.check)
}
function listPage(){
    const W=t('what');page(`<h1>${t('list').title}</h1><div class="rows">${S.animals.map(a=>`<button data-look="${a.id}"><b>${a.name}</b> · ${t('place')[a.place]}${a.ill?` · <b style="color:var(--red)">${t('ill')}</b>`:''}<br>${rowWords(a)}${a.ill&&a.clues?`<br>${guessOf(a)?W.you(t('act')[guessOf(a)][0]+' '+W.name[guessOf(a)]):W.none}`:''}</button>`).join('')}</div><button class="main" data-close>${t('ok')}</button><button class="main" style="background:none;color:inherit" data-morning>${t('list').news}</button>`,listPage)
}
// ---------- Words around the picture ----------
function speak(x,big){$('say').textContent=x;$('say').className=big?'big':'';talk.at=performance.now()+(big?6500:0)}
function chatter(){ // a volunteer talks on their own, only about what everybody can see
    const C=t('chat'),out=[]
    for(const a of S.animals){
        const n=a.name,add=(k,w=1)=>{for(let i=0;i<w;i++)out.push(C[k](n))}
        if(V?.id!=null&&V.id!==a.id)continue
        add(a.place);if(a.place==='sea'||a.place==='beach')continue
        if(a.ill)(a.clues||[]).forEach(c=>add(c,2));else add('well')
        if(a.last_care?.day===S.day-1)add(a.last_care.kind==='hungry'?'fish':'care')
        if(a.place==='pool')add(a.bold?'bold':'shy')
        if(a.waiting)add('wait')
    }
    if(out.length)speak(out[(talk.n+=1+Math.floor(Math.random()*3))%out.length])
}
function hintWords(h){
    const H=t('hint'),a=h.target&&one(h.target),n=a?.name,A=k=>t('act')[k][1]
    if(h.why==='treat')return a.ill?H.treat(n,a.clues.map(c=>zh()?t('clue')[c][0]:t('clue')[c][0].toLowerCase()).join(zh()?'，':', '),A(h.action),a.clues.some(c=>FITS[h.action].includes(c))?t('what').name[h.action]:''):H.medicine(n)
    return h.why==='suspect'?H.suspect(n,a.test?.positive):h.why==='full'?H.full(n,t('place')[h.action]):h.why==='unknown'?H.unknown(n,h.action):h.why==='done'?H.done(S.day===S.days):a?H[h.why](n):H[h.why]
}
function price(k,a){const gear=a?.place==='iso'&&!S.geared&&['lepto','algae','hungry','test'].includes(k);return [S.cost[k]+(gear?S.cost.gear:0),gear]}
function draw(){
    if(!S)return
    document.documentElement.lang=zh()?'zh-CN':'en';document.title=document.querySelector('#home span').textContent=t('title')
    $('day').textContent=t('day',S.day,S.days);$('hours').innerHTML=`${t('hours')} <span class="pips" role="img" aria-label="${S.hours}/${S.hours_max}">${[...Array(S.hours_max)].map((_,i)=>`<i class="${i<S.hours?'':'off'}"></i>`).join('')}</span>`
    $('trust').textContent=t('trust',S.trust);soundSwitch();document.querySelector('[data-lang]').textContent=t('other')
    const h=S.hint,H=t('hint'),C=$('coach');C.className=hints&&h?'':'off'
    C.innerHTML=S.over?'':hints?`<p>💡 ${hintWords(h)}</p>${glow||V?.hand||V?.bye||h.action==='next'&&!V?'':`<button class="go" data-show>${H.show}</button>`}<button data-hints="off">${H.turnOff}</button>`:`<p>${H.off}</p><button data-hints="on">${H.turnOn}</button>`
    if(hints&&h?.action==='next'&&!V)glow='next'
    // one sea lion up close
    const a=V&&!V.pool?body():null;$('back').hidden=!V;$('back').textContent=V?.hand||V?.bye?'‹':t('back');$('back').setAttribute('aria-label',t('back'));$('who').hidden=!a||!!V.bye||!!V.hand;$('stage').className=V?.hand||V?.bye?'hands':'';shine=!V&&hints&&glow&&glow!=='next'?h?.target:null
    if(a)$('who').innerHTML=`<h2>${a.name}</h2>${a.ill?`<b>${t('ill')}</b>`:t('well')}${a.returned&&a.place==='beach'?`<br>${t('ret')}`:''}${a.place==='sea'?`<br>${t('home')}`:!a.clues?`<br>${t('unseen')}`:a.ill?a.clues.map(c=>`<br>${t('clue')[c][0]} <span class="muted">(${t('clue')[c][1]})</span>`).join(''):''}${a.waiting?`<br>🧪 ${t('wait')}`:a.test?`<br>🧪 ${t(a.test.positive?'pos':'neg')}${!a.fresh&&!a.test.positive?`<br>${t('swam')}`:''}`:''}${a.clues&&(a.ill||a.test?.positive)&&!S.over&&a.place!=='sea'?`<br><button data-what="${a.id}">${guessOf(a)?t('what').you(t('what').name[guessOf(a)]):t('what').none} ✎</button>`:''}`
    const btn=(k,data,[icon,label,info],on,cls='')=>`<button ${data} class="${cls} ${glow===k?'glow':''}" ${on?'':'disabled'}><span>${icon}</span>${label}${info?`<small>${info}</small>`:''}</button>`
    const act=k=>{const [icon,label,about]=t('act')[k],[n,gear]=price(k,a),mine=FITS[k]&&a.ill&&guessOf(a)===k,info=mine?t('what').mine:about;return btn(k,`data-act="${k}" title="${gear?t('gear'):''}"`,[icon,label,`${info?info+' · ':''}${t('h',n)}`],a.can.includes(k),mine?'mine':'')}
    const hose=()=>btn('hose','data-hose',t('hose'),true,V.hose?'on':''),clean=()=>btn('clean','data-clean',[...t('clean'),t('h',S.cost.clean)+(S.cleaned?' · '+t('cleaned',S.cleaned):'')],S.can_clean)
    let tray=''
    if(V?.hand||V?.bye)tray=''
    else if(V?.pool)tray=hose()+clean()
    else if(a){const show={beach:['admit'],exam:['pool','iso'],pool:['hungry','algae','lepto','test','iso','pen','release'],iso:['hungry','algae','lepto','test','pool','pen','release'],pen:['release','pool','iso'],sea:[]}[a.place];tray=(S.over?[]:show).map(act).join('')+(a.place==='exam'||a.place==='sea'?'':hose())}
    else tray=(S.over?'':btn('news','data-news',t('news'),true)+clean())+`<button class="next ${glow==='next'?'glow':''}" data-next>${S.over?t('results'):t(S.day===S.days?'last':'next')}</button>`
    $('tray').innerHTML=tray;cv.setAttribute('aria-label',a?a.name:t('title'))
}
function soundSwitch(){for(const b of document.querySelectorAll('[data-sound]')){b.textContent=soundOn?'🔊':'🔇';b.setAttribute('aria-label',t('sound'))}}
function look(i){glow=hints&&S.hint?.target===i?S.hint.action:null;openView(i);speak('');talk.at=performance.now()+1800;bark(one(i));draw()}
function closeView(){V=null;glow=null;speak('');talk.at=performance.now()+1200;draw()}
// ---------- Pages ----------
function page(html,again){const el=$('page');el.innerHTML=`<div><button class="swap" data-lang>${t('other')}</button><button class="swap" data-sound></button>${html}</div>`;page.again=again;el.oncancel=e=>e.preventDefault();soundSwitch();if(!el.open)el.showModal();el.scrollTop=0}
const closePage=()=>{page.again=null;$('page').close()}
function storyPage(saved){
    page(`<h1>${t('title')}</h1>${saved?'':t('story',S.day===1?S.animals.filter(a=>a.place!=='sea').length:3).map(p=>`<p>${p}</p>`).join('')}<p class="job">${t('job',S.days)}</p><ol class="steps">${t('steps').map(x=>`<li>${x}</li>`).join('')}</ol><button class="main" data-start="${saved?'carry':''}">${saved?S.over?t('results'):t('carry',S.day):t('start')}</button>${saved?`<button class="main" style="background:none;color:inherit" data-start="fresh">${t('fresh')}</button><a class="main" style="background:none;color:inherit" href="https://joehou329.github.io/city-vet/try/">${t('levels')}</a>`:''}`,()=>storyPage(saved))
}
const newsLine=n=>`<li>${t('ev')[n.what](name(n.id),n.what==='result'&&one(n.id).test?.positive)}</li>`
function newsPage(){const care=S.animals.filter(a=>a.last_care?.day===S.day-1&&a.place!=='sea'&&!(a.last_care.helped&&a.ill));page(`<h1>${t('morning',S.day)}</h1>${S.news.length?`<ul>${S.news.map(newsLine).join('')}</ul>`:`<p>${t('quietNight')}</p>`}${care.length?`<h3>${t('yesterday')}</h3><ul>${care.map(a=>`<li>${careWords(a,true)}</li>`).join('')}</ul>`:''}<button class="main" data-close>${t('ok')}</button>`,newsPage)}
function endPage(){
    const R=S.result,E=t('end'),res=S.news.filter(n=>n.what==='result'),truth=a=>{const T=a.truth;return `<li><b>${a.name}</b> ${E.cause[T.cause]}${zh()?'。':'.'}${guesses[a.id]&&!T.infected?guesses[a.id].ill===T.cause?t('right'):t('wrong',t('what').name[guesses[a.id].ill]):''}${T.hidden?E.hidden:''}${T.infected?E.infected(T.infected):''}${T.brought||T.infected?T.sheds?E.still:E.clear:''}${E.now(E.at[a.place])}</li>`}
    page(`${res.length?`<h3>${t('lastMorning')}</h3><ul>${res.map(newsLine).join('')}</ul>`:''}<h1>${R.won?E.won:S.over==='trust'?E.trust:E.lost}</h1><p>${R.won?E.wonInfo:S.over==='trust'?E.trustInfo:E.loose(names(R.loose),zh())}</p><div>${E.star.map((x,i)=>`<div><span class="stars">${R.stars[i]?'★':'☆'}</span> ${x}</div>`).join('')}</div>${R.treating.length?`<p class="job" style="margin-top:10px">${E.treating(names(R.treating),zh())}</p>`:''}<h3>${E.truth}</h3><ul>${S.animals.map(truth).join('')}</ul><h3>${E.real}</h3><ul>${E.simple.map(x=>`<li>${x}</li>`).join('')}</ul><p class="muted">${E.made}</p><button class="main" data-start="same">${t('again')}</button><button class="main" style="background:none;color:inherit" data-start="fresh">${t('fresh')}</button>`,endPage)
}
async function begin(seed){if(await play('new',undefined,{seed:seed??Math.floor(Math.random()*1e6)+1})){sessionStorage.removeItem(KEY('on'));guesses={};keep();V=null;glow=null;spots={};draw();storyPage()}}
// ---------- Buttons ----------
document.addEventListener('click',async e=>{
    const b=e.target.closest?.('button');if(!b)return
    const d=b.dataset
    if('sound' in d){soundOn=!soundOn;localStorage.setItem('sealion-sound'+HERE,soundOn?'on':'off');if(master)master.gain.value=soundOn?1:0;soundSwitch()}
    else if('lang' in d){lang=zh()?'en':'zh';localStorage.setItem(KEY('lang'),lang);if(V?.hand)tell();else speak('');draw();if($('page').open)page.again()}
    else if(!S||busy)return
    else if('hints' in d){hints=d.hints==='on';localStorage.setItem(KEY('hints'),d.hints);glow=null;draw()}
    else if('show' in d){const h=S.hint;if(V&&!V.pool&&V.id===h.target&&!V.hand)glow=h.action;else if(typeof h.target==='number')look(h.target);else{closeView();glow=h.action}draw()}
    else if(b.id==='home')storyPage(true) // the game waits behind "Continue"
    else if(b.id==='back')closeView()
    else if('start' in d){closePage();if(d.start==='fresh')return begin();if(d.start==='same')return begin(S.seed);sessionStorage.setItem(KEY('on'),'1');if(S.over)endPage();else if(!d.start)speak(t('chat').beach(S.animals[0].name))}
    else if('close' in d)closePage()
    else if('news' in d)listPage()
    else if('morning' in d)newsPage()
    else if(d.look){closePage();look(+d.look)}
    else if(d.what)whatPage(+d.what,guessOf(one(+d.what))&&!$('page').open)
    else if(d.ill){const a=body();guesses[a.id]={ill:d.ill,clues:a.clues+''};keep();whatPage(a.id,true);draw()}
    else if(d.go){closePage();const a=body();if(await send(d.go,a.id)){closeView();hear('splash');draw()}}
    else if('hose' in d){V.hose=!V.hose;speak(V.hose?t('do').hose:'',V.hose);draw()}
    else if('clean' in d){if(await send('clean')){hear('splash');glow=null;if(!V)openView('pool');V.cleaned=performance.now();speak(t('water'),true);draw()}}
    else if(d.act){
        const k=d.act,a=body();glow=null
        if(STEPS[k]){startHand(k);draw();return}
        if(await send(k,a.id)){if(k==='admit'){hear('throw');openView(a.id);whatPage(a.id)}else{closeView();hear('splash')}draw()}
    }
    else if('next' in d){
        if(S.over)return endPage()
        if(S.homeless.length){speak(t('homeless',names(S.homeless)),true);shine=S.homeless[0];return}
        b.disabled=true;if(await send('next')){glow=null;speak('');draw();if(S.over){hear(S.result.won?'won':'lost');endPage()}else{hear('dawn');newsPage()}}
    }
})
const at=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
cv.addEventListener('pointerdown',e=>{
    if(!S)return;const [x,y]=at(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}
    if(V)return handDown(x,y)
    const W=cv.clientWidth,H=cv.clientHeight,k=mapSize(W,H),best=S.animals.map(a=>[Math.hypot(x-spots[a.id].x,(y-spots[a.id].y+k*34)*1.1),a.id]).sort((a,b)=>a[0]-b[0])[0]
    if(best[0]<Math.max(34,k*74))return look(best[1])
    const [px,py,pw,ph]=zone('pool',W,H);if(x>px&&y>py&&x<px+pw&&y<py+ph){openView('pool');speak(S.animals.some(a=>a.place==='pool')?t('do').hose:'');V.hose=true;draw()}
})
cv.addEventListener('pointermove',e=>handMove(...at(e)))
for(const k of ['pointerup','pointercancel'])cv.addEventListener(k,handUp)
// ---------- The map moves too ----------
function walkAll(now,dt){
    const W=cv.clientWidth,H=cv.clientHeight,k=mapSize(W,H),seen={}
    for(const a of S.animals){
        const [x,y,w,h]=zone(a.place,W,H),i=seen[a.place]=(seen[a.place]??-1)+1,n=S.animals.filter(b=>b.place===a.place).length,f=clamp(W/60,11,17)
        const wide=a.place==='pool'||a.place==='sea'||w>h*1.5&&a.place!=='beach',cols=n<2?1:wide?n:Math.max(1,Math.min(2,Math.floor(w/(k*115)))),rows=Math.ceil(n/cols),pad=k*62
        const top=y+f*2.4+k*88,low=y+h-f*1.5
        let tx=x+pad+(w-pad*2)*(cols<2?.5:(i%cols+.5)/cols),ty=n===1||rows<2?mix(Math.min(top,low),low,.75):mix(Math.min(top,low),low,Math.floor(i/cols)/(rows-1))
        const p=spots[a.id]??={x:tx,y:ty,face:i%2?-1:1,walk:0,off:0,next:0,bark:0}
        if(now>p.next){p.next=now+2500+Math.random()*5000;p.off=(Math.random()-.5)*(a.place==='pool'?w*.3:k*60);if(!V&&Math.random()<.16&&!$('page').open){p.bark=now+650;hear('bark',a)}}
        if(a.place==='exam')p.off=0
        if(a.place==='sea')ty=y+h*.78
        if(a.place==='exam')ty=y+h*.74
        tx=clamp(tx+p.off,x+pad*.9,x+w-pad*.9)
        const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy),go=Math.min(d,dt*(d>w*.6?.34:.045)*Math.max(.6,k*1.6));p.still=d<w*.45
        if(d>2){p.x+=dx/d*go;p.y+=dy/d*go;p.walk+=dt/110;if(Math.abs(dx)>3)p.face=Math.sign(dx)}else p.walk*=.8
    }
}
let before=0,usedAt=0 // a phone stays cool: fewer pictures when nobody touches anything, almost none behind a page
for(const k of ['pointerdown','pointermove','keydown'])addEventListener(k,()=>usedAt=performance.now(),{capture:true,passive:true})
function frame(now){
    requestAnimationFrame(frame);if(!S||now-before<($('page').open?480:V?.hand||V?.bye||now-usedAt<1500?0:30))return
    const r=Math.min(2,devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight,dt=Math.min(50,now-before),g=cv.getContext('2d');before=now
    if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r);spots={}}
    g.setTransform(r,0,0,r,0,0);walkAll(now,dt)
    if(V)moveAll(now,dt)
    if(V)drawView(g,now);else drawMap(g,W,H,now)
    if(!$('page').open&&!V?.hand&&!V?.bye&&!V?.hose&&!S.over&&now>talk.at+5200)chatter(),talk.at=now
}
;(async()=>{
    const q=new URLSearchParams(location.search).get('seed')
    if(oldId&&sessionStorage.getItem(KEY('on'))&&await play('look')&&(q===null||S.seed===+q)){draw();storyPage(true)}
    else if($('error').hidden)await begin(q===null?undefined:+q)
    requestAnimationFrame(frame)
})()
