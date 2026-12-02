
import { z } from 'zod';

export const recipeIngredientSchema = z.object({
  id: z.number().optional(),
  name: z.string(),
  amount: z.number().optional(),
  unit: z.string().optional(),
  image: z.string().optional(),
});

export const recipeSchema = z.object({
  id: z.string(),
  title: z.string(),
  image: z.string().optional(),
  summary: z.string().optional(),
  sourceUrl: z.url().optional(),
  readyInMinutes: z.number().optional(),
  servings: z.number().optional(),
  ingredients: z.array(recipeIngredientSchema),
  // US10 - names of the recipe ingredients the user has / does not have.
  usedIngredients: z.array(z.string()).default([]),
  missingIngredients: z.array(z.string()).default([]),
});

export const recipeSearchFiltersSchema = z.object({
  ingredients: z.array(z.string()).default([]),
  diets: z.array(z.string()).optional(),
  intolerances: z.array(z.string()).optional(),
  excludeIngredients: z.array(z.string()).optional(),
  number: z.number().int().positive().max(100).default(10),
});
