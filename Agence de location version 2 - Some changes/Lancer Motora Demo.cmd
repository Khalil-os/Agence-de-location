@echo off
setlocal
cd /d "%~dp0"
title Motora - Serveur local
set PYTHONUTF8=1
python "back end\lancer.py" --demo
if errorlevel 1 pause
