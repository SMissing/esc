import { describe, expect, it } from 'vitest';
import { parseTime, formatTime, digitsToSeconds, formatDigits } from './time';

describe('parseTime', () => {
  it('reads MM:SS strings', () => {
    expect(parseTime('42:15')).toBe(2535);
    expect(parseTime('5:07')).toBe(307);
  });
  it('tolerates stray spaces', () => {
    expect(parseTime('47: 38')).toBe(2858);
  });
  it('reads 3-4 digit strings with a missing colon', () => {
    expect(parseTime('5816')).toBe(3496);
    expect(parseTime('945')).toBe(585);
  });
  it('passes numbers through as seconds', () => {
    expect(parseTime(1990)).toBe(1990);
  });
  it('rejects ambiguous or invalid values', () => {
    expect(parseTime('54')).toBeNull();
    expect(parseTime('42.15')).toBeNull();
    expect(parseTime('42:75')).toBeNull();
    expect(parseTime('')).toBeNull();
    expect(parseTime(undefined)).toBeNull();
  });
});

describe('formatTime', () => {
  it('pads minutes and seconds', () => {
    expect(formatTime(307)).toBe('05:07');
    expect(formatTime(3600)).toBe('60:00');
  });
});

describe('keypad digits', () => {
  it('turns up to four digits into seconds', () => {
    expect(digitsToSeconds('4712')).toBe(2832);
    expect(digitsToSeconds('471')).toBeNull();
    expect(digitsToSeconds('4775')).toBeNull();
    expect(digitsToSeconds('0000')).toBeNull();
  });
  it('formats partial input with the colon added', () => {
    expect(formatDigits('')).toBe('');
    expect(formatDigits('4')).toBe('4');
    expect(formatDigits('471')).toBe('4:71');
    expect(formatDigits('4712')).toBe('47:12');
  });
});
