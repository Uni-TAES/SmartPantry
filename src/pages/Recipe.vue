<script
  setup
  lang="ts"
>
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';

import { createSpoonacularAdapter } from '@/adapters/recipes/spoonacular/spoonacular.adapter';
import type { Recipe } from '@/types/recipe';
import { useProfileStore } from '@/stores/profile';

const profileStore = useProfileStore();

const { profiles, activeProfileId } = storeToRefs(profileStore);

const activeProfile = computed(
  () =>
    profiles.value.find(
      (profile) => profile.id === activeProfileId.value,
    ) ?? null,
);

const allergies = computed(
  () => activeProfile.value?.allergies ?? [],
);

const excludedIngredients = computed(
  () => activeProfile.value?.excludedIngredients ?? [],
);

const ingredients = ref('chicken, rice, tomato');

const recipes = ref<Recipe[]>([]);
const loading = ref(false);
const error = ref('');

const apiKey = import.meta.env.VITE_SPOONACULAR_API_KEY;

const provider = apiKey
  ? createSpoonacularAdapter(apiKey)
  : null;

function parseIngredients(value: string): string[] {
  return value
    .split(',')
    .map((ingredient) => ingredient.trim())
    .filter(Boolean);
}

async function searchRecipes() {
  error.value = '';
  recipes.value = [];

  if (!activeProfile.value) {
    error.value = 'Please select a household profile first.';
    return;
  }

  if (!provider) {
    error.value =
      'Spoonacular API key is missing. Check your .env.local file.';
    return;
  }

  const ingredientList = parseIngredients(ingredients.value);

  if (!ingredientList.length) {
    error.value = 'Enter at least one ingredient.';
    return;
  }

  loading.value = true;

  try {
    recipes.value = await provider.search({
      ingredients: ingredientList,
      intolerances: allergies.value,
      excludeIngredients: excludedIngredients.value,
      number: 12,
    });
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : 'Something went wrong while searching for recipes.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-8 p-6">
    <div>
      <h1 class="text-2xl font-bold">Recipe Explorer</h1>
      <p class="text-muted-foreground">
        Discover recipes based on your ingredients and household preferences.
      </p>
    </div>

    <!-- Active household profile -->
    <section class="space-y-4 rounded-lg border p-4">
      <div>
        <h2 class="font-semibold">Household restrictions</h2>

        <p v-if="activeProfile" class="text-sm text-muted-foreground">
          Restrictions for {{ activeProfile.name }}
        </p>

        <p v-else class="text-sm text-destructive">
          No active household profile selected.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="text-sm font-medium">Allergies</h3>

        <div v-if="allergies.length" class="flex flex-wrap gap-2">
          <span v-for="allergy in allergies" :key="allergy"
            class="rounded-full bg-destructive/10 px-3 py-1 text-sm text-destructive">
            {{ allergy }}
          </span>
        </div>

        <p v-else-if="activeProfile?.noAllergies" class="text-sm text-muted-foreground">
          No allergies declared.
        </p>

        <p v-else class="text-sm text-muted-foreground">
          No allergies configured.
        </p>
      </div>

      <div class="space-y-2">
        <h3 class="text-sm font-medium">Excluded ingredients</h3>

        <div v-if="excludedIngredients.length" class="flex flex-wrap gap-2">
          <span v-for="ingredient in excludedIngredients" :key="ingredient"
            class="rounded-full bg-muted px-3 py-1 text-sm">
            {{ ingredient }}
          </span>
        </div>

        <p v-else-if="activeProfile?.noExcludedIngredients" class="text-sm text-muted-foreground">
          No excluded ingredients declared.
        </p>

        <p v-else class="text-sm text-muted-foreground">
          No excluded ingredients configured.
        </p>
      </div>
    </section>

    <!-- Recipe search -->
    <section class="space-y-4">
      <div class="space-y-2">
        <label for="ingredients" class="text-sm font-medium">
          Available ingredients
        </label>

        <input id="ingredients" v-model="ingredients" type="text" placeholder="chicken, rice, tomato"
          class="w-full rounded-md border bg-background px-3 py-2" @keydown.enter="searchRecipes" />

        <p class="text-sm text-muted-foreground">
          Separate ingredients with commas.
        </p>
      </div>

      <button type="button" :disabled="loading || !activeProfile"
        class="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        @click="searchRecipes">
        {{ loading ? 'Searching...' : 'Find recipes' }}
      </button>
    </section>

    <!-- Errors -->
    <p v-if="error" class="text-sm text-destructive">
      {{ error }}
    </p>

    <!-- Results -->
    <section v-if="recipes.length" class="space-y-4">
      <h2 class="text-xl font-semibold">
        Results ({{ recipes.length }})
      </h2>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article v-for="recipe in recipes" :key="recipe.id" class="overflow-hidden rounded-lg border">
          <img v-if="recipe.image" :src="recipe.image" :alt="recipe.title" class="h-48 w-full object-cover" />

          <div class="space-y-3 p-4">
            <h3 class="font-semibold">
              {{ recipe.title }}
            </h3>

            <div class="flex gap-4 text-sm text-muted-foreground">
              <span v-if="recipe.readyInMinutes">
                {{ recipe.readyInMinutes }} min
              </span>

              <span v-if="recipe.servings">
                {{ recipe.servings }} servings
              </span>
            </div>

            <a v-if="recipe.sourceUrl" :href="recipe.sourceUrl" target="_blank" rel="noopener noreferrer"
              class="text-sm text-primary underline">
              View recipe
            </a>
          </div>
        </article>
      </div>
    </section>

    <p v-else-if="!loading && !error" class="text-sm text-muted-foreground">
      No recipes to display. Search for ingredients to get started.
    </p>
  </div>
</template>
