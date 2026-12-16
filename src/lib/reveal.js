import { HIGHLIGHT_MS, REVEAL_MS } from './rooms';

export function revealState(latest, now) {
  if (!latest?.postedAt) return { showReveal: false, highlight: false, revealLeft: 0 };
  const age = now - latest.postedAt;
  const showReveal = !latest.revealClosedAt && age >= 0 && age < REVEAL_MS;
  return {
    showReveal,
    revealLeft: Math.max(0, REVEAL_MS - age),
    highlight: age >= 0 && age < HIGHLIGHT_MS,
  };
}
