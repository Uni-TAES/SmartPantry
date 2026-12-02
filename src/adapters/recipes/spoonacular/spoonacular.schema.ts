
import { z } from 'zod';

const spoonacularIngredientSchema = z.object({
  id: z.number(),
  name: z.string(),
  amount: z.number().optional(),
  unit: z.string().optional(),
  image: z.string().optional(),
});

export const spoonacularRecipeSchema = z.object({
  id: z.number(),
  title: z.string(),
  image: z.url().optional(),
  summary: z.string().optional(),
  sourceUrl: z.url().optional(),
  readyInMinutes: z.number().optional(),
  servings: z.number().optional(),
  usedIngredients: z.array(spoonacularIngredientSchema).default([]),
  missedIngredients: z.array(spoonacularIngredientSchema).default([]),
  unusedIngredients: z.array(spoonacularIngredientSchema).default([]),
});

export const spoonacularSearchResponseSchema = z.object({
  results: z.array(spoonacularRecipeSchema),
  offset: z.number(),
  number: z.number(),
  totalResults: z.number(),
});

export type SpoonacularRecipe = z.infer<
  typeof spoonacularRecipeSchema
>;
