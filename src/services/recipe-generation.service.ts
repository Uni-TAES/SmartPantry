import {
    generatedRecipeSchema,
    type RecipeGenerationRequest,
} from "@/schemas/recipe-generation";

export async function generateRecipe(request: RecipeGenerationRequest) {
    const response = await fetch("/api/recipes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
    });

    if (!response.ok) {
        throw new Error(`Recipe generation failed (${response.status}).`);
    }

    return generatedRecipeSchema.parse(await response.json());
}