@echo off
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" (
 set "PYTHON=.venv\Scripts\python.exe"
) else if exist "..\..\work\env\Scripts\python.exe" (
 set "PYTHON=..\..\work\env\Scripts\python.exe"
) else (
 py -3 -m venv .venv || goto failed
 .venv\Scripts\python.exe -m pip install -r requirements.txt || goto failed
 set "PYTHON=.venv\Scripts\python.exe"
)
echo Open http://127.0.0.1:8139 in your browser
"%PYTHON%" -m uvicorn backend.main:app --host 127.0.0.1 --port 8139
:failed
pause
