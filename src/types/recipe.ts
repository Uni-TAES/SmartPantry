
import type { z } from 'zod';

import type {
  recipeIngredientSchema,
  recipeSchema,
  recipeStepIngredientSchema,
  recipeStepSchema,
  recipeSearchFiltersSchema,
} from '@/schemas/recipe';

export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>;
export type RecipeStep = z.infer<typeof recipeStepSchema>;
export type RecipeStepIngredient = z.infer<typeof recipeStepIngredientSchema>;
export type Recipe = Omit<z.infer<typeof recipeSchema>, 'steps'> & {
  steps?: z.infer<typeof recipeStepSchema>[];
};
export type RecipeSearchFilters = z.infer<typeof recipeSearchFiltersSchema>;