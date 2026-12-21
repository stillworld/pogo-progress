import { levenshtein } from './levenshtein';

describe('levenshtein', () => {
  it('returns 0 for identical strings', () => {
    expect(levenshtein('Stillworld', 'Stillworld')).toBe(0);
  });

  it('is case-insensitive', () => {
    expect(levenshtein('Stillworld', 'STILLWORLD')).toBe(0);
    expect(levenshtein('abc', 'ABC')).toBe(0);
    expect(levenshtein('Stillworld', 'StillWorld')).toBe(0);
  });

  it('returns the other string length when one is empty', () => {
    expect(levenshtein('', 'abc')).toBe(3);
    expect(levenshtein('abc', '')).toBe(3);
    expect(levenshtein('', '')).toBe(0);
  });

  it('counts a single substitution', () => {
    expect(levenshtein('PAN', 'P4N')).toBe(1);
  });

  it('counts a single insertion', () => {
    expect(levenshtein('Stillworld', 'Stillworldd')).toBe(1);
  });

  it('counts a single deletion', () => {
    expect(levenshtein('Stillworld', 'Stillword')).toBe(1);
  });

  it('is symmetric', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(levenshtein('sitting', 'kitten'));
    expect(levenshtein('kitten', 'sitting')).toBe(3);
  });

  it('handles multi-edit differences typical of OCR misreads', () => {
    expect(levenshtein('Stillworld', 'Stillwor1d')).toBe(1);
    expect(levenshtein('Stillworld', 'Stillwo1rd')).toBe(2);
    expect(levenshtein('Stlllworld', 'Stillworld')).toBe(1);
    expect(levenshtein('PAN', 'Stillworld')).toBeGreaterThan(3);
  });
});
