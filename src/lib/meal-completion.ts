import type { Product } from '@/schemas/product';
import type { RecipeIngredient } from '@/types/recipe';
import { matchesPantryName } from '@/lib/pantry-ingredients';
import { convertAmount, roundQuantity } from '@/lib/units';

// US45 - One line of the meal completion summary.
export interface ConsumptionItem {
  key: string;
  name: string;
  // The pantry product this ingredient is taken from, if the user has it.
  productId: string | null;
  productName: string | null;
  available: number | null;
  // Consumed quantity, as typed by the user, in `unit`.
  consumed: string;
  // Pantry products use their own unit; other ingredients the recipe's.
  unit: string;
  // False when the recipe quantity could not be converted to the pantry unit,
  // so the user has to enter how much was used.
  converted: boolean;
}

export interface StockChanges {
  updates: { id: string; quantity: string }[];
  removals: string[];
  shortages: string[];
}

function formatNumber(value: number): string {
  return String(roundQuantity(value));
}

// US45 - The summary lists every recipe ingredient. Ingredients in the pantry
// start with the recipe quantity converted to the product's unit.
export function buildConsumptionItems(
  ingredients: RecipeIngredient[],
  products: Product[],
): ConsumptionItem[] {
  return ingredients.map((ingredient, index) => {
    const product = products.find((candidate) =>
      matchesPantryName(ingredient.name, candidate.name),
    );
    const key = `${ingredient.id ?? ingredient.name}-${index}`;

    if (!product) {
      return {
        key,
        name: ingredient.name,
        productId: null,
        productName: null,
        available: null,
        consumed: ingredient.amount ? formatNumber(ingredient.amount) : '',
        unit: ingredient.unit ?? '',
        converted: true,
      };
    }

    const amount = ingredient.amount
      ? convertAmount(ingredient.amount, ingredient.unit, product.measurementUnit)
      : null;

    return {
      key,
      name: ingredient.name,
      productId: product.id,
      productName: product.name,
      available: Number(product.quantity),
      consumed: amount === null ? '0' : formatNumber(amount),
      unit: product.measurementUnit,
      converted: amount !== null,
    };
  });
}

// US58 - A consumed quantity must be zero or a positive number.
export function validateConsumed(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) return 'Enter the quantity used.';
  if (!/^\d+(?:\.\d+)?$/.test(trimmed)) return 'Use a number equal to or greater than 0.';

  return null;
}

// US61 - What happens to each pantry product when the meal is confirmed.
// Ingredients taken from the same product are added together; a product that
// reaches zero is removed, and asking for more than is available empties it
// instead of going negative.
export function computeStockChanges(
  items: ConsumptionItem[],
  products: Product[],
): StockChanges {
  const consumedByProduct = new Map<string, number>();

  for (const item of items) {
    if (!item.productId || validateConsumed(item.consumed)) continue;

    consumedByProduct.set(
      item.productId,
      (consumedByProduct.get(item.productId) ?? 0) + Number(item.consumed),
    );
  }

  const changes: StockChanges = { updates: [], removals: [], shortages: [] };

  for (const [id, consumed] of consumedByProduct) {
    const product = products.find((candidate) => candidate.id === id);

    if (!product || consumed <= 0) continue;

    const remaining = roundQuantity(Number(product.quantity) - consumed);

    if (remaining < 0) changes.shortages.push(product.name);

    if (remaining <= 0) {
      changes.removals.push(id);
    } else {
      changes.updates.push({ id, quantity: formatNumber(remaining) });
    }
  }

  return changes;
}
