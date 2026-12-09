import { describe, expect, it } from 'vitest';
import type { Product } from '@/schemas/product';
import {
  buildConsumptionItems,
  computeStockChanges,
  validateConsumed,
} from '../meal-completion';

function product(overrides: Partial<Product>): Product {
  return {
    id: 'p1',
    name: 'Rice',
    storage: 'Pantry',
    quantity: '1',
    measurementUnit: 'kg',
    expirationDate: null,
    ...overrides,
  };
}

describe('meal completion', () => {
  it('lists every ingredient with the quantity in the pantry unit', () => {
    const items = buildConsumptionItems(
      [
        { id: 1, name: 'rice', amount: 200, unit: 'g' },
        { id: 2, name: 'saffron', amount: 1, unit: 'pinch' },
      ],
      [product({})],
    );

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      name: 'rice',
      productId: 'p1',
      consumed: '0.2',
      unit: 'kg',
      converted: true,
    });
    expect(items[1]).toMatchObject({ name: 'saffron', productId: null, consumed: '1', unit: 'pinch' });
  });

  it('asks for a quantity when the units cannot be converted', () => {
    const [item] = buildConsumptionItems(
      [{ id: 1, name: 'rice', amount: 1, unit: 'cup' }],
      [product({})],
    );

    expect(item).toMatchObject({ consumed: '0', unit: 'kg', converted: false });
  });

  it('does not take derived products from the pantry', () => {
    const [item] = buildConsumptionItems(
      [{ id: 1, name: 'chicken broth', amount: 1, unit: 'cup' }],
      [product({ name: 'Chicken' })],
    );

    expect(item?.productId).toBeNull();
  });

  it('accepts zero or positive numbers only', () => {
    expect(validateConsumed('0')).toBeNull();
    expect(validateConsumed('1.5')).toBeNull();
    expect(validateConsumed('')).not.toBeNull();
    expect(validateConsumed('-1')).not.toBeNull();
    expect(validateConsumed('abc')).not.toBeNull();
  });

  it('updates, removes and flags shortages using the confirmed quantities', () => {
    const products = [
      product({ id: 'rice', quantity: '1' }),
      product({ id: 'eggs', name: 'Eggs', quantity: '2', measurementUnit: 'units' }),
      product({ id: 'milk', name: 'Milk', quantity: '1', measurementUnit: 'l' }),
    ];
    const items = buildConsumptionItems(
      [
        { id: 1, name: 'rice', amount: 200, unit: 'g' },
        { id: 2, name: 'eggs', amount: 2, unit: '' },
        { id: 3, name: 'milk', amount: 2, unit: 'l' },
      ],
      products,
    );
    items[0]!.consumed = '0.3';

    expect(computeStockChanges(items, products)).toEqual({
      updates: [{ id: 'rice', quantity: '0.7' }],
      removals: ['eggs', 'milk'],
      shortages: ['Milk'],
    });
  });

  it('adds up ingredients taken from the same product', () => {
    const products = [product({ quantity: '1' })];
    const items = buildConsumptionItems(
      [
        { id: 1, name: 'rice', amount: 200, unit: 'g' },
        { id: 1, name: 'rice', amount: 300, unit: 'g' },
      ],
      products,
    );

    expect(computeStockChanges(items, products).updates).toEqual([{ id: 'p1', quantity: '0.5' }]);
  });
});
