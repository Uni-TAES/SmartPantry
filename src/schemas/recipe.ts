
import { z } from 'zod';

export const recipeIngredientSchema = z.object({
  id: z.number().optional(),
  name: z.string(),
  amount: z.number().optional(),
  unit: z.string().optional(),
  image: z.string().optional(),
  // US10 - set by the recipe search: true when Spoonacular matched this
  // ingredient to a pantry product, false when it is missing.
  inPantry: z.boolean().optional(),
});

export const recipeStepIngredientSchema = z.object({
  id: z.number().optional(),
  name: z.string(),
  amount: z.number().optional(),
  unit: z.string().optional(),
});

export const recipeStepSchema = z.object({
  number: z.number().int().positive(),
  instruction: z.string(),
  ingredients: z.array(recipeStepIngredientSchema).default([]),
  durationSeconds: z.number().positive().optional(),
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
  // Optional to keep older persisted recipes valid; adapters normalize to [].
  steps: z.array(recipeStepSchema).optional(),
});

export const recipeSearchFiltersSchema = z.object({
  ingredients: z.array(z.string()).default([]),
  diets: z.array(z.string()).optional(),
  intolerances: z.array(z.string()).optional(),
  excludeIngredients: z.array(z.string()).optional(),
  number: z.number().int().positive().max(100).default(10),
});
