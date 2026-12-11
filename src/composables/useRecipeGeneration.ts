
import { ref } from "vue";
import type {
    GeneratedRecipe,
    RecipeGenerationRequest,
} from "@/schemas/recipe-generation";
import { generateGeminiRecipe } from "@/services/gemini-recipe";
import type { Recipe } from "@/types/recipe";

export function useRecipeGeneration() {
    const recipe = ref<GeneratedRecipe | null>(null);
    const recipeId = ref<string | null>(null);
    const generationError = ref("");
    const canRetryGeneration = ref(false);
    const isGenerating = ref(false);

    function toRecipe(generatedRecipe: GeneratedRecipe): Recipe {
        if (!recipeId.value) {
            throw new Error("Generated recipe has no ID.");
        }

        return {
            id: recipeId.value,
            source: "ai",
            title: generatedRecipe.title,
            readyInMinutes:
                generatedRecipe.preparationTime + generatedRecipe.cookingTime,
            servings: generatedRecipe.servings,
            ingredients: generatedRecipe.ingredients.map((ingredient) => ({
                name: ingredient.name,
                amount: ingredient.quantity,
                unit: ingredient.unit,
            })),
            steps: generatedRecipe.instructions.map((instruction, index) => ({
                number: index + 1,
                instruction,
                ingredients: [],
            })),
        };
    }

    async function generateRecipe(
        input: RecipeGenerationRequest,
        apiKey: string,
    ): Promise<GeneratedRecipe | null> {
        if (isGenerating.value) return null;

        generationError.value = "";
        canRetryGeneration.value = false;
        isGenerating.value = true;

        try {
            const result = await generateGeminiRecipe(input, apiKey);

            if (result.status === "no_recipe") {
                generationError.value =
                    "No recipe could be made with these ingredients and restrictions. Try adding or changing ingredients.";

                return null;
            }

            result.recipe.title = `[AI] ${result.recipe.title}`;
            recipe.value = result.recipe;

            recipeId.value = `ai:${crypto.randomUUID()}`;

            return result.recipe;
        } catch (error) {
            canRetryGeneration.value = true;
            generationError.value =
                (error instanceof Error || error instanceof DOMException) &&
                    error.name === "TimeoutError"
                    ? "Recipe generation timed out. Please try again."
                    : "Could not generate the recipe. Check your API key and try again.";

            return null;
        } finally {
            isGenerating.value = false;
        }
    }

    return {
        recipe,
        recipeId,
        generationError,
        isGenerating,
        canRetryGeneration,
        generateRecipe,
        toRecipe,
    };
}
