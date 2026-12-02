<script setup lang="ts">
import { computed, ref } from "vue";
import { Button } from "@/components/ui/button";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";
import { recipeGenerationRequestSchema } from "@/schemas/recipe-generation";

interface PreviewRecipe {
    title: string;
    servings: number;
    preparationTime: number;
    cookingTime: number;
    ingredients: { name: string; quantity: number; unit: string }[];
    instructions: string[];
}

const pantryStore = usePantryStore();
const profileStore = useProfileStore();
const selectedProductIds = ref<string[]>([]);
const recipe = ref<PreviewRecipe | null>(null);

const generationError = ref("");

const activeProfile = computed(() =>
    profileStore.profiles.find((profile) => profile.id === profileStore.activeProfileId),
);

const selectedProducts = computed(() =>
    pantryStore.products.filter((product) => selectedProductIds.value.includes(product.id)),
);

function generatePreview() {
    const profile = activeProfile.value;
    if (!profile || selectedProducts.value.length === 0) return;

    generationError.value = "";
    recipe.value = null;

    const result = recipeGenerationRequestSchema.safeParse({
        ingredients: selectedProducts.value.map((product) => product.name),
        servings: profile.servingCount,
        dietaryLifestyle: profile.dietaryLifestyle,
        allergies: profile.allergies,
        excludedIngredients: profile.excludedIngredients,
    });

    if (!result.success) {
        generationError.value =
            "Check your selected ingredients and household profile, then try again.";
        return;
    }

    const request = result.data;

    recipe.value = {
        title: "Test recipe",
        servings: request.servings,
        preparationTime: 10,
        cookingTime: 15,
        ingredients: request.ingredients.map((name) => ({
            name,
            quantity: 1,
            unit: "portion",
        })),
        instructions: [
            "Prepare the selected ingredients.",
            "Serve on individual plates.",
        ],
    };
}
</script>

<template>
    <main class="container mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 class="text-3xl font-bold tracking-tight" data-testid="sous-chef-heading">
            AI Sous-Chef
        </h1>

        <fieldset class="mt-6">
            <legend class="text-lg font-semibold">Choose ingredients</legend>

            <p v-if="pantryStore.products.length === 0" class="mt-2 text-muted-foreground">
                Your pantry is empty. Add products to choose ingredients for a recipe.
            </p>

            <ul v-else class="mt-3 space-y-2">
                <li v-for="product in pantryStore.products" :key="product.id">
                    <label class="flex items-center gap-3 rounded-md border p-3">
                        <input v-model="selectedProductIds" type="checkbox" :value="product.id"
                            :data-testid="`sous-chef-ingredient-${product.id}`" />
                        <span>{{ product.name }}</span>
                    </label>
                </li>
            </ul>
        </fieldset>

        <Button class="mt-6" data-testid="sous-chef-generate"
            :disabled="!activeProfile || selectedProducts.length === 0" @click="generatePreview">
            Generate test recipe
        </Button>

        <p v-if="generationError" class="mt-3 text-destructive" role="alert">
            {{ generationError }}
        </p>

        <section v-if="recipe" class="mt-8 space-y-4 rounded-md border p-4" aria-labelledby="sous-chef-result-heading"
            data-testid="sous-chef-result">
            <h2 id="sous-chef-result-heading" class="text-xl font-semibold">
                {{ recipe.title }}
            </h2>

            <p>
                {{ recipe.servings }} servings · {{ recipe.preparationTime }} min prep ·
                {{ recipe.cookingTime }} min cooking
            </p>

            <h3 class="font-semibold">Ingredients</h3>
            <ul class="list-disc space-y-1 pl-5">
                <li v-for="(ingredient, index) in recipe.ingredients" :key="index">
                    {{ ingredient.quantity }} {{ ingredient.unit }} — {{ ingredient.name }}
                </li>
            </ul>

            <h3 class="font-semibold">Instructions</h3>
            <ol class="list-decimal space-y-1 pl-5">
                <li v-for="(instruction, index) in recipe.instructions" :key="index">
                    {{ instruction }}
                </li>
            </ol>
        </section>
    </main>
</template>