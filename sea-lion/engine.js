// Website only: answers the page's /play requests from Mesa in worker.js instead of from serve.py.
if (!window.tooOld) {
    const version = new URL(document.currentScript.src).search // set by build.py
    const words = {
        en: {load: ['Loading the simulation…', 'Loading Mesa…', 'Starting the game…'],
             info: 'The first visit downloads 14 MB. That can take one or two minutes on a slow connection.',
             fail: 'The game could not load. Check your internet connection, then try again.', again: 'Try again'},
        zh: {load: ['正在下载模拟程序……', '正在下载 Mesa……', '正在开始游戏……'],
             info: '第一次打开要下载 14 MB，网络慢时可能要等一两分钟。',
             fail: '游戏没有加载成功。请检查网络，再试一次。', again: '再试一次'},
    }
    const ALL = 20400000 // bytes once unpacked, measured. Only for the progress bar
    const QUIET = 45  // seconds without any progress before the page offers to try again
    const say = () => words[localStorage.getItem('sealion-lang ' + location.pathname) || 'en']
    for (const l in words) TEXT[l].offline = words[l].fail

    const box = document.createElement('div')
    box.setAttribute('role', 'status')
    box.style.cssText = 'position:fixed;inset:0;z-index:9;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;text-align:center;background:#232c4a;color:#fff;font-size:20px'
    box.innerHTML = '<b></b><progress max="1" value="0" style="width:min(320px,80vw);height:16px;accent-color:#ffcf5c"></progress><span style="font-size:16px"></span><button hidden style="min-height:44px;padding:0 20px;color:#232c4a;background:#ffcf5c;border:0;border-radius:8px;font-weight:700"></button>'
    const [head, bar, info, again] = box.children
    again.onclick = () => location.reload()
    let quiet, at
    const show = step => {
        if (step !== undefined) head.textContent = say().load[at = step]
        else if (bar.hidden) head.textContent = say().load[at]
        info.textContent = say().info
        bar.hidden = false
        again.hidden = true
        bar.setAttribute('aria-label', head.textContent)
        clearTimeout(quiet)
        quiet = setTimeout(stuck, QUIET * 1000) // it may still go on by itself
    }
    document.body.append(box)

    const worker = new Worker('worker.js' + version, {type: 'module'}), waiting = {}
    let n = 0, ready = false
    // A phone may drop the page while it is in the background. The same steps give the same game again.
    const saved = 'sealion-steps ' + location.pathname // a trial copy in another folder keeps its own game
    let steps = JSON.parse(sessionStorage.getItem(saved) || '[]')
    const stuck = () => {
        head.textContent = say().fail
        info.textContent = ''
        bar.hidden = true
        again.textContent = say().again
        again.hidden = false
    }
    const fail = () => {
        clearTimeout(quiet)
        stuck()
        document.body.append(box)
        for (const k in waiting) waiting[k].reject(Error('engine'))
    }
    worker.onerror = fail
    worker.onmessage = ({data}) => {
        if (data.bytes) {
            bar.value = Math.min(.99, data.bytes / ALL)
            return ready || show()
        }
        if (data.step) return show(data.step)
        const {resolve} = waiting[data.n]
        if (data.error) return fail()
        delete waiting[data.n]
        ready = true
        clearTimeout(quiet)
        box.remove()
        resolve({ok: data.text !== null, status: data.text === null ? 400 : 200, json: async () => JSON.parse(data.text)})
    }
    show(0)
    window.engine = async (url, {body}) => {
        const {action} = JSON.parse(body)
        const reply = await new Promise((resolve, reject) => {
            waiting[++n] = {resolve, reject}
            worker.postMessage({n, text: body, before: ready ? [] : action === 'new' ? [] : steps})
        })
        if (reply.ok && action !== 'look') {
            steps = action === 'new' ? [body] : [...steps, body]
            sessionStorage.setItem(saved, JSON.stringify(steps))
        }
        return reply
    }
}
