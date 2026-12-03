import type { Product } from "@/schemas/product";
import { unitSchema } from "@/schemas/shoppingItem";
import type { NewShoppingItem } from "@/stores/shoppingList";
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

function matchesWords(ingredient: string[], pantry: string[]): boolean {
  return containsAllWords(ingredient, pantry) || containsAllWords(pantry, ingredient);
}

// US10 - Compares whole words, ignoring case and plurals, so "Egg" matches
// "large eggs" and "Milk" matches "whole milk", but "Egg" does not match
// "eggplant".
export function isInPantry(
  ingredientName: string,
  pantryIngredients: string[],
): boolean {
  const ingredient = toWords(ingredientName);

  return pantryIngredients.some((pantryName) =>
    matchesWords(ingredient, toWords(pantryName)),
  );
}

// Words that turn an ingredient into a different product: having "Chicken"
// does not mean having "chicken broth", nor "Milk" "coconut milk".
const DERIVED_PRODUCT_WORDS = toWords(
  "broth stock bouillon soup gravy sauce powder cream butter extract flavoring coconut",
);

// US10 - Whether the user has a recipe ingredient. Spoonacular's match
// (`inPantry`) is trusted when it says the user has it. Spoonacular only
// matches identical ingredients, so "Chicken" does not match "boned chicken";
// the name comparison catches those, unless the ingredient is a derived
// product the pantry product does not name.
export function hasIngredient(
  ingredient: Pick<RecipeIngredient, "name" | "inPantry">,
  pantryIngredients: string[],
): boolean {
  if (ingredient.inPantry) return true;

  const words = toWords(ingredient.name);

  return pantryIngredients.some((pantryName) => {
    const pantry = toWords(pantryName);

    return (
      matchesWords(words, pantry) &&
      !words.some((word) => DERIVED_PRODUCT_WORDS.includes(word) && !pantry.includes(word))
    );
  });
}

// US10 - Splits a recipe's ingredients into the ones the user has and the
// ones missing. Cards and the recipe page both use hasIngredient, so they
// always agree.
export function splitIngredientsByPantry<
  T extends Pick<RecipeIngredient, "name" | "inPantry">,
>(ingredients: T[], pantryIngredients: string[]): { inPantry: T[]; missing: T[] } {
  const inPantry: T[] = [];
  const missing: T[] = [];

  for (const ingredient of ingredients) {
    (hasIngredient(ingredient, pantryIngredients) ? inPantry : missing).push(ingredient);
  }

  return { inPantry, missing };
}

// US23 - The recipe ingredients the user has that match a pantry product
// expiring soon (the same 48-hour rule as the expiration alerts).
export function findExpiringIngredients<T extends Pick<RecipeIngredient, "name">>(
  ingredientsInPantry: T[],
  expiringPantryIngredients: string[],
): T[] {
  if (!expiringPantryIngredients.length) return [];

  return ingredientsInPantry.filter((ingredient) =>
    isInPantry(ingredient.name, expiringPantryIngredients),
  );
}

// US23 - Recipes that use more expiring ingredients come first; the others
// keep the order the recipe API returned them in.
export function rankByExpiringIngredients<T extends { expiring: unknown[] }>(
  recipes: T[],
): T[] {
  return recipes
    .map((recipe, index) => ({ recipe, index }))
    .sort(
      (a, b) =>
        b.recipe.expiring.length - a.recipe.expiring.length || a.index - b.index,
    )
    .map(({ recipe }) => recipe);
}

// US23 - Recipes for the expiring products first, then the pantry search,
// without repeating a recipe that came back from both.
export function mergeRecipeResults<T extends { id: string }>(
  first: T[],
  second: T[],
  limit: number,
): T[] {
  const seen = new Set<string>();

  return [...first, ...second]
    .filter((recipe) => {
      if (seen.has(recipe.id)) return false;

      seen.add(recipe.id);
      return true;
    })
    .slice(0, limit);
}

// US55 - Turn recipe ingredients into shopping list items, keeping the
// recipe's name, quantity and unit. A unit the shopping list would reject
// (no quantity, or not plain text) is dropped so the whole action still works.
export function toShoppingItems(
  ingredients: Pick<RecipeIngredient, "name" | "amount" | "unit">[],
): NewShoppingItem[] {
  return ingredients.map((ingredient) => {
    const quantity =
      ingredient.amount && ingredient.amount > 0
        ? Math.round(ingredient.amount * 100) / 100
        : null;

    const unit = (ingredient.unit ?? "").trim();
    const validUnit = quantity !== null && unitSchema.safeParse(unit).success;

    return {
      name: ingredient.name,
      quantity,
      unit: validUnit ? unit : "",
    };
  });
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
