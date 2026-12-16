// One-off migration of the leaderboard data to the new shape.
//
//   npm run migrate            dry run: backs up the database and reports what would change
//   npm run migrate -- --apply backs up, then writes the changes
//
// What it does:
//   - adds `seconds` (whole seconds) and `team` to every entry, read from the old text `score`
//   - moves team photos out of the leaderboard into /photos, so the TV stops downloading them
//   - clears the old `latestTeamPosted` signal (it also carried a photo)
// Entry keys stay the same, and `score` and `createdAt` are kept, so nothing is lost.

import { mkdir, writeFile } from 'node:fs/promises';
import { parseTime } from '../src/lib/time.js';

const DB = 'https://esc1-11586-default-rtdb.europe-west1.firebasedatabase.app';
const apply = process.argv.includes('--apply');

async function call(path, method = 'GET', body) {
  const res = await fetch(`${DB}/${path}.json`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} /${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

const kb = obj => `${(JSON.stringify(obj ?? null).length / 1024).toFixed(0)} KB`;

const root = await call('');
await mkdir('backups', { recursive: true });
const backupFile = `backups/esc-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
await writeFile(backupFile, JSON.stringify(root));
console.log(`Backed up the whole database to ${backupFile} (${kb(root)})\n`);

const leaderboard = {};
const photos = {};
const unreadable = [];
const repaired = [];

for (const [room, entries] of Object.entries(root.leaderboard || {})) {
  leaderboard[room] = {};
  for (const [key, e] of Object.entries(entries || {})) {
    const { photo, ...rest } = e;
    if (photo) (photos[room] ??= {})[key] = photo;
    const seconds = parseTime(e.seconds ?? e.score);
    const next = { ...rest, team: String(e.team ?? key).trim(), postedAt: e.postedAt ?? e.createdAt ?? 0 };
    if (seconds !== null) next.seconds = seconds;
    else unreadable.push(`${room} / ${next.team}: "${e.score}"`);
    if (seconds !== null && typeof e.score === 'string' && !/^\d{1,2}:\d{2}$/.test(e.score)) {
      repaired.push(`${room} / ${next.team}: "${e.score}" -> ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
    }
    leaderboard[room][key] = next;
  }
}

const photoCount = Object.values(photos).reduce((n, r) => n + Object.keys(r).length, 0);
console.log(`Leaderboard: ${kb(root.leaderboard)} now, ${kb(leaderboard)} after`);
console.log(`Photos moved to /photos: ${photoCount} (${kb(photos)})`);
console.log(`Times repaired automatically (${repaired.length}):\n  ${repaired.join('\n  ') || 'none'}`);
console.log(`Times that need checking by hand (${unreadable.length}), shown under "Time needs checking" in Standings:\n  ${unreadable.join('\n  ') || 'none'}`);

if (!apply) {
  console.log('\nDry run only, nothing was written. Re-run with --apply to make the changes.');
} else {
  for (const [room, byKey] of Object.entries(photos)) await call(`photos/${encodeURIComponent(room)}`, 'PATCH', byKey);
  await call('leaderboard', 'PUT', leaderboard);
  await call('latestTeamPosted', 'DELETE');
  console.log('\nDone. Migration applied.');
}
