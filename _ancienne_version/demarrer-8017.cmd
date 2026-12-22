@echo off
setlocal
pushd "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo Environnement Python manquant. Suis les instructions dans README.md.
    pause
    exit /b 1
)

set "DJANGO_DEBUG=1"
set "ADRESSE=http://127.0.0.1:8017/"
title Taxi NYC - port 8017
echo Le site taxi va s'ouvrir dans ton navigateur : %ADRESSE%
echo Garde cette fenetre ouverte. Ferme-la pour arreter le site.

rem Ouvre le navigateur des que le serveur repond.
start "" /min powershell -NoProfile -Command "for($i=0;$i -lt 90;$i++){try{(New-Object Net.Sockets.TcpClient('127.0.0.1',8017)).Close();Start-Process '%ADRESSE%';break}catch{Start-Sleep 1}}"

".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8017
if errorlevel 1 pause
