<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Button } from "@/components/ui/button";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";

import {
    recipeGenerationRequestSchema,
    type GeneratedRecipe,
} from "@/schemas/recipe-generation";

import {
    generateRecipe,
    RecipeGenerationError,
} from "@/services/recipe-generation.service";

import { Badge } from "@/components/ui/badge";
import { expirationNow } from "@/composables/useExpirationClock";
import { getExpirationStatus } from "@/lib/expiration";

const pantryStore = usePantryStore();
const profileStore = useProfileStore();
const selectedProductIds = ref<string[]>([]);
const recipe = ref<GeneratedRecipe | null>(null);

const generationError = ref("");
const canRetryGeneration = ref(false);

const isGenerating = ref(false);

const pantryEntries = computed(() => {
    const now = expirationNow.value ?? new Date();

    return pantryStore.products.map((product) => ({
        product,
        status: getExpirationStatus(product.expirationDate, now),
    }));
});

const activeProfile = computed(() =>
    profileStore.profiles.find((profile) => profile.id === profileStore.activeProfileId),
);

const servings = ref<number | null>(null);

watch(
    () => activeProfile.value?.id,
    () => {
        servings.value = activeProfile.value?.servingCount ?? null;
    },
    { immediate: true },
);

const hasValidServings = computed(() => {
    const value = servings.value;
    return typeof value === "number" && Number.isInteger(value) && value > 0;
});

const selectedProducts = computed(() =>
    pantryStore.products.filter((product) => selectedProductIds.value.includes(product.id)),
);

async function generate() {
    const profile = activeProfile.value;
    if (
        isGenerating.value ||
        !profile ||
        selectedProducts.value.length === 0 ||
        !hasValidServings.value
    ) {
        return;
    }

    generationError.value = "";
    canRetryGeneration.value = false;
    recipe.value = null;

    const result = recipeGenerationRequestSchema.safeParse({
        ingredients: selectedProducts.value.map((product) => product.name),
        servings: servings.value,
        dietaryLifestyle: profile.dietaryLifestyle,
        allergies: profile.allergies,
        excludedIngredients: profile.excludedIngredients,
    });

    if (!result.success) {
        generationError.value =
            "Check your selected ingredients and household profile, then try again.";
        return;
    }

    isGenerating.value = true;

    try {
        const generation = await generateRecipe(result.data);

        if (generation.status === "no_recipe") {
            generationError.value =
                "No recipe could be made with these ingredients and restrictions. Try adding or changing ingredients.";
            return;
        }

        recipe.value = generation.recipe;
    } catch (error) {
        canRetryGeneration.value = true;

        if (error instanceof RecipeGenerationError && error.status === 504) {
            generationError.value = "Recipe generation timed out. Please try again.";
        } else {
            generationError.value = "Could not generate the recipe. Please try again.";
        }
    } finally {
        isGenerating.value = false;
    }
}
</script>

<template>
    <main class="container mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <header class="space-y-2">
            <h1 class="text-3xl font-bold tracking-tight" data-testid="sous-chef-heading">
                AI Sous-Chef
            </h1>
            <p class="text-muted-foreground">
                Pick ingredients from your pantry to turn them into a recipe.
            </p>
        </header>

        <fieldset class="mt-8 min-w-0">
            <legend class="text-lg font-semibold">Choose ingredients</legend>

            <p v-if="pantryStore.products.length === 0"
                class="mt-3 rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
                Your pantry is empty. Add products to choose ingredients for a recipe.
            </p>

            <template v-else>
                <p class="mt-1 text-sm text-muted-foreground">
                    {{ selectedProducts.length }} selected
                </p>

                <ul class="mt-4 grid gap-2 sm:grid-cols-2">
                    <li v-for="{ product, status } in pantryEntries" :key="product.id">
                        <label
                            class="flex h-full cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-accent/50 has-[:checked]:border-primary has-[:checked]:bg-accent">
                            <input v-model="selectedProductIds" type="checkbox" class="size-4 shrink-0 accent-primary"
                                :value="product.id" :data-testid="`sous-chef-ingredient-${product.id}`" />
                            <span class="min-w-0 break-words">{{ product.name }}</span>
                            <Badge v-if="status === 'expired'" variant="destructive" class="ml-auto shrink-0">
                                Expired
                            </Badge>

                            <Badge v-else-if="status === 'expiring-soon'" variant="outline"
                                class="ml-auto shrink-0 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                                Expiring soon
                            </Badge>
                        </label>
                    </li>
                </ul>
            </template>
        </fieldset>

        <div v-if="activeProfile" class="mt-6">
            <label for="sous-chef-servings" class="block text-sm font-medium">
                Servings
            </label>

            <input id="sous-chef-servings" v-model.number="servings" type="number" min="1" step="1"
                class="mt-2 w-24 rounded-md border bg-background px-3 py-2" data-testid="sous-chef-servings"
                :disabled="isGenerating" />
        </div>

        <Button class="mt-6" data-testid="sous-chef-generate"
            :disabled="isGenerating || !activeProfile || selectedProducts.length === 0 || !hasValidServings"
            @click="generate">
            {{ isGenerating ? "Generating…" : canRetryGeneration ? "Try again" : "Generate recipe" }}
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