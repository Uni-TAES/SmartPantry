import { getRecipeProvider, MISSING_API_KEY_MESSAGE } from '@/adapters/recipes';
import { useOfflineRecipeStore } from '@/stores/offlineRecipe';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { Recipe } from '@/types/recipe';

export async function getRecipeById(id: string): Promise<Recipe> {
  const offlineStore = useOfflineRecipeStore();

  // Always prioritize locally stored recipes.
  const offlineRecipe = offlineStore.getRecipeById(id);

  if (offlineRecipe) {
    return offlineRecipe;
  }


  // Fall back to the online provider.
  const provider = getRecipeProvider();
  if (!provider)
    throw new Error(MISSING_API_KEY_MESSAGE)
  const recipe = await provider!.getById(id);

  // Cache the complete recipe if it is already saved.
  const recipeBookStore = useRecipeBookStore();

  if (recipeBookStore.getRecipeById(id)) {
    offlineStore.saveRecipe(recipe);
  }

  return recipe;
}
