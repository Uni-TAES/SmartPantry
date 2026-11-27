
import type { Recipe, RecipeSearchFilters } from '@/types/recipe';

export interface RecipeProvider {
  search(filters: RecipeSearchFilters): Promise<Recipe[]>;
}