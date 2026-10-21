import { describe, expect, it } from 'vitest';

import { personName, pct, relative, titleCase, windowLabel } from './format';

describe('format helpers', () => {
  it('describes sending windows', () => {
    expect(windowLabel([1, 2, 3, 4, 5], '08:00', '18:00', 'America/New_York')).toBe(
      'Mon–Fri 08:00–18:00 · America/New_York',
    );
    expect(windowLabel([1, 2, 3, 4, 5, 6, 7], '00:00', '00:00')).toBe('Every day, all day');
    expect(windowLabel([2, 4], '09:00', '17:00')).toBe('Tue, Thu 09:00–17:00');
  });

  it('formats relative times', () => {
    const now = Date.parse('2026-10-21T12:00:00Z');
    expect(relative('2026-10-21T11:59:40Z', now)).toBe('just now');
    expect(relative('2026-10-21T11:55:00Z', now)).toBe('5 minutes ago');
    expect(relative('2026-10-21T15:00:00Z', now)).toBe('in 3 hours');
    expect(relative('2026-10-20T12:00:00Z', now)).toBe('yesterday');
  });

  it('formats names, rates and enums', () => {
    expect(personName({ firstName: 'Ana', lastName: null, email: 'a@b.c' })).toBe('Ana');
    expect(personName({ firstName: null, lastName: null, email: 'a@b.c' })).toBe('a@b.c');
    expect(pct(0.0834)).toBe('8.3%');
    expect(titleCase('MEETING_REQUEST')).toBe('Meeting request');
  });
});
