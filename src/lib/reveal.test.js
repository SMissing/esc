import { describe, expect, it } from 'vitest';
import { revealState } from './reveal';

const posted = { room: 'Cabin', id: 'x', postedAt: 1_000_000, revealClosedAt: null };

describe('revealState', () => {
  it('shows the reveal for 12 seconds after a post', () => {
    expect(revealState(posted, 1_000_000 + 5_000)).toMatchObject({ showReveal: true, highlight: true, revealLeft: 7_000 });
    expect(revealState(posted, 1_000_000 + 12_000).showReveal).toBe(false);
  });
  it('closes early when staff close it, but keeps the highlight', () => {
    expect(revealState({ ...posted, revealClosedAt: 1_002_000 }, 1_000_000 + 3_000)).toMatchObject({ showReveal: false, highlight: true });
  });
  it('drops the highlight after 10 minutes', () => {
    expect(revealState(posted, 1_000_000 + 10 * 60_000).highlight).toBe(false);
  });
  it('shows nothing without a post', () => {
    expect(revealState(null, 5)).toMatchObject({ showReveal: false, highlight: false });
  });
});
