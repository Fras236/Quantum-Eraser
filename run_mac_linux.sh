#!/usr/bin/env bash
# Double-click (macOS: run_mac.command) or run:  ./run_mac_linux.sh
set -e
cd "$(dirname "$0")"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 was not found. Install it from https://www.python.org/downloads/ and try again."
  exit 1
fi

if [ ! -x ".venv/bin/python" ]; then
  echo "First run: setting up (this takes a minute)..."
  python3 -m venv .venv
fi

.venv/bin/python -m pip install --disable-pip-version-check -q -r requirements.txt
if [ "$(uname)" = "Linux" ]; then
  # pywebview needs a GUI toolkit on Linux; Qt installs from pip with no system packages.
  .venv/bin/python -m pip install --disable-pip-version-check -q "pywebview[qt]" \
    || echo "Could not install Qt - the app will open in your web browser instead."
fi

.venv/bin/python launcher.py "$@"
