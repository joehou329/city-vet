// Runs the Python game, with the real Mesa, inside the browser. No server is needed.
const CDN = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/'
let answer, bytes = 0

// Count what arrives, so that the page can show progress and notice when a download stops
const get0 = self.fetch
self.fetch = async (...a) => {
    const r = await get0(...a)
    if (!r.body) return r
    const count = new TransformStream({transform(part, out) {
        postMessage({bytes: bytes += part.length})
        out.enqueue(part)
    }})
    return new Response(r.body.pipeThrough(count), {status: r.status, statusText: r.statusText, headers: r.headers})
}

const boot = (async () => {
    const {loadPyodide} = await import(CDN + 'pyodide.mjs')
    const py = await loadPyodide({indexURL: CDN})
    postMessage({step: 1})
    const files = ['serve.py', 'sim/game.py', 'sim/hint.py', 'sim/week.py']
    const get = async name => {
        const r = await fetch(name + self.location.search)
        if (!r.ok) throw Error(name)
        return r
    }
    const [mesa, ...code] = await Promise.all([
        get('mesa.zip').then(r => r.arrayBuffer()), ...files.map(f => get(f).then(r => r.text())),
        py.loadPackage(['numpy', 'pandas', 'tqdm'])])
    postMessage({step: 2})
    py.unpackArchive(mesa, 'zip')
    py.FS.mkdirTree('sim')
    files.forEach((f, i) => py.FS.writeFile(f, code[i]))
    answer = py.runPython(`
import json, sys, types
sys.path.insert(0, '')
# Mesa loads scipy for its grids and spaces. The game uses neither, and scipy is half of the download.
for name, part in (('scipy', None), ('scipy.spatial', 'KDTree'), ('scipy.spatial.distance', 'cdist')):
    sys.modules[name] = types.ModuleType(name)
    if part:
        setattr(sys.modules[name], part, None)
from serve import answer
def reply(text):
    try:
        return json.dumps(answer(json.loads(text)), separators=(',', ':'))
    except (ValueError, TypeError, KeyError):
        return None
reply`)
})()

onmessage = async ({data: {n, text, before}}) => {
    try {
        await boot
        for (const old of before || []) answer(old)
        postMessage({n, text: answer(text)})
    } catch (e) {
        postMessage({n, error: String(e)})
    }
}
