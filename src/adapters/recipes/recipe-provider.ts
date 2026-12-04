
import type { Recipe, RecipeSearchFilters } from '@/types/recipe';

export interface RecipeProvider {
  search(filters: RecipeSearchFilters): Promise<Recipe[]>;
  getById(id: string): Promise<Recipe>;
}