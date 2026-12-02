import { describe, expect, it } from 'vitest';
import {
  dayRange,
  matchesPeriod,
  parseDayFilter,
  parsePeriodFilter,
  relativeDayWord,
} from '@/lib/domain/discover-time';

// 2026-12-02 10:00 เวลาไทย
const now = new Date('2026-12-02T03:00:00Z');
const bkk = (local: string): string => new Date(`${local}+07:00`).toISOString();

describe('dayRange', () => {
  it('today starts now and ends at Bangkok midnight, not UTC midnight', () => {
    expect(dayRange('today', now)).toEqual({
      from: now.toISOString(),
      to: bkk('2026-12-03T00:00:00'),
    });
  });

  it('today keeps a 06:00 session that is still "yesterday" in UTC', () => {
    const lateNight = new Date(bkk('2026-12-02T01:00:00'));
    const { from, to } = dayRange('today', lateNight);
    const sixAm = bkk('2026-12-02T06:00:00');
    expect(sixAm >= from && sixAm < to).toBe(true);
  });

  it('tomorrow covers the whole next Bangkok day', () => {
    expect(dayRange('tomorrow', now)).toEqual({
      from: bkk('2026-12-03T00:00:00'),
      to: bkk('2026-12-04T00:00:00'),
    });
  });

  it('week spans seven Bangkok days from today', () => {
    expect(dayRange('week', now).to).toBe(bkk('2026-12-09T00:00:00'));
  });
});

describe('matchesPeriod', () => {
  it('morning and afternoon split at noon and stop at 17:00', () => {
    expect(matchesPeriod(bkk('2026-12-02T11:30:00'), bkk('2026-12-02T13:00:00'), 'morning')).toBe(true);
    expect(matchesPeriod(bkk('2026-12-02T12:00:00'), bkk('2026-12-02T14:00:00'), 'morning')).toBe(false);
    expect(matchesPeriod(bkk('2026-12-02T12:00:00'), bkk('2026-12-02T14:00:00'), 'afternoon')).toBe(true);
    expect(matchesPeriod(bkk('2026-12-02T17:00:00'), bkk('2026-12-02T18:00:00'), 'afternoon')).toBe(false);
  });

  it('offpeak keeps a session ending exactly at 19:00', () => {
    expect(matchesPeriod(bkk('2026-12-02T17:00:00'), bkk('2026-12-02T19:00:00'), 'offpeak')).toBe(true);
  });

  it('offpeak drops anything touching 19:00–23:00', () => {
    expect(matchesPeriod(bkk('2026-12-02T18:00:00'), bkk('2026-12-02T20:00:00'), 'offpeak')).toBe(false);
    expect(matchesPeriod(bkk('2026-12-02T22:30:00'), bkk('2026-12-03T00:00:00'), 'offpeak')).toBe(false);
  });

  it('offpeak keeps a session starting at 23:00', () => {
    expect(matchesPeriod(bkk('2026-12-02T23:00:00'), bkk('2026-12-03T00:30:00'), 'offpeak')).toBe(true);
  });
});

describe('parse filters', () => {
  it('unknown values mean no filter', () => {
    expect(parseDayFilter('xyz')).toBeUndefined();
    expect(parseDayFilter(undefined)).toBeUndefined();
    expect(parsePeriodFilter('night')).toBeUndefined();
    expect(parseDayFilter('today')).toBe('today');
    expect(parsePeriodFilter('offpeak')).toBe('offpeak');
  });
});

describe('relativeDayWord', () => {
  it('uses Bangkok days', () => {
    expect(relativeDayWord(bkk('2026-12-02T23:30:00'), now)).toBe('วันนี้');
    expect(relativeDayWord(bkk('2026-12-03T06:00:00'), now)).toBe('พรุ่งนี้');
    expect(relativeDayWord(bkk('2026-12-04T06:00:00'), now)).toBeNull();
  });
});
