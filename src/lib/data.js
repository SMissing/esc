import { useEffect, useMemo, useState } from 'react';
import { onValue, push, ref, remove, serverTimestamp, set, update } from 'firebase/database';
import { db } from '../firebase';
import { buildAll } from './standings';
import { formatTime } from './time';
import { ROOM_KEYS } from './rooms';
export { revealState } from './reveal';

function useValue(path) {
  const [state, setState] = useState({ value: null, loaded: false });
  useEffect(() => onValue(ref(db, path), snap => setState({ value: snap.val(), loaded: true })), [path]);
  return state;
}

export function useRooms() {
  const { value, loaded } = useValue('leaderboard');
  const rooms = useMemo(() => buildAll(value, ROOM_KEYS), [value]);
  return { rooms, loaded };
}

export function useLatest() {
  return useValue('latest').value;
}

// Firebase server time, so the TV and tablet agree on when things expire
// even if their own clocks are off.
export function useServerNow(tickMs = 1000) {
  const offset = useValue('.info/serverTimeOffset').value || 0;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), tickMs);
    return () => clearInterval(id);
  }, [tickMs]);
  return now + offset;
}

const entryFields = (team, seconds) => ({ team, seconds, score: formatTime(seconds) });

export async function postTime(room, team, seconds) {
  const entryRef = push(ref(db, `leaderboard/${room}`));
  await set(entryRef, { ...entryFields(team, seconds), postedAt: serverTimestamp() });
  await set(ref(db, 'latest'), { room, id: entryRef.key, team, seconds, postedAt: serverTimestamp(), revealClosedAt: null });
  return entryRef.key;
}

export function closeReveal() {
  return update(ref(db, 'latest'), { revealClosedAt: serverTimestamp() });
}

export async function deleteEntry(room, id, latest) {
  await remove(ref(db, `leaderboard/${room}/${id}`));
  if (latest?.id === id && latest?.room === room) await set(ref(db, 'latest'), null);
}

export async function editEntry(room, id, team, seconds, latest) {
  await update(ref(db, `leaderboard/${room}/${id}`), entryFields(team, seconds));
  if (latest?.id === id && latest?.room === room) await update(ref(db, 'latest'), { team, seconds });
}
