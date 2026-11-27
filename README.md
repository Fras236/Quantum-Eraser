# Quantum Eraser WebTool (desktop app)

An offline desktop app for exploring the double slit and the quantum eraser:

- **Pattern Generator**: instant diffraction patterns (2D image + intensity graph) with slit width, separation, wavelength, distance, which-path polarisers and an eraser/analyser angle.
- **Experiment Simulation**: photons fired one at a time; watch fringes build up, vanish with which-path markers and return with the eraser. Includes an animated set-up diagram, detector screen, histogram vs prediction, and a live-camera panel.
- **Live Camera**: measure a real interference pattern with a webcam (brightness profile, visibility, snapshots).
- Save any image, graph or CSV. In the desktop window, a normal **Save as** box opens.

Everything runs locally. No internet is needed after the first-time install.

> **Putting it online?** See **[SETUP_GITHUB.md](SETUP_GITHUB.md)**. GitHub will host it as a website and build the Windows/Mac downloads for you automatically.

---

## Run it (easiest)

You need **Python 3.9 or newer** ([python.org/downloads](https://www.python.org/downloads/)).
On Windows, tick **"Add python.exe to PATH"** during install.

| System  | Do this |
|---------|---------|
| Windows | Double-click **`run_windows.bat`** |
| macOS   | Double-click **`run_mac.command`** (first time: right-click → Open) |
| Linux   | Run `./run_mac_linux.sh` in a terminal |

The first run takes a minute while it sets up a private Python environment (`.venv`) and installs Flask + pywebview. Later runs start in a few seconds.

If the desktop window can't open, the app automatically opens in your web browser instead. You can also force that:
`run_windows.bat --browser`  or  `./run_mac_linux.sh --browser`

### Manual run (if you prefer)
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate     macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python launcher.py          # desktop window
python app.py               # or: plain browser at http://127.0.0.1:5000
```

---

## Build a standalone app (no Python needed for the people you share it with)

| System  | Do this | Result |
|---------|---------|--------|
| Windows | Double-click **`build_windows.bat`** | `dist\QuantumEraser\QuantumEraser.exe` |
| macOS   | `./build_mac_linux.sh` | `dist/QuantumEraser.app` |
| Linux   | `./build_mac_linux.sh` | `dist/QuantumEraser/QuantumEraser` |

Zip the whole `dist/QuantumEraser` folder (or the `.app`) and share it. Builds only run on the system they were made on, so build on Windows for Windows users, and so on.

On Windows the desktop window uses Microsoft Edge WebView2, which is already installed on Windows 10/11.

---

## Project layout

```
QuantumEraser/
├── launcher.py              desktop entry point (local server + native window)
├── app.py                   Flask page server
├── requirements.txt         Flask, pywebview
├── requirements-build.txt   + PyInstaller
├── quantum_eraser.spec      PyInstaller build recipe
├── run_windows.bat / run_mac.command / run_mac_linux.sh
├── build_windows.bat / build_mac_linux.sh
├── build_site.py            makes the static website (used by GitHub Pages)
├── .github/workflows/       GitHub jobs: publish website + build downloads
├── static/
│   ├── css/style.css        shared look
│   └── js/common.js         physics model, plotting, saving
│   └── js/camera.js         live camera panel
└── templates/
    ├── base.html            shared header/nav (edit the nav once, here)
    ├── home.html, background.html, guide.html, makerspace.html
    ├── generate.html        Pattern Generator
    ├── quantum_eraser.html  Experiment Simulation
    ├── camera.html          Live Camera
    ├── generatorguide.html, experimentguide.html, cameraguide.html
    └── partials/camera_panel.html
```

### Adding or editing pages
- Edit any page in `templates/`. Each one starts with `{% extends "base.html" %}` and puts its content inside `{% block content %}`.
- To add a page to the nav bar, add it to `PAGES` in `app.py` and create the template.

---

## Notes and troubleshooting

- **Camera won't start:** allow camera access for desktop apps in Windows Settings → Privacy → Camera, or macOS System Settings → Privacy & Security → Camera. Close other apps using the camera. See the in-app *Camera Guide*.
- **Linux:** the run script installs the Qt version of pywebview from pip. If that fails, the app opens in your browser instead.
- **Debugging:** `python launcher.py --debug` opens the window with developer tools. For a built app, set `console=True` in `quantum_eraser.spec` and rebuild to see error messages.

## The physics model

For angle θ with β = πa·sinθ/λ and δ = 2πd·sinθ/λ:

I ∝ (sin β / β)² · [t₁ + t₂ + 2k·cos δ]

- no polarisers: t₁ = t₂ = k = ½
- which-path polarisers (↔ / ↕): t₁ = t₂ = ½, k = 0
- eraser at angle φ: t₁ = ½cos²φ, t₂ = ½sin²φ, k = ½cosφ·sinφ, so visibility = |sin 2φ|
