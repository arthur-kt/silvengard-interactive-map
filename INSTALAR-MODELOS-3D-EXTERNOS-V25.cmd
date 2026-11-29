@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0INSTALAR-MODELOS-3D-EXTERNOS-V25.ps1"
echo.
pause
