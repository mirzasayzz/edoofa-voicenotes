#!/usr/bin/env bash
cd "$(dirname "$0")"

echo "=================================================="
echo "    Edoofa Voice Note Logger - One-Click Start     "
echo "=================================================="

# 1. Run setup if not already done
if [ ! -d "node_modules" ] || [ ! -d ".venv" ]; then
  echo "First-time setup detected. Installing all dependencies..."
  echo "This may take a few minutes..."
  chmod +x setup.sh
  ./setup.sh
fi

# 2. Check if .env exists
if [ ! -f ".env" ]; then
  echo "Creating .env file from .env.example..."
  cp .env.example .env
fi

# 3. Start the worker in the background (logs to worker.log)
echo "Starting worker process (transcription & summaries)..."
npm run worker > worker.log 2>&1 &
WORKER_PID=$!

# Trap Ctrl+C and exit to kill the background worker process
trap 'echo "Stopping processes..."; kill $WORKER_PID; exit' INT TERM EXIT

# 4. Start the capture client in the foreground (opens Chrome browser)
echo "Starting WhatsApp capture client..."
echo "Please scan the QR code in the browser window that opens."
npm run capture

