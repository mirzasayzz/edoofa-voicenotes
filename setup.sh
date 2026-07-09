#!/usr/bin/env bash
# Mac/Linux setup. Run once:  bash setup.sh
set -e
cd "$(dirname "$0")"

echo "Installing Node packages..."
npm install --no-audit --no-fund

echo "Setting up Python transcription..."
node scripts/setup.mjs
