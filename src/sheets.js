// Appends one processed voice note to the Google Sheet and works out the
// per-student, per-day sequence number.
import fs from 'fs';
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';

const HEADERS = [
  'Logged At', 'Date', 'Seq', 'Student ID', 'Student Name', 'Group',
  'Sender Type', 'Sender Number', 'Duration (s)', 'Transcript',
  'Summary', 'Action Items', 'Audio File', 'Message ID'
];

let sheetPromise;

async function getSheet() {
  if (!sheetPromise) sheetPromise = init();
  return sheetPromise;
}

async function init() {
  const auth = new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });
  const doc = new GoogleSpreadsheet(process.env.SHEET_ID, auth);
  await doc.loadInfo();
  let sheet = doc.sheetsByTitle['Voice Notes'];
  if (!sheet) sheet = await doc.addSheet({ title: 'Voice Notes', headerValues: HEADERS });
  return sheet;
}

// Seq = how many notes this student already has today + 1. Ordering by the
// note's own send time keeps numbering stable even when notes arrive mixed.
async function nextSeq(sheet, studentId, date) {
  const rows = await sheet.getRows();
  const count = rows.filter(r => r.get('Student ID') === studentId && r.get('Date') === date).length;
  return count + 1;
}

export async function appendNote(job, t) {
  const date = new Date(job.timestamp * 1000).toISOString().slice(0, 10);
  if (!process.env.SHEET_ID) return appendLocal(job, t, date); // no creds -> local CSV
  const sheet = await getSheet();
  const seq = await nextSeq(sheet, job.studentId, date);
  await sheet.addRow({
    'Logged At': new Date().toISOString(),
    'Date': date,
    'Seq': seq,
    'Student ID': job.studentId,
    'Student Name': job.studentName,
    'Group': job.groupName,
    'Sender Type': job.senderType,
    'Sender Number': job.senderNumber,
    'Duration (s)': t.duration,
    'Transcript': t.text,
    'Summary': t.summary,
    'Action Items': t.actionItems.join('; '),
    'Audio File': job.audioPath,
    'Message ID': job.messageId
  });
  return seq;
}

// Offline fallback: append to output.csv, same columns as the Sheet.
function appendLocal(job, t, date) {
  const file = 'output.csv';
  if (!fs.existsSync(file)) fs.writeFileSync(file, csvRow(HEADERS));
  const rows = fs.readFileSync(file, 'utf8').trim().split('\n').slice(1);
  const seq = rows.filter(r => r.split(',')[3] === job.studentId && r.split(',')[1] === date).length + 1;
  fs.appendFileSync(file, csvRow([
    new Date().toISOString(), date, seq, job.studentId, job.studentName, job.groupName,
    job.senderType, job.senderNumber, t.duration, t.text, t.summary,
    t.actionItems.join('; '), job.audioPath, job.messageId
  ]));
  return seq;
}

const csvRow = (a) => a.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
