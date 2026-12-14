@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || goto :missing
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)" || goto :missing
if not exist "node_modules\.bin\next.cmd" (
  echo Installing dependencies...
  call npm ci || goto :failed
)
call npm run setup || goto :failed
echo Opening Yomira - http://127.0.0.1:3000
start "" /b powershell.exe -NoProfile -Command "for ($i=0; $i -lt 90; $i++) { try { $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000' -TimeoutSec 3; if ($r.StatusCode -eq 200) { Start-Process 'http://127.0.0.1:3000'; break } } catch {}; Start-Sleep -Seconds 1 }"
call npm run dev
exit /b
:missing
echo Install Node.js 24 LTS and try again.
pause
exit /b 1
:failed
echo Setup failed. Check the messages above and README.md.
pause
exit /b 1
