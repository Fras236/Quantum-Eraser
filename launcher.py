"""
launcher.py - starts the Quantum Eraser WebTool as a desktop app.

1. Starts the Flask server on a free local port in a background thread.
2. Opens it in a native window with pywebview.
3. If pywebview is missing or can't start (e.g. no GUI backend on Linux),
   it falls back to your normal web browser instead.

Usage:
    python launcher.py            # desktop window
    python launcher.py --browser  # force normal browser
    python launcher.py --debug    # desktop window with dev tools
"""

import base64
import os
import socket
import sys
import threading
import time
import urllib.request
import webbrowser

from werkzeug.serving import make_server

from app import create_app

APP_TITLE = "Quantum Eraser WebTool"


# --------------------------------------------------------------------------
# Local server
# --------------------------------------------------------------------------
def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class ServerThread(threading.Thread):
    def __init__(self, flask_app, port):
        super().__init__(daemon=True)
        self.server = make_server("127.0.0.1", port, flask_app, threaded=True)

    def run(self):
        self.server.serve_forever()

    def shutdown(self):
        self.server.shutdown()


def wait_until_up(url: str, timeout: float = 10.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1):
                return True
        except Exception:
            time.sleep(0.1)
    return False


# --------------------------------------------------------------------------
# JavaScript API (lets the pages save files through a native "Save as" box,
# because <a download> links don't work inside pywebview windows)
# --------------------------------------------------------------------------
class Api:
    def __init__(self):
        self._window = None  # underscore = not exposed to JavaScript

    def set_window(self, window):
        self._window = window

    def save_file(self, filename, data_url):
        """Save a data: URL (image/png, text/csv, ...) to disk via a Save dialog."""
        import webview

        try:
            _header, b64 = data_url.split(",", 1)
            data = base64.b64decode(b64)
        except Exception as exc:  # malformed data
            return {"ok": False, "error": f"Bad data: {exc}"}

        file_dialog = getattr(webview, "FileDialog", None)
        save_kind = file_dialog.SAVE if file_dialog else webview.SAVE_DIALOG
        try:
            result = self._window.create_file_dialog(save_kind, save_filename=filename)
        except Exception as exc:
            return {"ok": False, "error": str(exc)}
        if not result:
            return {"ok": False, "cancelled": True}
        path = result if isinstance(result, str) else result[0]
        try:
            with open(path, "wb") as fh:
                fh.write(data)
        except OSError as exc:
            return {"ok": False, "error": str(exc)}
        return {"ok": True, "path": path}


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------
def open_in_browser(url: str, server: ServerThread):
    print(f"\n  {APP_TITLE} is running at {url}", flush=True)
    print("  Opened in your web browser. Close this window (or press Ctrl+C) to quit.\n", flush=True)
    webbrowser.open(url)
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()


def main():
    force_browser = "--browser" in sys.argv
    debug = "--debug" in sys.argv

    port = find_free_port()
    url = f"http://127.0.0.1:{port}/"
    server = ServerThread(create_app(), port)
    server.start()
    if not wait_until_up(url):
        print("Error: the local server did not start.", file=sys.stderr)
        sys.exit(1)

    if force_browser:
        open_in_browser(url, server)
        return

    try:
        import webview
    except ImportError:
        print("pywebview is not installed - falling back to your web browser.", flush=True)
        open_in_browser(url, server)
        return

    api = Api()
    try:
        window = webview.create_window(
            APP_TITLE,
            url,
            js_api=api,
            width=1280,
            height=860,
            min_size=(900, 600),
        )
        api.set_window(window)
        webview.start(debug=debug)
    except Exception as exc:
        print(f"Could not open the desktop window ({exc}) - falling back to your web browser.", flush=True)
        open_in_browser(url, server)
        return

    server.shutdown()


if __name__ == "__main__":
    # Make relative paths behave the same no matter where we're launched from.
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    main()
