import {
    generatedRecipeSchema,
    recipeGenerationResultSchema,
    type RecipeGenerationResult,
    type RecipeGenerationRequest,
} from "@/schemas/recipe-generation";

export class RecipeGenerationError extends Error {
    constructor(public readonly status: number) {
        super(`Recipe generation failed (${status}).`);
        this.name = "RecipeGenerationError";
    }
}

export async function generateRecipe(request: RecipeGenerationRequest,): Promise<RecipeGenerationResult> {
    const response = await fetch("/api/recipes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
    });

    if (!response.ok) {
        throw new RecipeGenerationError(response.status);
    }

    const body: unknown = await response.json();
    const result = recipeGenerationResultSchema.safeParse(body);

    if (result.success) {
        return result.data;
    }

    return {
        status: "generated",
        recipe: generatedRecipeSchema.parse(body),
    };
}