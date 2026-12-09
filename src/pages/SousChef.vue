<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Button } from "@/components/ui/button";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";

import {
    recipeGenerationRequestSchema,
} from "@/schemas/recipe-generation";

import { Badge } from "@/components/ui/badge";
import { expirationNow } from "@/composables/useExpirationClock";
import { getExpirationStatus } from "@/lib/expiration";

import { useRecipeGeneration } from "@/composables/useRecipeGeneration";

const pantryStore = usePantryStore();
const profileStore = useProfileStore();
const selectedProductIds = ref<string[]>([]);
const { recipe, generationError, isGenerating, generateRecipe, canRetryGeneration } = useRecipeGeneration();
const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim() ?? "";

const preferences = ref("");

const pantryEntries = computed(() => {
    const now = expirationNow.value ?? new Date();

    return pantryStore.products.map((product) => ({
        product,
        status: getExpirationStatus(product.expirationDate, now),
    }));
});

const ingredientSearch = ref("");

const visiblePantryEntries = computed(() => {
    const query = ingredientSearch.value.trim().toLowerCase();

    return pantryEntries.value.filter(({ product }) =>
        product.name.toLowerCase().includes(query),
    );
});

const pageSize = 12;
const currentPage = ref(1);

const totalPages = computed(() =>
    Math.max(1, Math.ceil(visiblePantryEntries.value.length / pageSize)),
);

const paginatedPantryEntries = computed(() => {
    const start = (currentPage.value - 1) * pageSize;
    return visiblePantryEntries.value.slice(start, start + pageSize);
});

watch(ingredientSearch, () => {
    currentPage.value = 1;
});

watch(totalPages, (pages) => {
    currentPage.value = Math.min(currentPage.value, pages);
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
        !hasValidServings.value ||
        !geminiApiKey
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
        preferences: preferences.value.trim() || undefined,
    });

    if (!result.success) {
        generationError.value =
            "Check your selected ingredients and household profile, then try again.";
        return;
    }

    await generateRecipe(result.data, geminiApiKey);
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
                <label for="sous-chef-ingredient-search" class="mt-3 block text-sm font-medium">
                    Search pantry ingredients
                </label>
                <input id="sous-chef-ingredient-search" v-model="ingredientSearch" type="search"
                    class="mt-1 w-full rounded-md border bg-background px-3 py-2"
                    data-testid="sous-chef-pantry-search" />
                <p v-if="visiblePantryEntries.length === 0" class="mt-3 text-sm text-muted-foreground">
                    No pantry ingredients match your search.
                </p>

                <p class="mt-1 text-sm text-muted-foreground">
                    {{ selectedProducts.length }} selected
                </p>

                <ul class="mt-4 grid gap-2 sm:grid-cols-2">
                    <li v-for="{ product, status } in paginatedPantryEntries" :key="product.id">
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
                <nav v-if="totalPages > 1" class="mt-4 flex flex-wrap items-center justify-center gap-3"
                    aria-label="Pantry ingredient pages">

                    <Button type="button" variant="outline" data-testid="sous-chef-previous-page"
                        :disabled="currentPage === 1" @click="currentPage--">
                        Previous
                    </Button>

                    <span class="text-sm text-muted-foreground" aria-live="polite"
                        data-testid="sous-chef-page-indicator">
                        Page {{ currentPage }} of {{ totalPages }}
                    </span>

                    <Button type="button" variant="outline" data-testid="sous-chef-next-page"
                        :disabled="currentPage === totalPages" @click="currentPage++">
                        Next
                    </Button>
                </nav>
            </template>
        </fieldset>

        <div class="mt-6 space-y-2">
            <label for="sous-chef-preferences" class="block text-sm font-medium">
                Cooking preferences (optional)
            </label>

            <textarea id="sous-chef-preferences" v-model="preferences" rows="2" maxlength="300"
                placeholder="For example: I'd prefer the eggs not to be scrambled." data-testid="sous-chef-preferences"
                :disabled="isGenerating"
                class="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </div>

        <div v-if="activeProfile" class="mt-6">
            <label for="sous-chef-servings" class="block text-sm font-medium">
                Servings
            </label>

            <input id="sous-chef-servings" v-model.number="servings" type="number" min="1" step="1"
                class="mt-2 w-24 rounded-md border bg-background px-3 py-2" data-testid="sous-chef-servings"
                :disabled="isGenerating" />
        </div>

        <Button class="mt-6" data-testid="sous-chef-generate"
            :disabled="isGenerating || !activeProfile || selectedProducts.length === 0 || !hasValidServings || !geminiApiKey"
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