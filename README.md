# Edoofa Voice Note Logger

Captures WhatsApp group voice notes → transcribes → summarises → logs to a Google
Sheet. See [DESIGN.md](DESIGN.md) for the why.

## Setup
```bash
npm install
pip install -r requirements.txt          # faster-whisper (local transcription)
cp .env.example .env                      # fill in Sheet + LLM creds
```
Then fill `config/team.txt` (Edoofa numbers) and `config/students.csv` (group → student).

## One-Click Setup & Launch (Recommended)
This runs the setup process automatically if it hasn't been run yet, starts the worker in the background, and opens the WhatsApp Web client on your screen:

- **Mac/Linux**: Double-click **`start.command`** in Finder (or run `./start.command` in terminal).
- **Windows**: Double-click **`start.bat`**.

---

## Manual Run (Alternative)
```bash
npm run worker      # terminal 1: transcribe + summarise + write to Sheet
npm run capture     # terminal 2: scan the QR once, then it listens
```

## Demo without WhatsApp
To show the worker end to end (no login needed):
```bash
npm run worker
./scripts/seed-test.sh    # drops a fake voice note into the queue
```
Watch it transcribe, summarise, and append a row to the Sheet.

## Layout
- `src/capture.js` — linked-device listener, writes jobs to `queue/pending`
- `src/worker.js` — drains the queue: transcribe → summarise → Sheet
- `src/resolve.js` — group→student and sender-type logic
- `src/transcribe.py` — Whisper (local, free)
- `src/summarize.js` — LLM summary + action items
- `src/sheets.js` — Google Sheets append + per-student daily seq number
