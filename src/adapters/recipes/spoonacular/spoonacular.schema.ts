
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

const spoonacularStepIngredientSchema = z.object({
  id: z.number().optional(),
  name: z.string().optional(),
  amount: z.number().optional(),
  unit: z.string().optional(),
});

const spoonacularInstructionStepSchema = z.object({
  number: z.number(),
  step: z.string(),
  ingredients: z.array(spoonacularStepIngredientSchema).default([]),
});

const spoonacularInstructionSchema = z.object({
  steps: z.array(spoonacularInstructionStepSchema).default([]),
});

// GET /recipes/{id}/information - full recipe with every ingredient.
const spoonacularExtendedIngredientSchema = z.object({
  id: z.number().optional(),
  name: z.string(),
  amount: z.number().optional(),
  unit: z.string().optional(),
  image: z.string().nullable().optional(),
});

export const spoonacularRecipeInformationSchema = z.object({
  id: z.number(),
  title: z.string(),
  image: z.url().optional(),
  summary: z.string().optional(),
  sourceUrl: z.url().optional(),
  readyInMinutes: z.number().optional(),
  servings: z.number().optional(),
  extendedIngredients: z.array(spoonacularExtendedIngredientSchema).default([]),
  analyzedInstructions: z.array(spoonacularInstructionSchema).default([]),
});

export type SpoonacularRecipeInformation = z.infer<
  typeof spoonacularRecipeInformationSchema
>;
