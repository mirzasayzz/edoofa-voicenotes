// Cross-platform setup: creates the Python env and installs faster-whisper,
// then makes the working folders. Run after `npm install` (setup.bat/setup.sh do both).
import { execFileSync } from 'child_process';
import fs from 'fs';

const win = process.platform === 'win32';
const py = win ? 'python' : 'python3';
const venvPy = win ? '.venv\\Scripts\\python.exe' : '.venv/bin/python';
const runOpts = { stdio: 'inherit' };

console.log('Creating Python environment...');
execFileSync(py, ['-m', 'venv', '.venv'], runOpts);

console.log('Installing faster-whisper (this can take a few minutes)...');
execFileSync(venvPy, ['-m', 'pip', 'install', '-q', '--upgrade', 'pip'], runOpts);
execFileSync(venvPy, ['-m', 'pip', 'install', '-q', 'faster-whisper'], runOpts);

for (const d of ['queue/pending', 'queue/done', 'queue/failed', 'media']) {
  fs.mkdirSync(d, { recursive: true });
}

console.log('\nSetup complete. To try it:');
console.log('  Terminal 1:  npm run worker');
console.log('  Terminal 2:  npm run demo');
console.log('Then open output.csv.');
