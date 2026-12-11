import { ref } from "vue";
import type {
    GeneratedRecipe,
    RecipeGenerationRequest,
} from "@/schemas/recipe-generation";
import { generateGeminiRecipe } from "@/services/gemini-recipe";

export function useRecipeGeneration() {
    const recipe = ref<GeneratedRecipe | null>(null);
    const generationError = ref("");
    const canRetryGeneration = ref(false);
    const isGenerating = ref(false);

    async function generateRecipe(input: RecipeGenerationRequest, apiKey: string) {
        if (isGenerating.value) return;

        generationError.value = "";
        canRetryGeneration.value = false;
        isGenerating.value = true;

        try {
            const result = await generateGeminiRecipe(input, apiKey);

            if (result.status === "no_recipe") {
                generationError.value =
                    "No recipe could be made with these ingredients and restrictions. Try adding or changing ingredients.";
                return;
            }

            recipe.value = result.recipe;
            return result.recipe;
        } catch (error) {
            canRetryGeneration.value = true;
            generationError.value =
                (error instanceof Error || error instanceof DOMException) && error.name === "TimeoutError"
                    ? "Recipe generation timed out. Please try again."
                    : "Could not generate the recipe. Check your API key and try again.";
        } finally {
            isGenerating.value = false;
        }
    }

    return { recipe, generationError, isGenerating, canRetryGeneration, generateRecipe };
}