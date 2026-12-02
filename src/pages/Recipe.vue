<script
  setup
  lang="ts"
>
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';
import {
  Check,
  ChefHat,
  Clock,
  Loader2,
  RotateCcw,
  ShoppingCart,
  Users,
} from 'lucide-vue-next';

import { createSpoonacularAdapter } from '@/adapters/recipes/spoonacular/spoonacular.adapter';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getPantryIngredients } from '@/lib/pantry-ingredients';
import { usePantryStore } from '@/stores/pantry';
import { useProfileStore } from '@/stores/profile';
import type { Recipe } from '@/types/recipe';

type SearchStatus = 'idle' | 'loading' | 'success' | 'error';

const profileStore = useProfileStore();
const pantryStore = usePantryStore();

const { profiles, activeProfileId } = storeToRefs(profileStore);
const { products } = storeToRefs(pantryStore);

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

// US10 - the search is based on what is currently in the pantry.
const pantryIngredients = computed(() =>
  getPantryIngredients(products.value),
);

const recipes = ref<Recipe[]>([]);
const status = ref<SearchStatus>('idle');
const errorMessage = ref('');

const isLoading = computed(() => status.value === 'loading');
const hasNoResults = computed(
  () => status.value === 'success' && recipes.value.length === 0,
);

const apiKey = import.meta.env.VITE_SPOONACULAR_API_KEY;

const provider = apiKey
  ? createSpoonacularAdapter(apiKey)
  : null;

async function searchRecipes() {
  if (isLoading.value) return;

  errorMessage.value = '';
  recipes.value = [];

  if (!pantryIngredients.value.length) {
    status.value = 'idle';
    return;
  }

  if (!provider) {
    status.value = 'error';
    errorMessage.value =
      'The recipe service is not configured. Check the Spoonacular API key in your .env.local file.';
    return;
  }

  status.value = 'loading';

  try {
    recipes.value = await provider.search({
      ingredients: pantryIngredients.value,
      intolerances: allergies.value,
      excludeIngredients: excludedIngredients.value,
      number: 12,
    });
    status.value = 'success';
  } catch {
    status.value = 'error';
    errorMessage.value =
      'We could not load recipes right now. Check your connection and try again.';
  }
}
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-8 p-6">
    <header class="space-y-1">
      <h1 class="text-2xl font-bold">Recipe discovery</h1>
      <p class="text-muted-foreground">
        Find meals you can cook with what you already have in your pantry.
      </p>
    </header>

    <!-- Pantry stock used for the search -->
    <Card>
      <CardContent class="space-y-4">
        <div class="space-y-1">
          <h2 class="font-semibold">Ingredients from your pantry</h2>
          <p class="text-sm text-muted-foreground">
            We will look for recipes that use these products.
          </p>
        </div>

        <div
          v-if="pantryIngredients.length"
          class="flex flex-wrap gap-2"
          data-testid="recipe-pantry-ingredients"
        >
          <Badge
            v-for="ingredient in pantryIngredients"
            :key="ingredient"
            variant="secondary"
            data-testid="recipe-pantry-ingredient"
          >
            {{ ingredient }}
          </Badge>
        </div>

        <p
          v-else
          class="text-sm text-muted-foreground"
          data-testid="recipe-pantry-empty"
        >
          Your pantry is empty. Add some products to search for recipes.
          <RouterLink to="/pantry" class="text-primary underline">
            Go to pantry
          </RouterLink>
        </p>

        <div
          v-if="allergies.length || excludedIngredients.length"
          class="space-y-1 text-sm text-muted-foreground"
          data-testid="recipe-restrictions"
        >
          <p v-if="allergies.length">
            Avoiding allergies: {{ allergies.join(', ') }}
          </p>
          <p v-if="excludedIngredients.length">
            Excluding: {{ excludedIngredients.join(', ') }}
          </p>
        </div>

        <Button
          :disabled="isLoading || !pantryIngredients.length"
          data-testid="recipe-search"
          @click="searchRecipes"
        >
          <Loader2 v-if="isLoading" class="animate-spin" />
          <ChefHat v-else />
          {{ isLoading ? 'Searching...' : 'Find recipes' }}
        </Button>
      </CardContent>
    </Card>

    <!-- Loading -->
    <div
      v-if="isLoading"
      class="flex items-center gap-2 text-muted-foreground"
      role="status"
      data-testid="recipe-loading"
    >
      <Loader2 class="size-4 animate-spin" />
      Looking for recipes...
    </div>

    <!-- API unavailable -->
    <Alert
      v-else-if="status === 'error'"
      variant="destructive"
      data-testid="recipe-error"
    >
      <AlertTitle>Recipes unavailable</AlertTitle>
      <AlertDescription class="space-y-3">
        <p>{{ errorMessage }}</p>
        <Button
          variant="outline"
          size="sm"
          data-testid="recipe-retry"
          @click="searchRecipes"
        >
          <RotateCcw />
          Try again
        </Button>
      </AlertDescription>
    </Alert>

    <!-- No results -->
    <Alert
      v-else-if="hasNoResults"
      data-testid="recipe-no-results"
    >
      <AlertTitle>No recipes found</AlertTitle>
      <AlertDescription class="space-y-3">
        <p>
          We could not find recipes that match your pantry right now.
        </p>
        <Button
          variant="outline"
          size="sm"
          data-testid="recipe-retry"
          @click="searchRecipes"
        >
          <RotateCcw />
          Try again
        </Button>
      </AlertDescription>
    </Alert>

    <!-- Results -->
    <section
      v-else-if="recipes.length"
      class="space-y-4"
      data-testid="recipe-results"
    >
      <h2 class="text-xl font-semibold">
        Results ({{ recipes.length }})
      </h2>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card
          v-for="recipe in recipes"
          :key="recipe.id"
          class="gap-0 overflow-hidden py-0"
          data-testid="recipe-card"
        >
          <img
            v-if="recipe.image"
            :src="recipe.image"
            :alt="recipe.title"
            class="h-48 w-full object-cover"
            data-testid="recipe-card-image"
          />

          <CardContent class="space-y-3 p-4">
            <h3
              class="font-semibold"
              data-testid="recipe-card-title"
            >
              {{ recipe.title }}
            </h3>

            <p
              v-if="recipe.summary"
              class="line-clamp-3 text-sm text-muted-foreground"
              data-testid="recipe-card-summary"
            >
              {{ recipe.summary }}
            </p>

            <div class="flex gap-4 text-sm text-muted-foreground">
              <span
                v-if="recipe.readyInMinutes"
                class="flex items-center gap-1"
              >
                <Clock class="size-4" />
                {{ recipe.readyInMinutes }} min
              </span>

              <span
                v-if="recipe.servings"
                class="flex items-center gap-1"
              >
                <Users class="size-4" />
                {{ recipe.servings }} servings
              </span>
            </div>

            <div
              class="space-y-1 border-t pt-3 text-sm"
              data-testid="recipe-card-pantry-match"
            >
              <p
                class="flex items-center gap-1 font-medium"
                data-testid="recipe-card-used"
              >
                <Check class="size-4 text-green-600" />
                Uses {{ recipe.usedIngredients.length }} of your ingredients
              </p>

              <p
                v-if="recipe.missingIngredients.length"
                class="flex items-start gap-1 text-muted-foreground"
                data-testid="recipe-card-missing"
              >
                <ShoppingCart class="mt-0.5 size-4 shrink-0" />
                <span>
                  Missing {{ recipe.missingIngredients.length }}:
                  {{ recipe.missingIngredients.join(', ') }}
                </span>
              </p>

              <p
                v-else
                class="text-green-700"
                data-testid="recipe-card-nothing-missing"
              >
                Nothing to buy
              </p>
            </div>

            <a
              v-if="recipe.sourceUrl"
              :href="recipe.sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-sm text-primary underline"
            >
              View recipe
            </a>
          </CardContent>
        </Card>
      </div>
    </section>
  </div>
</template>
