import type { Recipe } from './recipe';

export interface SavedRecipe extends Recipe {
  preparationCount: number;
}

export interface RecipeCollection {
  id: string;
  name: string;
  recipeIds: string[];
}

export interface RecipeBook {
  recipes: SavedRecipe[];
  collections: RecipeCollection[];
}