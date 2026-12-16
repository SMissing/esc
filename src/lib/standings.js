import { HOUR, parseTime } from './time';

// Turns one room's raw Firebase data into display-ready standings.
// Handles both the legacy shape ({ [teamName]: { score: "MM:SS", createdAt } })
// and the new one ({ [autoId]: { team, seconds, postedAt } }).
export function buildRoom(raw) {
  const entries = Object.entries(raw || {}).map(([id, e]) => ({
    id,
    team: String(e?.team ?? id).trim(),
    seconds: parseTime(e?.seconds ?? e?.score),
    postedAt: e?.postedAt ?? e?.createdAt ?? 0,
  }));

  const valid = entries.filter(e => e.seconds !== null).sort((a, b) => a.seconds - b.seconds || a.postedAt - b.postedAt);
  const ranked = valid.filter(e => e.seconds <= HOUR);
  const over = valid.filter(e => e.seconds > HOUR);
  const invalid = entries.filter(e => e.seconds === null);

  let place = 0;
  ranked.forEach((e, i) => {
    if (i === 0 || e.seconds !== ranked[i - 1].seconds) place = i + 1;
    e.place = place;
  });

  const average = ranked.length ? ranked.reduce((sum, e) => sum + e.seconds, 0) / ranked.length : null;
  return { ranked, over, invalid, average };
}

export function buildAll(leaderboard, roomKeys) {
  return Object.fromEntries(roomKeys.map(k => [k, buildRoom(leaderboard?.[k])]));
}

// Where a new time would land among the ranked entries (ties share the place).
export function placeFor(room, seconds) {
  return room.ranked.filter(e => e.seconds < seconds).length + 1;
}

export function recentPosts(rooms, count = 4) {
  return Object.entries(rooms)
    .flatMap(([room, r]) => [...r.ranked, ...r.over, ...r.invalid].map(e => ({ ...e, room })))
    .sort((a, b) => b.postedAt - a.postedAt)
    .slice(0, count);
}

export function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return n + (teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
}
