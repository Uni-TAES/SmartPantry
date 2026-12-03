import type { Recipe, RecipeIngredient } from '@/types/recipe';

import type {
  SpoonacularRecipe,
  SpoonacularRecipeInformation,
} from './spoonacular.schema';

// Spoonacular returns the summary as HTML; we only display plain text.
export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function uniqueNames(ingredients: { name: string }[]): string[] {
  return [...new Set(ingredients.map((ingredient) => ingredient.name))];
}

function mapIngredient(ingredient: {
  id?: number;
  name: string;
  amount?: number;
  unit?: string;
  image?: string | null;
}): RecipeIngredient {
  return {
    id: ingredient.id,
    name: ingredient.name,
    amount: ingredient.amount,
    unit: ingredient.unit,
    image: ingredient.image ?? undefined,
  };
}

export function mapSpoonacularRecipe(
  recipe: SpoonacularRecipe,
): Recipe {
  // `unusedIngredients` are pantry products the recipe does NOT use,
  // so they are not part of the recipe's ingredients.
  const ingredients = [
    ...recipe.usedIngredients,
    ...recipe.missedIngredients,
  ];

  return {
    id: String(recipe.id),
    title: recipe.title,
    image: recipe.image,
    summary: recipe.summary ? stripHtml(recipe.summary) : undefined,
    sourceUrl: recipe.sourceUrl,
    readyInMinutes: recipe.readyInMinutes,
    servings: recipe.servings,
    usedIngredients: uniqueNames(recipe.usedIngredients),
    missingIngredients: uniqueNames(recipe.missedIngredients),
    ingredients: ingredients.map(mapIngredient),
  };
}

export function mapSpoonacularRecipeInformation(
  recipe: SpoonacularRecipeInformation,
): Recipe {
  return {
    id: String(recipe.id),
    title: recipe.title,
    image: recipe.image,
    summary: recipe.summary ? stripHtml(recipe.summary) : undefined,
    sourceUrl: recipe.sourceUrl,
    readyInMinutes: recipe.readyInMinutes,
    servings: recipe.servings,
    // Which ingredients the user has depends on the pantry, not on the API.
    usedIngredients: [],
    missingIngredients: [],
    ingredients: recipe.extendedIngredients.map(mapIngredient),
  };
}
