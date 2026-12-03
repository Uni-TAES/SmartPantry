import { createSpoonacularAdapter } from './spoonacular/spoonacular.adapter';
import type { RecipeProvider } from './recipe-provider';

// Returns the recipe provider, or null when the API key is not configured.
export function getRecipeProvider(): RecipeProvider | null {
  const apiKey = import.meta.env.VITE_SPOONACULAR_API_KEY;

  return apiKey ? createSpoonacularAdapter(apiKey) : null;
}

export const MISSING_API_KEY_MESSAGE =
  'The recipe service is not configured. Check the Spoonacular API key in your .env.local file.';
