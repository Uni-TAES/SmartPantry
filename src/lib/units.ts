// US61 - Converts recipe quantities to the unit a pantry product is stored
// in. Units of the same kind (mass, volume, count) can be converted; a recipe
// in cups and a pantry product in grams cannot.

type Dimension = 'mass' | 'volume' | 'count';

interface UnitInfo {
  dimension: Dimension;
  // How much of the base unit (g, ml, unit) one of this unit is.
  factor: number;
}

const UNITS: Record<string, UnitInfo> = {
  mg: { dimension: 'mass', factor: 0.001 },
  g: { dimension: 'mass', factor: 1 },
  kg: { dimension: 'mass', factor: 1000 },
  oz: { dimension: 'mass', factor: 28.35 },
  lb: { dimension: 'mass', factor: 453.59 },
  ml: { dimension: 'volume', factor: 1 },
  cl: { dimension: 'volume', factor: 10 },
  dl: { dimension: 'volume', factor: 100 },
  l: { dimension: 'volume', factor: 1000 },
  tsp: { dimension: 'volume', factor: 5 },
  tbsp: { dimension: 'volume', factor: 15 },
  cup: { dimension: 'volume', factor: 240 },
  'fl oz': { dimension: 'volume', factor: 29.57 },
  unit: { dimension: 'count', factor: 1 },
};

const ALIASES: Record<string, string> = {
  milligram: 'mg',
  gram: 'g',
  gr: 'g',
  kilogram: 'kg',
  kilo: 'kg',
  ounce: 'oz',
  pound: 'lb',
  milliliter: 'ml',
  millilitre: 'ml',
  liter: 'l',
  litre: 'l',
  lt: 'l',
  teaspoon: 'tsp',
  tablespoon: 'tbsp',
  tb: 'tbsp',
  tbs: 'tbsp',
  'fluid ounce': 'fl oz',
  // A count of items: "2 eggs", "3 large", "1 unit".
  '': 'unit',
  un: 'unit',
  piece: 'unit',
  pc: 'unit',
  pcs: 'unit',
  each: 'unit',
  whole: 'unit',
  large: 'unit',
  medium: 'unit',
  small: 'unit',
  serving: 'unit',
};

export function normalizeUnit(unit: string | undefined): string | null {
  const value = (unit ?? '').trim().toLowerCase().replace(/\.$/, '');

  for (const candidate of [value, value.replace(/e?s$/, ''), value.replace(/s$/, '')]) {
    if (UNITS[candidate]) return candidate;
    if (candidate in ALIASES) return ALIASES[candidate]!;
  }

  return null;
}

// The amount in the target unit, or null when the units are not the same kind.
export function convertAmount(
  amount: number,
  from: string | undefined,
  to: string | undefined,
): number | null {
  const fromUnit = normalizeUnit(from);
  const toUnit = normalizeUnit(to);

  if (!fromUnit || !toUnit) return null;

  const source = UNITS[fromUnit]!;
  const target = UNITS[toUnit]!;

  if (source.dimension !== target.dimension) return null;

  return (amount * source.factor) / target.factor;
}

export function roundQuantity(value: number): number {
  return Math.round(value * 100) / 100;
}
