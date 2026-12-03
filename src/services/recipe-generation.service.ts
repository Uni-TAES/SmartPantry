import {
    generatedRecipeSchema,
    type RecipeGenerationRequest,
} from "@/schemas/recipe-generation";

export class RecipeGenerationError extends Error {
    constructor(public readonly status: number) {
        super(`Recipe generation failed (${status}).`);
        this.name = "RecipeGenerationError";
    }
}

export async function generateRecipe(request: RecipeGenerationRequest) {
    const response = await fetch("/api/recipes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
    });

    if (!response.ok) {
        throw new RecipeGenerationError(response.status);
    }

    return generatedRecipeSchema.parse(await response.json());
}