export const ROOMS = [
  { key: 'Cabin', color: '#cc67f4', font: "'Metal Mania', serif" },
  { key: 'Circus', color: '#ff4a47', font: "'Sancreek', serif" },
  { key: 'Labyrinth', color: '#93c72c', font: "'Mountains of Christmas', serif" },
];

export const ROOM_KEYS = ROOMS.map(r => r.key);
export const roomByKey = Object.fromEntries(ROOMS.map(r => [r.key, r]));

// How long the finish-time reveal stays up, and how long the row stays highlighted.
export const REVEAL_MS = 12_000;
export const HIGHLIGHT_MS = 10 * 60_000;
