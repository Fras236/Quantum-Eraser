"""
build_site.py - turn the app into a plain static website (for GitHub Pages).

    python build_site.py            # writes the site to ./site
    python build_site.py out_dir    # or somewhere else

Every page is rendered from templates/ and links are rewritten to work from
any folder (e.g. https://<user>.github.io/<repo>/). The GitHub Actions workflow
in .github/workflows/pages.yml runs this automatically on every push.
"""

import os
import re
import shutil
import sys

from app import create_app, PAGES, EXTRA_PAGES


def repo_url() -> str:
    """https://github.com/<owner>/<repo>, taken from GitHub Actions or the git remote."""
    repo = os.environ.get("GITHUB_REPOSITORY")
    if repo:
        return f"https://github.com/{repo}"
    try:
        import subprocess
        url = subprocess.check_output(["git", "remote", "get-url", "origin"], text=True, stderr=subprocess.DEVNULL).strip()
        m = re.search(r"github\.com[:/](.+?)(?:\.git)?$", url)
        if m:
            return f"https://github.com/{m.group(1)}"
    except Exception:
        pass
    return ""


def relativise(html: str) -> str:
    html = re.sub(r'(href|src)="/static/', r'\1="static/', html)
    html = re.sub(r'href="/"', 'href="index.html"', html)
    html = re.sub(r'href="/([A-Za-z0-9_\-]+)"', r'href="\1.html"', html)
    return html


def main(out_dir: str = "site"):
    app = create_app()
    app.config["IS_WEBSITE"] = True
    app.config["REPO_URL"] = repo_url()
    client = app.test_client()

    if os.path.isdir(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(out_dir)

    slugs = list(PAGES) + list(EXTRA_PAGES)
    for slug in slugs:
        path = "/" if slug == "home" else f"/{slug}"
        res = client.get(path)
        if res.status_code != 200:
            sys.exit(f"Failed to render {path}: HTTP {res.status_code}")
        name = "index.html" if slug == "home" else f"{slug}.html"
        with open(os.path.join(out_dir, name), "w", encoding="utf-8") as fh:
            fh.write(relativise(res.get_data(as_text=True)))
        print("  wrote", name)

    res = client.get("/this-page-does-not-exist")
    with open(os.path.join(out_dir, "404.html"), "w", encoding="utf-8") as fh:
        fh.write(relativise(res.get_data(as_text=True)))

    shutil.copytree(app.static_folder, os.path.join(out_dir, "static"))
    open(os.path.join(out_dir, ".nojekyll"), "w").close()  # serve files as-is on GitHub Pages
    print(f"Site built in ./{out_dir}  (repo link: {app.config['REPO_URL'] or 'not set'})")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "site")
