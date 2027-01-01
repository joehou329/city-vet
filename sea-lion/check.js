// Website only. Old-style JavaScript on purpose: it must run in browsers that cannot run the game.
(function () {
    var ok = false, asked = false
    try {
        new Function('let a; a ??= 1; return a?.b') // words the page's own script uses
        var url = URL.createObjectURL(new Blob([''], {type: 'text/javascript'}))
        new Worker(url, {get type() { asked = true; return 'module' }}).terminate() // does it know module workers?
        ok = asked && typeof WebAssembly === 'object' && typeof WebAssembly.instantiateStreaming === 'function'
    } catch (e) {}
    if (ok) return
    window.tooOld = true
    var box = document.createElement('div'), zh = false
    try { zh = localStorage.getItem('sealion-lang ' + location.pathname) === 'zh' } catch (e) {}
    box.setAttribute('role', 'alert')
    box.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:10;padding:30vh 24px 0;text-align:center;background:#232c4a;color:#fff;font-size:20px'
    box.textContent = zh ? '这个浏览器太旧，玩不了这个游戏。请更新浏览器，或换一台设备打开。'
        : 'This browser is too old for the game. Please update it, or open this page on another device.'
    document.body.appendChild(box)
})()
