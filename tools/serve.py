"""Local server for the dream home. Also saves stills that the page renders."""
import http.server, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_POST(self):
        m = re.fullmatch(r'/save/([a-z]+)\.png', self.path)
        size = int(self.headers.get('Content-Length', 0))
        if not m or size > 40_000_000 or self.headers.get('Origin') != 'http://localhost:8770':
            return self.send_error(400)
        with open(os.path.join(ROOT, 'stills', m[1] + '.png'), 'wb') as f:
            f.write(self.rfile.read(size))
        self.send_response(204); self.end_headers()

http.server.ThreadingHTTPServer.request_queue_size = 64
http.server.ThreadingHTTPServer(('127.0.0.1', 8770), Handler).serve_forever()
