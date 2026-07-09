// Drains queue/pending one job at a time: transcribe -> summarise -> append to Sheet.
// Success -> queue/done. Failure -> queue/failed (so it can be retried, nothing is lost).
// Runs separately from capture, so WhatsApp keeps receiving even if this is down.

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { summarize } from './summarize.js';
import { appendNote } from './sheets.js';

const run = promisify(execFile);
const PENDING = 'queue/pending', DONE = 'queue/done', FAILED = 'queue/failed';

// venv python: .venv/bin/python on mac/linux, .venv\Scripts\python.exe on Windows
const PY = fs.existsSync('.venv/bin/python') ? '.venv/bin/python'
  : fs.existsSync('.venv/Scripts/python.exe') ? '.venv/Scripts/python.exe'
  : process.platform === 'win32' ? 'python' : 'python3';

async function transcribe(audioPath) {
  const { stdout } = await run(PY, ['src/transcribe.py', audioPath], { maxBuffer: 1e7 });
  return JSON.parse(stdout.trim());
}

async function processJob(file) {
  const job = JSON.parse(fs.readFileSync(path.join(PENDING, file), 'utf8'));
  const asr = await transcribe(job.audioPath);
  const { summary, actionItems } = await summarize(asr.text);
  const seq = await appendNote(job, { ...asr, summary, actionItems });
  fs.renameSync(path.join(PENDING, file), path.join(DONE, file));
  console.log(`done ${job.studentId} #${seq} (${file})`);
}

async function loop() {
  for (const file of fs.readdirSync(PENDING).filter(f => f.endsWith('.json'))) {
    try {
      await processJob(file);
    } catch (e) {
      console.error(`failed ${file}: ${e.message}`);
      fs.renameSync(path.join(PENDING, file), path.join(FAILED, file)); // retry later
    }
  }
}

console.log('Worker started. Polling queue every 5s...');
setInterval(loop, 5000);
loop();
