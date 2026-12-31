// Website only: answers the page's /play requests from Mesa in worker.js instead of from serve.py.
{
    const version = new URL(document.currentScript.src).search // set by build.py
    const words = {
        en: {load: ['Loading the simulation…', 'Loading Mesa…', 'Starting the game…'],
             info: 'The first time can take a minute on a phone. After that it is quicker.',
             fail: 'The game could not load. Check your internet connection, then reload this page.'},
        zh: {load: ['正在下载模拟程序……', '正在下载 Mesa……', '正在开始游戏……'],
             info: '手机第一次打开可能要等一分钟，之后会快一些。',
             fail: '游戏没有加载成功。请检查网络，再刷新这个页面。'},
    }
    const say = () => words[localStorage.getItem('cityvet-lang') || 'en']
    for (const l in words) TEXT[l].error = words[l].fail

    const box = document.createElement('div')
    box.setAttribute('role', 'status')
    box.style.cssText = 'position:fixed;inset:0;z-index:9;display:grid;place-content:center;gap:12px;padding:24px;text-align:center;background:#232c4a;color:#fff;font-size:20px'
    const show = (head, info = '') => {
        box.innerHTML = '<b></b><span style="font-size:16px"></span>'
        box.firstChild.textContent = head
        box.lastChild.textContent = info
    }
    show(say().load[0], say().info)
    document.body.append(box)

    const worker = new Worker('worker.js' + version, {type: 'module'}), waiting = {}
    let n = 0, ready = false
    // A phone may drop the page while it is in the background. The same steps give the same game again.
    const saved = 'cityvet-steps'
    let steps = JSON.parse(sessionStorage.getItem(saved) || '[]')
    const fail = () => {
        show(say().fail)
        document.body.append(box)
        for (const k in waiting) waiting[k].reject(Error('engine'))
    }
    worker.onerror = fail
    worker.onmessage = ({data}) => {
        if (data.step) return show(say().load[data.step], say().info)
        const {resolve} = waiting[data.n]
        if (data.error) return fail()
        delete waiting[data.n]
        ready = true
        box.remove()
        resolve({ok: data.text !== null, status: data.text === null ? 400 : 200, json: async () => JSON.parse(data.text)})
    }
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
