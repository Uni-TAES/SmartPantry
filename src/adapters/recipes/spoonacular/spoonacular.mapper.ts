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

type SpoonacularIngredient = {
  id?: number;
  name: string;
  amount?: number;
  unit?: string;
  image?: string | null;
};

// Spoonacular marks recipe lines it could not recognise (e.g. "other things
// needed") with a negative id. They are not real ingredients, so drop them,
// and keep only the first entry of an ingredient listed more than once.
function cleanIngredients(
  ingredients: SpoonacularIngredient[],
): SpoonacularIngredient[] {
  const seen = new Set<string>();

  return ingredients.filter((ingredient) => {
    const key = ingredient.name.trim().toLowerCase();

    if ((ingredient.id ?? 0) < 0 || !key || seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

function mapIngredient(ingredient: SpoonacularIngredient): RecipeIngredient {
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
    ingredients: cleanIngredients(ingredients).map(mapIngredient),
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
    ingredients: cleanIngredients(recipe.extendedIngredients).map(mapIngredient),
  };
}
