import type { z } from 'zod';

import type {
  recipeIngredientSchema,
  recipeSchema,
  recipeSearchFiltersSchema,
  recipeStepIngredientSchema,
  recipeStepSchema,
} from '@/schemas/recipe';

export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>;
export type RecipeStepIngredient = z.infer<typeof recipeStepIngredientSchema>;
export type RecipeStep = z.infer<typeof recipeStepSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
export type RecipeSearchFilters = z.infer<typeof recipeSearchFiltersSchema>;
