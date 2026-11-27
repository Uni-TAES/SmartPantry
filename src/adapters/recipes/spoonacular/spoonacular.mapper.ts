
import type { Recipe } from '@/types/recipe';

import type { SpoonacularRecipe } from './spoonacular.schema';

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
    ingredients: ingredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.name,
      amount: ingredient.amount,
      unit: ingredient.unit,
      image: ingredient.image,
    })),
  };
}
