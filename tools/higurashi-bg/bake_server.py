"""Serves bake.html and writes the baked background it POSTs to /save.
Run from the repo root:  python3 tools/higurashi-bg/bake_server.py
then open http://localhost:5057/ in Chrome."""
import http.server, os, pathlib

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'public' / 'assets' / 'hinamizawa.jpg'

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(HERE), **k)

    def do_GET(self):
        if self.path == '/':
            self.path = '/bake.html'
        super().do_GET()

    def do_POST(self):
        if self.path != '/save':
            self.send_error(404); return
        data = self.rfile.read(int(self.headers['Content-Length']))
        if not data.startswith(b'\xff\xd8'):
            self.send_error(400, 'not a JPEG'); return
        OUT.write_bytes(data)
        print(f'wrote {OUT} ({len(data) // 1024} KB)')
        self.send_response(204); self.end_headers()

http.server.ThreadingHTTPServer(('127.0.0.1', 5057), Handler).serve_forever()
