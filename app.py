"""
app.py - Flask template server for the Quantum Eraser WebTool.

All simulations run in the browser (JavaScript), so this server only
serves pages and static files. No numpy / matplotlib / plotly needed.

NOTE: this file used to be called "flask.py". A file with that name hides
the real Flask package ("from flask import Flask" imports the file itself)
and crashes on start-up, so it has been renamed to app.py.

Run it on its own in a normal browser (handy for development):
    python app.py
Or run the desktop app:
    python launcher.py
"""

import os
import sys

from flask import Flask, render_template, abort


def resource_path(relative: str) -> str:
    """Absolute path to a bundled resource (works for source runs and PyInstaller builds)."""
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, relative)


# Page slug -> (template, nav title). Order here = order in the nav bar.
PAGES = {
    "home": ("home.html", "Home"),
    "background": ("background.html", "Background"),
    "guide": ("guide.html", "Guide"),
    "generate": ("generate.html", "Pattern Generator"),
    "quantum_eraser": ("quantum_eraser.html", "Experiment Simulation"),
    "camera": ("camera.html", "Live Camera"),
    "makerspace": ("makerspace.html", "Makerspace"),
}

# Pages that exist but are not in the main nav bar (linked from the Guide page).
EXTRA_PAGES = {
    "generatorguide": "generatorguide.html",
    "experimentguide": "experimentguide.html",
    "cameraguide": "cameraguide.html",
}


def create_app() -> Flask:
    app = Flask(
        __name__,
        template_folder=resource_path("templates"),
        static_folder=resource_path("static"),
    )

    @app.after_request
    def no_cache(response):
        # Always serve fresh files (so edits show up straight away).
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
        return response

    @app.context_processor
    def inject_nav():
        nav = [("/" if slug == "home" else f"/{slug}", title) for slug, (_, title) in PAGES.items()]
        return {"nav_items": nav}

    @app.route("/favicon.ico")
    def favicon():
        return "", 204

    @app.route("/")
    def home():
        return render_template("home.html")

    @app.route("/<slug>")
    def page(slug):
        if slug in PAGES:
            return render_template(PAGES[slug][0])
        if slug in EXTRA_PAGES:
            return render_template(EXTRA_PAGES[slug])
        abort(404)

    @app.errorhandler(404)
    def not_found(_e):
        return render_template("404.html"), 404

    return app


app = create_app()

if __name__ == "__main__":
    import webbrowser

    port = 5000
    webbrowser.open(f"http://127.0.0.1:{port}/")
    app.run(host="127.0.0.1", port=port, debug=False)
