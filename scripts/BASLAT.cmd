@echo off
setlocal
cd /d "%~dp0"
if not exist "app\node.exe" goto :missing
"app\node.exe" "app\launch.cjs"
if errorlevel 1 pause
exit /b
:missing
echo ZIP dosyasini once bir klasore tamamen cikarin.
pause
