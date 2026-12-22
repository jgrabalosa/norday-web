#!/usr/bin/env python3
"""Sirve la web en local como lo hará Caddy: direcciones sin .html y con la CSP estricta.

    python3 tools/servir.py [puerto]        (8000 si no se dice)

Equivale a `try_files {path} {path}.html`; lo que no existe responde 404 con 404.html. Python 3, sin
dependencias. Solo escucha en este ordenador.
"""
import gzip
import http.server
import os
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSP = ("default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://static.cloudflareinsights.com; "
       "style-src 'self'; font-src 'self'; img-src 'self' data: blob:; media-src 'self'; "
       "connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; "
       "form-action 'self'; frame-ancestors 'none'")
SE_COMPRIME = (".html", ".css", ".js", ".svg", ".xml", ".txt", ".wasm")


class Servidor(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".webp": "image/webp", ".woff2": "font/woff2", ".wasm": "application/wasm"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=RAIZ, **k)

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        ruta = self.translate_path(self.path)
        codigo = 200
        if os.path.isdir(ruta):
            ruta = os.path.join(ruta, "index.html")
        if not os.path.isfile(ruta):
            ruta += ".html"
        if not os.path.isfile(ruta):
            codigo, ruta = 404, os.path.join(RAIZ, "404.html")
        with open(ruta, "rb") as f:
            cuerpo = f.read()
        self.send_response(codigo)
        self.send_header("Content-Type", self.guess_type(ruta))
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Cache-Control", "no-cache")
        if ruta.endswith(SE_COMPRIME) and "gzip" in self.headers.get("Accept-Encoding", ""):
            cuerpo = gzip.compress(cuerpo, 6)
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(cuerpo)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"http://localhost:{puerto}/")
    http.server.ThreadingHTTPServer(("127.0.0.1", puerto), Servidor).serve_forever()
