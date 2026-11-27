#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
[ -x ".venv/bin/python" ] || python3 -m venv .venv
.venv/bin/python -m pip install --disable-pip-version-check -q -r requirements-build.txt
if [ "$(uname)" = "Linux" ]; then .venv/bin/python -m pip install -q "pywebview[qt]"; fi
.venv/bin/python -m PyInstaller quantum_eraser.spec --clean --noconfirm
echo
if [ "$(uname)" = "Darwin" ]; then echo "Done! Your app is: dist/QuantumEraser.app"; else echo "Done! Your app is: dist/QuantumEraser/QuantumEraser"; fi
