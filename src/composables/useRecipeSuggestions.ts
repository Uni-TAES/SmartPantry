import { computed } from "vue";

import { getPantryIngredients, isInPantry, splitIngredientsByPantry } from "@/lib/pantry-ingredients";
import { SUGGESTED_RECIPES, type SuggestionDiet } from "@/lib/suggested-recipes";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";

export function useRecipeSuggestions() {
    const profileStore = useProfileStore();
    const pantryStore = usePantryStore();

    const activeProfile = computed(() =>
        profileStore.profiles.find((profile) => profile.id === profileStore.activeProfileId),
    );

    const dietaryLifestyle = computed(() => {
        const lifestyle = activeProfile.value?.dietaryLifestyle;

        return lifestyle && lifestyle !== "None" ? lifestyle : null;
    });

    // Fixed recipes cannot be checked against allergies the way the recipe
    // search does, so none are suggested for a profile with allergies.
    const hasAllergies = computed(() => (activeProfile.value?.allergies.length ?? 0) > 0);

    const pantryIngredients = computed(() => getPantryIngredients(pantryStore.products));

    const cards = computed(() => {
        if (hasAllergies.value) return [];

        const diet = (dietaryLifestyle.value ?? "None") as SuggestionDiet;
        const excluded = activeProfile.value?.excludedIngredients ?? [];

        return (SUGGESTED_RECIPES[diet] ?? SUGGESTED_RECIPES.None)
            .filter((recipe) => !recipe.ingredients.some((ingredient) => isInPantry(ingredient.name, excluded)))
            .map((recipe) => {
                const { inPantry } = splitIngredientsByPantry(recipe.ingredients, pantryIngredients.value);

                return {
                    recipe,
                    pantryMatch: Math.round((inPantry.length / recipe.ingredients.length) * 100),
                };
            });
    });

    return { cards, dietaryLifestyle, hasAllergies };
}
