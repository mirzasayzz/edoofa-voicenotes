@echo off
REM Windows setup. Double-click this, or run it in Command Prompt from this folder.
cd /d "%~dp0"

echo Installing Node packages...
call npm install --no-audit --no-fund
if errorlevel 1 goto fail

echo Setting up Python transcription...
call node scripts\setup.mjs
if errorlevel 1 goto fail

echo.
echo All set. Now run:
echo    Window 1:  npm run worker
echo    Window 2:  npm run demo
echo Then open output.csv
pause
exit /b 0

:fail
echo.
echo Setup failed. Make sure Node.js and Python are installed and try again.
pause
exit /b 1
