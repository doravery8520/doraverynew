"""웹 버전을 내 PC에서 미리 보는 서버 (Vercel 없이)

실행: python dev_server.py  →  http://127.0.0.1:8000
"""
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler

from api.analyze import handler as ApiHandler

ROOT = os.path.dirname(os.path.abspath(__file__))


class DevHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        if self.path.startswith("/api/analyze"):
            return ApiHandler.do_GET(self)
        if self.path.split("?")[0] not in ("/", "/index.html"):
            return self.send_error(404)
        return super().do_GET()

    # ApiHandler.do_GET 가 쓰는 메서드들을 빌려 옴
    _send = ApiHandler._send
    _error = ApiHandler._error


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"http://127.0.0.1:{port}")
    HTTPServer(("127.0.0.1", port), DevHandler).serve_forever()
