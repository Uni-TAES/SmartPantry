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
