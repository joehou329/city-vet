"""Local web server for the sea lion hospital. It only listens on this computer."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
import json
import os

from sim.game import Hospital

PORT = int(os.environ.get('PORT', 8769))
WEB = Path(__file__).with_name('web')
KINDS = {'.html': 'text/html', '.js': 'text/javascript'}
games = {}
lock = Lock()


def answer(data):
    """Carry out one request from the page and return the state. The website calls this too, without a server."""
    key, action = str(data['id']), data['action']
    with lock:
        if action == 'new':
            seed = data['seed']
            if type(seed) is not int or not 0 <= seed <= 4294967295:
                raise ValueError('seed')
            if key not in games and len(games) >= 12:
                games.pop(next(iter(games)))
            games[key] = Hospital(seed)
        elif action == 'next':
            games[key].step()
        elif action != 'look':
            games[key].act(action, data.get('target'))
        return games[key].state()


class Handler(BaseHTTPRequestHandler):
    def send(self, data, kind):
        self.send_response(200)
        self.send_header('Content-Type', kind + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        name = self.path.split('?')[0].lstrip('/') or 'index.html'
        if name not in {f.name for f in WEB.iterdir() if f.suffix in KINDS}:
            return self.send_error(404)
        self.send((WEB / name).read_bytes(), KINDS[Path(name).suffix])

    def do_POST(self):
        if self.path != '/play' or self.headers.get('Content-Type') != 'application/json':
            return self.send_error(400)
        try:
            state = answer(json.loads(self.rfile.read(min(2048, int(self.headers['Content-Length'])))))
        except (ValueError, TypeError, KeyError):
            return self.send_error(400)
        self.send(json.dumps(state, separators=(',', ':')).encode(), 'application/json')

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
