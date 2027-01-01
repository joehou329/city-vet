// ---------- The 7-day game: look at the dogs, listen, choose whom to visit, then decide: play, swab or stay home ----------
// The rules are in Mesa (sim/week.py). Mesa sends places: false for this game. This file has its pictures and words on the page.
const week=()=>S?.places===false
const looked=new Set // exams the player has done by hand. Mesa sends the exam with the visit, and the page waits with the result
const early=d=>!isPos(d)&&!!d.early?.length&&d.tests.at(-1)?.[0]===d.early.at(-1) // the last swab came too early to be sure
const ailing=d=>!!d.unsure?.includes(d.tests.at(-1)[0]) // it coughed when the swab was taken: then "too early" is the wrong word
const notSure=d=>t('week')[ailing(d)?'unsure':'early']
const ICONS={out:'🦠',coughs:'💨',ready:'🧪',paws:'🐾',sleepy:'💤',picky:'🥣',misses:'💛',door:'🚪',cuddly:'🤗'}
const calling=()=>week()&&S.calls||[],callIcon=([i,why])=>ICONS[why==='low'||why==='door'?dog(i).mood:why]
const waiting_=()=>calling().filter(([i])=>!dog(i).visited)
const callText=([i,why])=>{const W=t('week');return (why==='low'||why==='door'?W.mood[dog(i).mood]:W.call[why])(dog(i).name)}
function callList(){ // the dogs that call this morning, in words
    const list=waiting_();return list.length?`<h3>${t('week').calls}</h3><ul class="calls">${list.map(x=>`<li><button data-dog="${x[0]}"><span aria-hidden="true">${callIcon(x)}</span>${callText(x)}</button></li>`).join('')}</ul>`:''
}
const paws=d=>d.paws?'🐾'.repeat(d.paws):''
function weekCard(d){ // a tap on a dog opens this card. The hour is used only by its button
    const W=t('week'),can=d.can,b=(k,name,info,n)=>`<button class="go" data-act="${k}">${name} <span class="cost">${n?'<i></i>'+t('cost',n):t('free')}</span><small>${info}</small></button>`
    return `<p class="mood">${d.cough===null?W.mood[d.mood](d.name):W.call.coughs(d.name)}</p>${d.paws?`<p class="mood">${paws(d)} <small>${W.paws}</small></p>`:''}${early(d)?`<p class="muted">${ailing(d)?W.notFound:W.tooEarly}</p>`:''}<div class="acts">${'play' in can&&!d.visited?b('play',W.open,W.openInfo,0):''}${'visit' in can?b('visit',W.visit,W.visitInfo,1):S.over||d.visited?'':`<p class="muted">${W.noHours}</p>`}</div>${did&&did.at===d.id?result():''}`
}
function weekTray(d,tool){ // after the visit: examine it, then choose
    const W=t('week'),T=t('visit'),pos=isPos(d),seen=examined(d),quiz=asking(d),home=d.until!==null,out=d.choice==='play'&&!home
    // The shot is an extra among the hand tools: beside the thermometer, and in the place of the exam once that is done
    return (seen&&!quiz&&'vaccinate' in d.can?tool('vaccinate',T.shotName(false),S.cost.vaccinate):tool('exam',T.exam(seen,quiz),0,seen&&!quiz))+tool('play',W.play,0,!('play' in d.can),'',out)+tool('test',!pos&&!d.waiting&&d.certain?W.sure:T.test(pos,d.waiting),S.cost.test,!('test' in d.can))+tool('home',home?W.atHome:W.home,0,!('home' in d.can),!home&&!pos&&d.cough===null?`<span class="loss">${W.homeCost}</span>`:'',home)
}
function weekStep(){ // during a visit: examine first, then choose. [words, what to point at]
    const d=visiting&&!V?.mode&&!S.over?dog(chosen):null,W=t('week');if(!d?.visited)return null
    if(!examined(d))return [W.coach.exam(d.name),'#file [data-act=exam]']
    if(S.hint?.target===d.id||d.choice_today||d.waiting||!('play' in d.can)&&!('home' in d.can))return null
    return [W.coach.decide(d.name),null]
}
function weekAdvice(h){
    const W=t('week');if(h.action==='next'){const n=S.dogs.filter(d=>d.waiting).length;return W.why[h.why]()+(n?' '+W.results(n):'')}
    const n=dog(h.target).name,tired=h.why==='well'&&['sleepy','picky'].includes(dog(h.target).mood);return `${W.why[tired?'tired':h.why==='mood'?dog(h.target).mood:h.why]?.(n)||''} ${W.do[h.action](n)}`
}
function weekAim(h){
    const n=dog(h.target).name;return chosen===h.target?[`#file [data-act=${h.action}]`,t('week').tip[h.action](n)]:[`#board [data-dog="${h.target}"]`,t('tip').dog(n)]
}
const reminded=new Set // dogs the player left without a choice: said once a day
function remind(here){ // here: beside the dog, not on the map. true when it says something
    const d=week()&&!S.over&&visiting&&V?.mode!=='morning'&&chosen!==null?dog(chosen):null,key=d&&d.id+'/'+S.day
    if(!d?.visited||d.until!==null||d.choice_today||d.waiting||!('home' in d.can)||reminded.has(key))return false
    const text=t('week')[isPos(d)?'stillOut':'undecided'](d.name);reminded.add(key);here?visitSay(text):setTimeout(()=>say(text),400);return true
}
const BY_MAIL=['found','cleared','early','unsure'] // these are told after the envelopes are open
function effectText(e){ // what yesterday's choice did
    return t('week').effect[e.what](dog(e.dog).name,e.mates.map(i=>dog(i).name).join(t('story').and))
}
function envelope(i,seen){ // one result in the morning
    const W=t('week'),T=t('dawn'),o=dog(i),bad=o.tests.at(-1)[1],soon=!bad&&early(o)
    if(!seen)return `<button data-dawn="${i}"><i>✉️</i><b>${o.name}</b></button>`
    if(week()&&o.cleared&&o.until!==null)return `<button class="good" data-free="${i}"><i>🚪</i><b>${o.name}</b>${W.open}</button>`
    return `<button class="${bad?'bad':soon?'':'good'}" disabled><i>${bad?'🦠':soon?'⏳':'✅'}</i><b>${o.name}</b>${bad?T.bad:soon?notSure(o):T.good}</button>`
}
function weekEnd(T){ // the only place that knows how the game ends
    const W=t('week').end,s=T.stars,star=(on,x)=>`<li><span class="stars">${on?'★':'☆'}</span> ${x}</li>`
    const told=c=>{
        const n=dog(c.dog).name,bad=(c.what==='play')===c.infected
        return `<li><span>${c.what==='play'?'🎾':'🏠'}</span><div><b>${W[c.what](c.day,n)}</b> ${paws(c)}<br>${W.truth[c.what][c.infected?'ill':'well'](n,c.passed)}${bad&&c.fair?` <i>${W.fair[c.what]}</i>`:''}</div></li>`
    }
    const out=(T.out||[]).map(dog),named=l=>{const n=l.slice(0,3).map(d=>d.name),c=lang==='zh'?'、':', ';return l.length>3?n.join(c)+W.more(l.length-3):n.length>1?n.slice(0,-1).join(c)+t('story').and+n.at(-1):n[0]}
    const kind=[out.filter(isPos),out.filter(d=>!isPos(d)&&!d.choice&&d.exam),out.filter(d=>!isPos(d)&&d.choice),out.filter(d=>!isPos(d)&&!d.choice&&!d.exam)],k=kind.findIndex(l=>l.length) // why the game was lost: found but let out, no choice, sent to play, or never visited
    const plain=k>1&&kind[k].every(d=>d.cough===null&&!d.paws&&!['sleepy','picky'].includes(d.mood)),why=k<0?'':W.why[k](named(kind[k]))+(plain?W.luck:k>1&&kind[k].some(d=>d.paws)?W.prints:k===2?W.fine:'') // plain: nothing could be seen
    return `<h2>${W.over[S.over]()}</h2>${S.over==='time'&&out.length?`<p>${W.out(named(out))}</p>`:S.over==='trust'?`<p>${W.tried}</p>`:''}<ul class="won">${star(s.won,W.won)}${star(s.few,W.few(T.new))}${star(s.happy,W.happy(T.happy))}</ul>${T.choices.length?`<h3>${W.choices}</h3><ul class="told">${T.choices.map(told).join('')}</ul>`:''}<div class="review"><div><h3>${t('nothing')}</h3><p>${W.compare(T.new,T.nothing.toFixed(1))}</p></div><div><h3>${t('review').next}</h3><p>${S.over==='time'&&why?why:W.next[S.over==='trust'?'trust':!s.won?'win':!s.few?'few':!s.happy?'happy':'more']}</p></div></div>${S.badges?.length?`<h3>${t('myBadges')}</h3>${badgeList(false)}`:''}<p>${W.first(dog(T.zero).name)}</p><h3>${t('tree')}</h3>${treeWords(T)}${tree(T)}<p class="muted">${W.real}</p>`
}
