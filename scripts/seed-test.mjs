// Drops a sample voice note into the queue so you can demo the worker without
// logging into WhatsApp. Works on any OS - uses the bundled fixtures/sample.wav.
// Run:  npm run demo
import fs from 'fs';

const id = `test-${Date.now()}`;
const audio = `media/${id}.wav`;
fs.copyFileSync('fixtures/sample.wav', audio);

const job = {
  messageId: id,
  groupId: '120363111111111111@g.us',
  groupName: 'EDO7182 - Binta Kamau',
  studentId: 'EDO7182',
  studentName: 'Binta Kamau',
  senderNumber: '919812345678',
  senderType: 'Edoofa Team',
  timestamp: Math.floor(Date.now() / 1000),
  audioPath: audio
};
fs.writeFileSync(`queue/pending/${id}.json`, JSON.stringify(job, null, 2));
console.log(`Seeded ${id} -> queue/pending`);
