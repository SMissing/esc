import { describe, expect, it } from 'vitest';
import { buildRoom, ordinal, recentPosts } from './standings';

const raw = {
  'Old Team': { score: '40:00', createdAt: 1 },
  abc: { team: 'New Team', seconds: 2400, postedAt: 5 },
  'Fast ': { score: '29:47', createdAt: 2, photo: 'data:...' },
  'Over': { score: '61:00', createdAt: 3 },
  'Bad': { score: '54', createdAt: 4 },
  'Exactly': { score: '60:00', createdAt: 6 },
};

describe('buildRoom', () => {
  const room = buildRoom(raw);

  it('ranks by time with ties sharing a place', () => {
    expect(room.ranked.map(e => [e.team, e.place])).toEqual([
      ['Fast', 1], ['Old Team', 2], ['New Team', 2], ['Exactly', 4],
    ]);
  });
  it('lists times over 60:00 separately, unranked', () => {
    expect(room.over.map(e => e.team)).toEqual(['Over']);
  });
  it('keeps unreadable times aside for checking', () => {
    expect(room.invalid.map(e => e.team)).toEqual(['Bad']);
  });
  it('averages ranked times only', () => {
    expect(room.average).toBe((1787 + 2400 + 2400 + 3600) / 4);
  });
  it('supports legacy keys and new auto-id entries', () => {
    expect(room.ranked.find(e => e.team === 'New Team').id).toBe('abc');
    expect(room.ranked.find(e => e.team === 'Old Team').postedAt).toBe(1);
  });
  it('handles an empty room', () => {
    expect(buildRoom(undefined)).toMatchObject({ ranked: [], over: [], average: null });
  });
});

describe('ordinal', () => {
  it.each([[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [11, '11th'], [12, '12th'], [13, '13th'], [21, '21st'], [122, '122nd']])(
    '%i -> %s', (n, s) => expect(ordinal(n)).toBe(s));
});

describe('recentPosts', () => {
  it('returns the newest posts across rooms', () => {
    const rooms = { Cabin: buildRoom(raw), Circus: buildRoom({ x: { team: 'Z', seconds: 100, postedAt: 99 } }) };
    expect(recentPosts(rooms, 2).map(e => [e.room, e.team])).toEqual([['Circus', 'Z'], ['Cabin', 'Exactly']]);
  });
});
