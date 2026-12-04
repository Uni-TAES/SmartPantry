
import type { z } from 'zod';

import type {
  recipeIngredientSchema,
  recipeSchema,
  recipeSearchFiltersSchema,
} from '@/schemas/recipe';

export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
export type RecipeSearchFilters = z.infer<typeof recipeSearchFiltersSchema>;