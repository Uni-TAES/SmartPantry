import type { Recipe } from '@/types/recipe';

import type { SpoonacularRecipe } from './spoonacular.schema';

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

export function mapSpoonacularRecipe(
  recipe: SpoonacularRecipe,
): Recipe {
  const ingredients = [
    ...recipe.usedIngredients,
    ...recipe.missedIngredients,
    ...recipe.unusedIngredients,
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
    ingredients: ingredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.name,
      amount: ingredient.amount,
      unit: ingredient.unit,
      image: ingredient.image,
    })),
  };
}
