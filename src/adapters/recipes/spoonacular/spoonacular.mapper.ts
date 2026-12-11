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
  inPantry?: boolean;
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
    inPantry: ingredient.inPantry,
  };
}

export function mapSpoonacularRecipe(
  recipe: SpoonacularRecipe,
): Recipe {
  // `unusedIngredients` are pantry products the recipe does NOT use,
  // so they are not part of the recipe's ingredients.
  // Spoonacular already matched the recipe against the pantry:
  // used = the user has it, missed = the user needs to buy it.
  const ingredients = [
    ...recipe.usedIngredients.map((ingredient) => ({ ...ingredient, inPantry: true })),
    ...recipe.missedIngredients.map((ingredient) => ({ ...ingredient, inPantry: false })),
  ];

  return {
    id: String(recipe.id),
    source: 'spoonacular',
    title: recipe.title,
    image: recipe.image,
    summary: recipe.summary ? stripHtml(recipe.summary) : undefined,
    sourceUrl: recipe.sourceUrl,
    readyInMinutes: recipe.readyInMinutes,
    servings: recipe.servings,
    ingredients: cleanIngredients(ingredients).map(mapIngredient),
    steps: [],
  };
}

function toDurationSeconds(
  length?: { number: number; unit: string } | null,
): number | undefined {
  if (!length) return undefined;

  switch (length.unit.trim().toLowerCase()) {
    case 'second':
    case 'seconds':
    case 'sec':
    case 'secs':
      return length.number;
    case 'minute':
    case 'minutes':
    case 'min':
    case 'mins':
      return length.number * 60;
    case 'hour':
    case 'hours':
    case 'hr':
    case 'hrs':
      return length.number * 3600;
    default:
      return undefined;
  }
}

export function mapSpoonacularRecipeInformation(
  recipe: SpoonacularRecipeInformation,
): Recipe {
  return {
    id: String(recipe.id),
    source: 'spoonacular',
    title: recipe.title,
    image: recipe.image,
    summary: recipe.summary ? stripHtml(recipe.summary) : undefined,
    sourceUrl: recipe.sourceUrl,
    readyInMinutes: recipe.readyInMinutes,
    servings: recipe.servings,
    ingredients: cleanIngredients(recipe.extendedIngredients).map(mapIngredient),
    steps: recipe.analyzedInstructions.flatMap((instruction) => instruction.steps).map((step) => ({
      number: step.number,
      instruction: step.step,
      ingredients: step.ingredients.map((ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        amount: ingredient.amount,
        unit: ingredient.unit,
      })),
      durationSeconds: toDurationSeconds(step.length),
    })),
  };
}