@echo off
setlocal
pushd "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo Environnement Python manquant. Suis les instructions dans README.md.
    pause
    exit /b 1
)

set "DJANGO_DEBUG=1"
echo Ouvre http://127.0.0.1:8000 dans ton navigateur.
".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8000
if errorlevel 1 pause
