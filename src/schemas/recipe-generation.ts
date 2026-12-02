import { z } from "zod";

export const recipeGenerationRequestSchema = z.object({
    ingredients: z.array(z.string().trim().min(1)).min(1),
    servings: z.number().int().positive(),
    dietaryLifestyle: z.enum(["None", "Vegetarian", "Vegan"]),
    allergies: z.array(z.string().trim().min(1)),
    excludedIngredients: z.array(z.string().trim().min(1)),
});

export type RecipeGenerationRequest = z.infer<
    typeof recipeGenerationRequestSchema
>;