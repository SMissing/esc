// Times are stored as whole seconds. Older entries saved a text `score`
// such as "42:15" (sometimes with typos), which parseTime reads.

export const HOUR = 60 * 60;
export const MAX_SECONDS = 99 * 60 + 59;

export function parseTime(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
  if (typeof value !== 'string') return null;
  const t = value.replace(/\s+/g, '');
  let m = t.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) m = t.match(/^(\d{1,2})(\d{2})$/); // "5816" -> 58:16 (missing colon)
  if (!m) return null;
  const mins = Number(m[1]);
  const secs = Number(m[2]);
  if (secs > 59) return null;
  const total = mins * 60 + secs;
  return total > 0 ? total : null;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// Keypad entry: staff type digits only and the colon is added for them.
export function digitsToSeconds(digits) {
  if (!/^\d{4}$/.test(digits)) return null;
  return parseTime(`${digits.slice(0, 2)}:${digits.slice(2)}`);
}

export function formatDigits(digits) {
  return digits.length > 2 ? `${digits.slice(0, -2)}:${digits.slice(-2)}` : digits;
}
