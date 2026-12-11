
import { getRecipeProvider, MISSING_API_KEY_MESSAGE } from '@/adapters/recipes';
import { useOfflineRecipeStore } from '@/stores/offlineRecipe';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { Recipe } from '@/types/recipe';

export type RecipeSource = 'spoonacular' | 'ai';

export async function getRecipeById(
  id: string,
  source?: RecipeSource,
): Promise<Recipe> {
  const offlineStore = useOfflineRecipeStore();

  // Locally stored recipes take priority, regardless of their source.
  const offlineRecipe = offlineStore.getRecipeById(id);

  if (offlineRecipe) {
    return offlineRecipe;
  }

  const isAiRecipe =
    source === 'ai' ||
    id.startsWith('ai:') ||
    id.startsWith('generated-');

  if (isAiRecipe) {
    // Sous-Chef recipes may already exist in the persisted recipe book,
    // even if their offline copy is missing.
    const savedRecipe = useRecipeBookStore().getRecipeById(id);

    if (savedRecipe) {
      offlineStore.saveRecipe(savedRecipe);
      return savedRecipe;
    }

    throw new Error(`AI-generated recipe "${id}" is not available offline.`);
  }

  // Legacy recipes without a source are treated as Spoonacular recipes.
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
