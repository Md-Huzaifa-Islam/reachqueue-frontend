import { describe, expect, it } from 'vitest';

import { qs } from './queries';

describe('query strings', () => {
  it('drops empty values and encodes the rest', () => {
    expect(qs({ q: 'a b', page: 2, label: '', x: undefined, unread: true })).toBe(
      '?q=a+b&page=2&unread=true',
    );
    expect(qs({})).toBe('');
  });
});
