"""Shared by the passes: build the site, serve it the way a host would, open a browser on it."""
import os
import functools
import gzip
import http.server
import json
import pathlib
import subprocess
import sys
import threading

REPO = pathlib.Path(__file__).resolve().parents[1]
SITE = REPO / 'site'
DIST = SITE / 'dist'
RESULTS = pathlib.Path(__file__).resolve().parent / 'results'
# What a host compresses on the way out. Cloudflare's list has these and leaves out plain bytes
# (application/octet-stream), which is why the bundle's .bin files are packed by the pipeline instead.
COMPRESSED_BY_A_HOST = {'.html', '.js', '.css', '.json', '.svg'}
SOFTWARE = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']        # Chromium draws without a graphics chip


def build_site():
    """Build the site into site/dist. With --built among the arguments, use the build that is there."""
    if '--built' not in sys.argv[1:]:
        done = subprocess.run(['npm', 'run', 'build'], cwd=SITE, capture_output=True, text=True)
        if done.returncode:
            raise SystemExit('the site did not build:\n' + (done.stderr or done.stdout)[-600:])
    if not any(DIST.glob('data/*/manifest.json')):        # the build names the folder after the bundle's contents
        raise SystemExit('the built site has no data bundle: site/public/data/v1 should hold it (python3 pipeline/build.py makes it)')


class Host(http.server.SimpleHTTPRequestHandler):
    """Serves the built site, compressing text as a host would, and notes what each reply weighed."""
    sent = None                                    # filled in by serve(): a list of (path, bytes on the wire)
    protocol_version = 'HTTP/1.1'

    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass                                   # the page moved on before the reply was read

    def do_GET(self):
        asked = self.path.split('?')[0].split('#')[0]
        # A link copied from Share: the host's script answers it with the site's page (site/host/worker.js).
        # This server has no script, so it hands over the page as it is, which is all a pass here needs of it.
        path = pathlib.Path(self.translate_path('/index.html' if asked == '/at' else asked))
        if path.is_dir():
            path = path / 'index.html'
        if not path.is_file():
            self.send_error(404)
            return
        try:
            body = path.read_bytes()
        except OSError:
            self.send_error(404)
            return
        packed = path.suffix in COMPRESSED_BY_A_HOST and 'gzip' in self.headers.get('Accept-Encoding', '')
        if packed:
            body = gzip.compress(body, 6)
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(str(path)))
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        if packed:
            self.send_header('Content-Encoding', 'gzip')
        self.sent.append((os.path.relpath(path, self.directory), len(body)))        # under the folder being served, whichever it is
        try:
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass                                   # the page moved on before the reply was read


def serve(folder=DIST):
    log = []
    handler = functools.partial(type('Logged', (Host,), {'sent': log}), directory=str(folder))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_address[1]}/', log


def ready(page, timeout=90000):
    page.wait_for_function("document.getElementById('app').dataset.state !== 'loading'", timeout=timeout)


def write_json(path, obj):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=1) + '\n')
