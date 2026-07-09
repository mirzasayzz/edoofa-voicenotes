@echo off
cd /d "%~dp0"

echo ==================================================
echo     Edoofa Voice Note Logger - One-Click Start     
echo ==================================================

:: 1. Run setup if not already done
if not exist "node_modules" (
  echo First-time setup detected. Installing all dependencies...
  call setup.bat
) else if not exist ".venv" (
  echo First-time setup detected. Installing all dependencies...
  call setup.bat
)

:: 2. Check if .env exists
if not exist ".env" (
  echo Creating .env file from .env.example...
  copy .env.example .env
)

:: 3. Start worker in background
echo Starting worker process (transcription & summaries)...
start /b npm run worker > worker.log 2>&1

:: 4. Start capture in foreground
echo Starting WhatsApp capture client...
echo Please scan the QR code in the browser window that opens.
call npm run capture
