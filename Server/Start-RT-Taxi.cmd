@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)"
if errorlevel 1 goto missing
echo RT Taxi Services - Vadodara
echo When the server starts, open http://localhost:3000 in your browser.
echo Keep this window open. Press Ctrl+C to stop the server.
node run.cjs
if errorlevel 1 (
  pause
  exit /b 1
)
exit /b 0
:missing
echo Install Node.js 24 LTS or newer, then reopen this file.
echo https://nodejs.org/en/download
pause
exit /b 1
