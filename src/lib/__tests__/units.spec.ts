import { describe, expect, it } from 'vitest';
import { convertAmount, normalizeUnit } from '../units';

describe('units', () => {
  it('recognises common spellings and plurals', () => {
    expect(normalizeUnit('Grams')).toBe('g');
    expect(normalizeUnit('kg')).toBe('kg');
    expect(normalizeUnit('tablespoons')).toBe('tbsp');
    expect(normalizeUnit('cups')).toBe('cup');
    expect(normalizeUnit('liters')).toBe('l');
    expect(normalizeUnit('')).toBe('unit');
    expect(normalizeUnit('units')).toBe('unit');
    expect(normalizeUnit('large')).toBe('unit');
    expect(normalizeUnit('bunch')).toBeNull();
  });

  it('converts between units of the same kind', () => {
    expect(convertAmount(500, 'g', 'kg')).toBe(0.5);
    expect(convertAmount(2, 'tbsp', 'ml')).toBe(30);
    expect(convertAmount(3, '', 'units')).toBe(3);
  });

  it('does not convert between different kinds of unit', () => {
    expect(convertAmount(1, 'cup', 'g')).toBeNull();
    expect(convertAmount(2, 'units', 'kg')).toBeNull();
  });
});
