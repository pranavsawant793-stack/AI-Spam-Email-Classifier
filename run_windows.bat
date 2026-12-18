@echo off
title SpamSense
cd /d "%~dp0"

where py >nul 2>nul && (set "PY=py -3") || (set "PY=python")
%PY% --version >nul 2>nul || (echo Python 3.10+ was not found. Install it from python.org and tick "Add Python to PATH". & pause & exit /b 1)

if not exist .venv\Scripts\python.exe (
  echo Creating virtual environment...
  %PY% -m venv .venv || (pause & exit /b 1)
)
call .venv\Scripts\activate.bat
echo Installing requirements...
python -m pip install -q -r requirements.txt || (echo Package install failed. & pause & exit /b 1)

start "" cmd /c "timeout /t 4 >nul & start http://127.0.0.1:5000"
python app.py
pause
