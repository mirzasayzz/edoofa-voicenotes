// Maps a group to a student and decides who sent a note.
import fs from 'fs';

// Student mapping: prefer the EDO id embedded in the group name (e.g.
// "EDO7182 - Binta Kamau"), fall back to the group_id lookup table.
const roster = loadRoster();

function loadRoster() {
  const byGroup = {};
  const lines = fs.readFileSync('config/students.csv', 'utf8').trim().split('\n').slice(1);
  for (const l of lines) {
    const [group_id, student_id, student_name] = l.split(',');
    if (group_id) byGroup[group_id.trim()] = { studentId: student_id.trim(), studentName: student_name.trim() };
  }
  return byGroup;
}

export function resolveStudent(groupId, groupName = '') {
  const idMatch = groupName.match(/EDO\d+/i);
  if (idMatch) {
    const known = roster[groupId];
    return { studentId: idMatch[0].toUpperCase(), studentName: known ? known.studentName : groupName };
  }
  if (roster[groupId]) return roster[groupId];
  return { studentId: 'UNMAPPED', studentName: groupName || groupId };
}

// Anyone whose number is in team.txt is Edoofa; everyone else is the family.
const team = new Set(
  fs.readFileSync('config/team.txt', 'utf8')
    .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'))
);

export function senderType(number) {
  return team.has(number) ? 'Edoofa Team' : 'Student/Parent';
}
