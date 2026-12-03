
import type { Recipe } from './recipe';

export interface RecipeBook {
  recipes: (Recipe & { preparationCount: number })[];
}


