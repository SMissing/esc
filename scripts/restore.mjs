// Rolls the database back to a backup made by migrate.mjs, for use with the old site.
//
//   node scripts/restore.mjs backups/esc-XXXX.json            dry run
//   node scripts/restore.mjs backups/esc-XXXX.json --apply    restore
//
// Times posted after the backup are kept: they are converted to the old format
// ({ score: "MM:SS", createdAt } keyed by team name) and added to the restored data.
// A fresh backup of the current state is taken first, so this can be undone too.

import { mkdir, readFile, writeFile } from 'node:fs/promises';

const DB = 'https://esc1-11586-default-rtdb.europe-west1.firebasedatabase.app';
const file = process.argv[2];
const apply = process.argv.includes('--apply');
if (!file || file.startsWith('--')) {
  console.error('Usage: node scripts/restore.mjs <backup.json> [--apply]');
  process.exit(1);
}

async function call(path, method = 'GET', body) {
  const res = await fetch(`${DB}/${path}.json`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} /${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

const backup = JSON.parse(await readFile(file, 'utf8'));
const current = await call('');
await mkdir('backups', { recursive: true });
const safety = `backups/esc-before-restore-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
await writeFile(safety, JSON.stringify(current));
console.log(`Saved the current state to ${safety}`);

const restored = structuredClone(backup.leaderboard || {});
const carried = [];
for (const [room, entries] of Object.entries(current.leaderboard || {})) {
  for (const [key, e] of Object.entries(entries || {})) {
    if (backup.leaderboard?.[room]?.[key]) continue; // existed at backup time
    const team = String(e.team ?? key).replace(/[.#$\[\]\/]/g, ' ').trim() || key; // characters Firebase keys can't hold
    let name = team;
    for (let n = 2; restored[room]?.[name]; n++) name = `${team} (${n})`;
    (restored[room] ??= {})[name] = { score: e.score, createdAt: e.postedAt ?? e.createdAt ?? Date.now() };
    carried.push(`${room} / ${name} ${e.score}`);
  }
}

console.log(`Times posted since the backup, carried over (${carried.length}):\n  ${carried.join('\n  ') || 'none'}`);
if (!apply) {
  console.log('\nDry run only. Re-run with --apply to restore.');
} else {
  await call('leaderboard', 'PUT', restored);
  await call('latestTeamPosted', 'PUT', backup.latestTeamPosted ?? null);
  await call('latest', 'DELETE');
  await call('photos', 'DELETE');
  console.log('\nRestored. The old site will work as before.');
}
