import { ref } from "vue";
import type {
    GeneratedRecipe,
    RecipeGenerationRequest,
} from "@/schemas/recipe-generation";
import { generateGeminiRecipe } from "@/services/gemini-recipe";

export function useRecipeGeneration() {
    const recipe = ref<GeneratedRecipe | null>(null);
    const generationError = ref("");
    const isGenerating = ref(false);

    async function generateRecipe(input: RecipeGenerationRequest, apiKey: string) {
        if (isGenerating.value) return;

        recipe.value = null;
        generationError.value = "";
        isGenerating.value = true;

        try {
            recipe.value = await generateGeminiRecipe(input, apiKey);
        } catch (error) {
            generationError.value =
                error instanceof Error && error.name === "TimeoutError"
                    ? "Recipe generation timed out. Please try again."
                    : "Could not generate the recipe. Check your API key and try again.";
        } finally {
            isGenerating.value = false;
        }
    }

    return { recipe, generationError, isGenerating, generateRecipe };
}