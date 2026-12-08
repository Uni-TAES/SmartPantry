import { createSpoonacularAdapter } from './spoonacular/spoonacular.adapter';
import type { RecipeProvider } from './recipe-provider';
import { SpoonacularApiError } from './spoonacular/spoonacular.client';

// Returns the recipe provider, or null when the API key is not configured.
export function getRecipeProvider(): RecipeProvider | null {
  const apiKey = import.meta.env.VITE_SPOONACULAR_API_KEY;

  return apiKey ? createSpoonacularAdapter(apiKey) : null;
}

export const MISSING_API_KEY_MESSAGE =
  'The recipe service is not configured. Check the Spoonacular API key in your .env.local file.';

// Spoonacular answers 402 when the daily points limit of the plan is used up.
export function getRecipeErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message === MISSING_API_KEY_MESSAGE) {
    return MISSING_API_KEY_MESSAGE;
  }

  if (error instanceof SpoonacularApiError && error.status === 402) {
    return 'The daily limit of recipe searches has been reached. Please try again tomorrow.';
  }

  return fallback;
}
