@echo off
cd /d "%~dp0"
call :findpy
if not defined PY ( echo No working Python 3.9+ found - install it from python.org first. & pause & exit /b 1 )
echo Using Python: %PY%
call :checkvenv
if not exist ".venv\Scripts\python.exe" goto fail
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q -r requirements-build.txt || goto fail
".venv\Scripts\python.exe" -m PyInstaller quantum_eraser.spec --clean --noconfirm || goto fail
echo.
echo Done! Your app is in:  dist\QuantumEraser\QuantumEraser.exe
echo Zip the whole dist\QuantumEraser folder to share it.
pause
exit /b 0

:fail
echo Build failed - see the message above.
pause
exit /b 1

:findpy
rem Try each possible Python and keep the first one that actually runs (3.9+).
set "PY="
for %%C in ("python" "py -3" "python3") do (
    if not defined PY (
        %%~C -c "import sys; sys.exit(0 if sys.version_info >= (3, 9) else 1)" >nul 2>nul && set "PY=%%~C"
    )
)
if defined PY goto :eof
rem Not on PATH - look in the usual install folders.
for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*" "%ProgramFiles%\Python3*" "C:\Python3*") do (
    if not defined PY if exist "%%~D\python.exe" (
        "%%~D\python.exe" -c "import sys" >nul 2>nul && set PY="%%~D\python.exe"
    )
)
goto :eof

:checkvenv
rem Rebuild .venv if it is missing or broken (e.g. made with a Python that was later removed).
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -c "import sys" >nul 2>nul && goto :eof
    echo Existing .venv is broken - rebuilding it...
    rmdir /s /q .venv
)
echo First run: setting up - this takes a minute...
%PY% -m venv .venv
goto :eof
