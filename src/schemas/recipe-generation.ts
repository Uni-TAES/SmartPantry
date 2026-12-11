import { z } from "zod";

export const recipeGenerationRequestSchema = z.object({
    ingredients: z.array(z.string().trim().min(1)).min(1),
    servings: z.number().int().positive(),
    dietaryLifestyle: z.enum(["None", "Vegetarian", "Vegan"]),
    allergies: z.array(z.string().trim().min(1)),
    excludedIngredients: z.array(z.string().trim().min(1)),
    preferences: z.string().trim().min(1).max(300).optional(),
    previousRecipeTitle: z.string().trim().min(1).optional(),
});

export type RecipeGenerationRequest = z.infer<
    typeof recipeGenerationRequestSchema
>;

export const generatedRecipeSchema = z.object({
    title: z.string().trim().min(1),
    servings: z.number().int().positive(),
    preparationTime: z.number().int().nonnegative(),
    cookingTime: z.number().int().nonnegative(),
    ingredients: z.array(
        z.object({
            name: z.string().trim().min(1),
            quantity: z.number().positive(),
            unit: z.string().trim().min(1),
        }),
    ).min(1),
    instructions: z.array(z.string().trim().min(1)).min(1),
});

export type GeneratedRecipe = z.infer<typeof generatedRecipeSchema>;

export const recipeGenerationResultSchema = z.discriminatedUnion("status", [
    z.object({
        status: z.literal("generated"),
        recipe: generatedRecipeSchema,
    }),
    z.object({
        status: z.literal("no_recipe"),
    }),
]);

export type RecipeGenerationResult = z.infer<typeof recipeGenerationResultSchema>;