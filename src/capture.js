// Listens to WhatsApp as a linked device and drops every group voice note
// into queue/pending as a job (audio file + metadata). It does nothing else -
// no transcription, no Sheets - so if downstream is slow or down, notes are
// never lost. The worker picks them up separately.

import wwebjs from 'whatsapp-web.js';
const { Client, LocalAuth } = wwebjs;
import qrcode from 'qrcode-terminal';
import fs from 'fs';
import path from 'path';
import { resolveStudent, senderType } from './resolve.js';

const PENDING = 'queue/pending';
const MEDIA = 'media';
const seen = new Set(); // in-memory dedupe within a run; job filename dedupes across runs

const client = new Client({
  authStrategy: new LocalAuth(),            // session persists in .wwebjs_auth, scan QR once
  puppeteer: {
    headless: false,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox']
  }
});

client.on('qr', (qr) => {
  console.log('Scan this QR from WhatsApp > Linked Devices:');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => console.log('Capture is live. Listening for voice notes...'));

async function downloadMediaWithRetry(msg, retries = 3, delayMs = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      const media = await msg.downloadMedia();
      if (media && media.data) {
        return media;
      }
    } catch (e) {
      console.warn(`Attempt ${i + 1} to download media failed: ${e.message}`);
    }
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  return null;
}

client.on('message_create', async (msg) => {
  try {
    // ptt = "push to talk" = a voice note. Ignore normal audio files and everything else.
    if (msg.type !== 'ptt') return;
    const chat = await msg.getChat();
    if (!chat.isGroup) return;               // student groups only

    const jobPath = path.join(PENDING, `${msg.id.id}.json`);
    if (seen.has(msg.id.id) || fs.existsSync(jobPath)) return; // dedupe
    seen.add(msg.id.id);

    const student = resolveStudent(chat.id._serialized, chat.name);
    const author = (msg.author || '').split('@')[0];

    const media = await downloadMediaWithRetry(msg);
    if (!media) {
      console.error(`Failed to download media for message ${msg.id.id} after retries.`);
      return;
    }
    const audioPath = path.join(MEDIA, `${msg.id.id}.ogg`);
    fs.writeFileSync(audioPath, Buffer.from(media.data, 'base64'));

    const job = {
      messageId: msg.id.id,
      groupId: chat.id._serialized,
      groupName: chat.name,
      studentId: student.studentId,
      studentName: student.studentName,
      senderNumber: author,
      senderType: senderType(author),
      timestamp: msg.timestamp,            // WhatsApp send time (unix) - used for ordering
      audioPath
    };
    fs.writeFileSync(jobPath, JSON.stringify(job, null, 2));
    console.log(`queued ${student.studentId} <- ${job.senderType} (${msg.id.id})`);
  } catch (e) {
    console.error('capture error:', e.message);
  }
});

client.initialize();
