# How to run

Works on **Windows, Mac, and Linux**. You need two things installed first:

- **Node.js 18+** — https://nodejs.org  (pick the LTS installer)
- **Python 3.9+** — https://python.org  (on Windows, tick **"Add Python to PATH"** during install)

---

## 1. Setup (once)

**Windows:** double-click **`setup.bat`** (or run `setup.bat` in Command Prompt from this folder).

**Mac/Linux:** `bash setup.sh`

This installs everything into this folder. First run takes a few minutes.

## 2. Try it (no WhatsApp needed)

Open **two terminals / Command Prompt windows** in this folder:

```
Window 1:   npm run worker
Window 2:   npm run demo
```

`npm run demo` drops a sample voice note into the queue. Window 1 transcribes it,
summarises it, and writes a row to **output.csv** — student, who sent it,
transcript, summary, action items. That's the full pipeline.

Run `npm run demo` again to see the per-student, per-day sequence number increment.

## 3. Connect real WhatsApp

```
npm run capture
```

Scan the QR from **WhatsApp → Linked Devices** (once). Every group voice note then
flows in automatically while `npm run worker` is running.

---

## Optional upgrades (not required — it runs fully offline by default)

Copy `.env.example` to `.env` and add:
- `ANTHROPIC_API_KEY` → AI summaries instead of the built-in rule-based one
- `SHEET_ID` + Google service-account keys → writes to a live Google Sheet instead of `output.csv`

Then edit `config/team.txt` (Edoofa phone numbers) and `config/students.csv`
(group → student mapping) for your real groups.

See **DESIGN.md** for how it works and why.
