"""Local web server for the city vet game. By default it only listens on this computer."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
import json
import os

from sim.game import City

PORT = int(os.environ.get('PORT', 8768))
HOST = os.environ.get('HOST', '127.0.0.1')  # HOST=0.0.0.0 also lets phones on the same Wi-Fi in
WEB = Path(__file__).with_name('web')
PAGES = {'/': ('index.html', 'text/html'), '/text.js': ('text.js', 'text/javascript'),
         '/art.js': ('art.js', 'text/javascript'), '/visit.js': ('visit.js', 'text/javascript')}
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
            options = {'level': data['level']} if 'level' in data else {}
            games[key] = City(seed, **options)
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
        page = PAGES.get(self.path.split('?')[0])
        if not page:
            return self.send_error(404)
        self.send((WEB / page[0]).read_bytes(), page[1])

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
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
