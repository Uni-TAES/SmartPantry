import type { Product } from "@/schemas/product";

// US10 - Turn the current pantry stock into a list of unique ingredient
// names that can be sent to the recipe API.
export function getPantryIngredients(products: Product[]): string[] {
  const seen = new Set<string>();
  const ingredients: string[] = [];

  for (const product of products) {
    const name = product.name.trim();
    const key = name.toLowerCase();

    if (!name || seen.has(key)) continue;

    seen.add(key);
    ingredients.push(name);
  }

  return ingredients;
}

// US10 - A recipe ingredient counts as "in the pantry" when one name
// contains the other, e.g. "eggs" / "Egg" or "whole milk" / "Milk".
export function isInPantry(
  ingredientName: string,
  pantryIngredients: string[],
): boolean {
  const ingredient = ingredientName.trim().toLowerCase();

  if (!ingredient) return false;

  return pantryIngredients.some((pantryName) => {
    const name = pantryName.trim().toLowerCase();

    return !!name && (ingredient.includes(name) || name.includes(ingredient));
  });
}

// US10 - Split a recipe's ingredients into the ones the user has and the
// ones they would need to buy. Used by the recipe cards and the recipe page
// so both always show the same numbers.
export function splitIngredientsByPantry(
  ingredients: { name: string }[],
  pantryIngredients: string[],
): { inPantry: string[]; missing: string[] } {
  const inPantry: string[] = [];
  const missing: string[] = [];

  for (const { name } of ingredients) {
    (isInPantry(name, pantryIngredients) ? inPantry : missing).push(name);
  }

  return { inPantry, missing };
}
