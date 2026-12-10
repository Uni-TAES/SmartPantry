import { getRecipeProvider, MISSING_API_KEY_MESSAGE } from '@/adapters/recipes';
import { useOfflineRecipeStore } from '@/stores/offlineRecipe';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { Recipe } from '@/types/recipe';

export async function getRecipeById(id: string): Promise<Recipe> {
  const offlineStore = useOfflineRecipeStore();

  const offlineRecipe = offlineStore.getRecipeById(id);

  if (offlineRecipe) {
    return offlineRecipe;
  }

  // AI recipes must already exist in offline storage.
  // Never send an AI-generated ID to Spoonacular.
  if (id.startsWith('ai:')) {
    throw new Error(
      `AI-generated recipe "${id}" is not available offline.`,
    );
  }

  const provider = getRecipeProvider();

  if (!provider) {
    throw new Error(MISSING_API_KEY_MESSAGE);
  }

  const recipe = await provider.getById(id);

  // Cache the complete recipe if it is already saved.
  const recipeBookStore = useRecipeBookStore();

  if (recipeBookStore.getRecipeById(id)) {
    offlineStore.saveRecipe(recipe);
  }

  return recipe;
}