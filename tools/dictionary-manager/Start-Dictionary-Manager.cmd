@echo off
cd /d "%~dp0"
py -3 dictionary_manager.py
if errorlevel 1 (
  echo.
  echo Python 3 ist erforderlich. Pruefe mit: py -3 --version
  pause
)
