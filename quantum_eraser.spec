# quantum_eraser.spec - PyInstaller build file.
# Build with:  pyinstaller quantum_eraser.spec --clean --noconfirm
# (or just run build_windows.bat / build_mac_linux.sh)
import sys
from PyInstaller.utils.hooks import collect_all

datas = [("templates", "templates"), ("static", "static")]
binaries = []
hiddenimports = []

wv_datas, wv_bins, wv_hidden = collect_all("webview")
datas += wv_datas
binaries += wv_bins
hiddenimports += wv_hidden

a = Analysis(
    ["launcher.py"],
    pathex=[],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    runtime_hooks=[],
    excludes=["tkinter", "matplotlib", "numpy", "plotly", "scipy", "pandas", "PIL"],
    noarchive=False,
)
pyz = PYZ(a.pure, a.zipped_data)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="QuantumEraser",
    debug=False,
    strip=False,
    upx=False,
    console=False,   # set True to see error messages while debugging a build
    icon=None,
)

coll = COLLECT(exe, a.binaries, a.datas, strip=False, upx=False, name="QuantumEraser")

if sys.platform == "darwin":
    app = BUNDLE(
        coll,
        name="QuantumEraser.app",
        icon=None,
        bundle_identifier="org.quantumeraser.webtool",
        info_plist={
            "NSCameraUsageDescription": "The Live Camera page measures your real interference pattern.",
            "NSHighResolutionCapable": True,
        },
    )
