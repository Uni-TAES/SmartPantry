import type { Product } from "@/schemas/product";
import type { RecipeIngredient } from "@/types/recipe";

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

// "Eggs" -> "egg", "Tomatoes" -> "tomato", "Olive" / "olives" -> "oliv".
function normalizeWord(word: string): string {
  return word.replace(/s$/, "").replace(/e$/, "");
}

function toWords(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(normalizeWord);
}

function containsAllWords(words: string[], required: string[]): boolean {
  return required.length > 0 && required.every((word) => words.includes(word));
}

// US10 - Fallback used when Spoonacular did not tell us whether the user has
// an ingredient. Compares whole words, ignoring case and plurals, so "Egg"
// matches "large eggs" and "Milk" matches "whole milk", but "Egg" does not
// match "eggplant".
export function isInPantry(
  ingredientName: string,
  pantryIngredients: string[],
): boolean {
  const ingredient = toWords(ingredientName);

  return pantryIngredients.some((pantryName) => {
    const pantry = toWords(pantryName);

    return (
      containsAllWords(ingredient, pantry) || containsAllWords(pantry, ingredient)
    );
  });
}

// US10 - Whether the user has each ingredient. Uses Spoonacular's own match
// (`inPantry`, from the search) when there is one, and the name comparison
// otherwise. Cards and the recipe page both use this, so they always agree.
export function splitIngredientsByPantry(
  ingredients: Pick<RecipeIngredient, "name" | "inPantry">[],
  pantryIngredients: string[],
): { inPantry: string[]; missing: string[] } {
  const inPantry: string[] = [];
  const missing: string[] = [];

  for (const ingredient of ingredients) {
    const has = ingredient.inPantry ?? isInPantry(ingredient.name, pantryIngredients);

    (has ? inPantry : missing).push(ingredient.name);
  }

  return { inPantry, missing };
}

// US10 - The recipe page loads the full recipe, which has no pantry match.
// Copy the match Spoonacular gave in the search, by ingredient id (or name).
export function withSearchPantryMatch(
  ingredients: RecipeIngredient[],
  searchIngredients: RecipeIngredient[],
): RecipeIngredient[] {
  return ingredients.map((ingredient) => {
    const match = searchIngredients.find(
      (searched) =>
        (ingredient.id !== undefined && searched.id === ingredient.id) ||
        searched.name.toLowerCase() === ingredient.name.toLowerCase(),
    );

    return match?.inPantry === undefined
      ? ingredient
      : { ...ingredient, inPantry: match.inPantry };
  });
}
