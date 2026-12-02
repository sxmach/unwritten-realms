@echo off
rem Double-click to start The Unwritten Realms for a play night.
rem Runs in its own window, so the game keeps going whatever else you close.
rem Close this window (or press Ctrl+C in it) to stop the game.

title The Unwritten Realms - game server
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not on PATH. Install Node.js LTS from nodejs.org, then try again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo First run: installing packages. This takes a minute...
  call npm install || goto failed
)

call npm run play

:failed
rem Keeps the window open if the game stops, so any error stays readable.
echo.
echo The game server has stopped.
pause
