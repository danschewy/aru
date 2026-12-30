"""Loopback reader for the live edition. Only files in the website can be served."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
import re
import sys
import threading
from urllib.parse import parse_qs, unquote, urlsplit

from refresh import OUTPUT, ROOT, public_files, refresh, regular


def byte_range(header, length):
    """Single byte ranges suffice for seeking in both Safari and Chromium."""
    match = re.fullmatch(r'bytes=(\d*)-(\d*)', header)
    if not match:
        raise ValueError
    start, end = match.groups()
    if not start:
        first, last = max(0, length - int(end)), length - 1
    else:
        first, last = int(start), min(int(end), length - 1) if end else length - 1
    if first > last:
        raise ValueError
    return first, last


class Edition(ThreadingHTTPServer):
    def __init__(self, port):
        self.lock = threading.Lock()
        self.rescan()
        super().__init__(('127.0.0.1', port), Reader)

    def rescan(self):
        with self.lock:
            data = refresh()
            self.files = public_files(data)
            self.revision = data['revision']


class Reader(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        port = self.server.server_port
        if self.headers.get('Host') not in (f'127.0.0.1:{port}', f'localhost:{port}'):
            return self.send_error(403)
        url = urlsplit(self.path)
        name = unquote(url.path).removeprefix('/') or 'index.html'
        if name in ('site/catalog.js', 'site/version.json'):
            try:
                self.server.rescan()
            except Exception as error:
                # The editor may be mid-save. Keep the existing page and try next minute.
                print(f'Could not refresh the collection. {error}', file=sys.stderr)
                if name == 'site/version.json' or 'since' in parse_qs(url.query) or not OUTPUT.exists():
                    return self.send_error(503)
            if parse_qs(url.query).get('since') == [self.server.revision]:
                self.send_response(200)
                self.send_header('Content-Type', 'text/javascript')
                self.send_header('Cache-Control', 'no-store')
                self.send_header('Content-Length', '0')
                self.end_headers()
                return
        if name not in self.server.files or not regular(name):
            return self.send_error(404)

        path = ROOT / name
        with path.open('rb') as source:
            size = source.seek(0, 2)
            bounds = self.headers.get('Range')
            try:
                a, b = byte_range(bounds, size) if bounds else (0, size - 1)
            except ValueError:
                self.send_response(416)
                self.send_header('Content-Range', f'bytes */{size}')
                self.end_headers()
                return
            self.send_response(206 if bounds else 200)
            if bounds:
                self.send_header('Content-Range', f'bytes {a}-{b}/{size}')
            kind = mimetypes.guess_type(name)[0] or 'application/octet-stream'
            self.send_header('Content-Type', kind)
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
            self.send_header('Content-Length', str(b - a + 1))
            self.end_headers()
            if self.command == 'HEAD':
                return
            source.seek(a)
            try:
                while a <= b:
                    chunk = source.read(min(128 * 1024, b - a + 1))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    a += len(chunk)
            except (ConnectionResetError, BrokenPipeError):
                pass


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--port', type=int, default=4178)
    with Edition(args.parse_args().port) as server:
        print(f'Aru is at http://127.0.0.1:{server.server_port}/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
