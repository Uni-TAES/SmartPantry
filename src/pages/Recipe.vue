<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';
import {
  Check,
  CheckCircle2,
  ChefHat,
  BookOpen,
  Clock,
  Hourglass,
  ListPlus,
  Loader2,
  RotateCcw,
  ShoppingCart,
  Users,
} from 'lucide-vue-next';

import {
  getRecipeErrorMessage,
  getRecipeProvider,
  MISSING_API_KEY_MESSAGE,
} from '@/adapters/recipes';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAddMissingIngredients } from '@/composables/useAddMissingIngredients';
import {
  findExpiringIngredients,
  getPantryIngredients,
  mergeRecipeResults,
  rankByExpiringIngredients,
  splitIngredientsByPantry,
} from '@/lib/pantry-ingredients';
import { usePantryStore } from '@/stores/pantry';
import { useProfileStore } from '@/stores/profile';
import { useRecipeSearchStore } from '@/stores/recipeSearch';
import { useRecipeBookStore } from '@/stores/recipeBook';
import {
  CreateCollectionDialog,
  RecipeCollectionSelector,
} from '@/components/recipe-book';

const profileStore = useProfileStore();
const pantryStore = usePantryStore();
const recipeSearchStore = useRecipeSearchStore();
const recipeBookStore = useRecipeBookStore();

const { profiles, activeProfileId } = storeToRefs(profileStore);
const { products } = storeToRefs(pantryStore);
const { recipes, status, errorMessage } = storeToRefs(recipeSearchStore);
const { recipes: savedRecipes, collections } = storeToRefs(recipeBookStore);

const selectedRecipe = ref<(typeof recipes.value)[number] | null>(null);
const saveDialogOpen = ref(false);
const createCollectionDialogOpen = ref(false);
const createCollectionError = ref('');

const activeProfile = computed(
  () =>
    profiles.value.find(
      (profile) => profile.id === activeProfileId.value,
    ) ?? null,
);

// Spoonacular's diet names are the profile lifestyles in lower case
// (vegetarian, vegan); "None" means no diet filter.
const dietaryLifestyle = computed(() => {
  const lifestyle = activeProfile.value?.dietaryLifestyle;

  return lifestyle && lifestyle !== 'None' ? lifestyle : null;
});

const allergies = computed(
  () => activeProfile.value?.allergies ?? [],
);

const excludedIngredients = computed(
  () => activeProfile.value?.excludedIngredients ?? [],
);

const hasProfileRestrictions = computed(() =>
  Boolean(dietaryLifestyle.value) ||
  allergies.value.length > 0 ||
  excludedIngredients.value.length > 0,
);

const searchContext = computed(() =>
  JSON.stringify([
    activeProfileId.value,
    dietaryLifestyle.value,
    allergies.value,
    excludedIngredients.value,
  ]),
);

// US10 - the search is based on what is currently in the pantry.
const pantryIngredients = computed(() =>
  getPantryIngredients(products.value),
);

// US23 - pantry products expiring within 48 hours.
const expiringPantryIngredients = computed(() =>
  getPantryIngredients(pantryStore.expiringSoon),
);

// Recipes using ingredients that are expiring soon are shown first.
const recipeCards = computed(() =>
  rankByExpiringIngredients(
    recipes.value.map((recipe) => {
      const currentIngredients = pantryIngredients.value;
      const ingredients = recipeSearchStore.canReusePantryMatches(currentIngredients)
        ? recipe.ingredients
        : recipe.ingredients.map((ingredient) => ({ ...ingredient, inPantry: undefined }));

      const split = splitIngredientsByPantry(ingredients, currentIngredients);

      return {
        recipe,
        ...split,
        overlapPercentage: recipe.ingredients.length
          ? Math.round((split.inPantry.length / recipe.ingredients.length) * 100)
          : null,
        expiring: findExpiringIngredients(
          split.inPantry,
          expiringPantryIngredients.value,
        ),
      };
    }),
  ),
);

const recipeSort = ref<'expiring' | 'overlap'>('expiring');

const sortedRecipeCards = computed(() => {
  if (recipeSort.value === 'expiring') {
    return recipeCards.value;
  }

  return [...recipeCards.value].sort(
    (first, second) =>
      (second.overlapPercentage ?? -1) - (first.overlapPercentage ?? -1),
  );
});

const isLoading = computed(() => status.value === 'loading');

const savedRecipeIds = computed(
  () => new Set(savedRecipes.value.map((recipe) => recipe.id)),
);

function saveRecipe(recipe: (typeof recipes.value)[number]) {
  selectedRecipe.value = recipe;
  saveDialogOpen.value = true;
}

function saveWithoutCollection() {
  if (!selectedRecipe.value) return;

  recipeBookStore.saveRecipe(selectedRecipe.value);

  saveDialogOpen.value = false;
  selectedRecipe.value = null;
}

function saveToCollection(collectionId: string) {
  if (!selectedRecipe.value) return;

  recipeBookStore.saveRecipe(selectedRecipe.value);
  recipeBookStore.addRecipeToCollection(
    collectionId,
    selectedRecipe.value.id,
  );

  saveDialogOpen.value = false;
  selectedRecipe.value = null;
}

function openCreateCollectionDialog() {
  saveDialogOpen.value = false;
  createCollectionError.value = '';
  createCollectionDialogOpen.value = true;
}
function createCollectionForRecipe(name: string) {
  if (!selectedRecipe.value) return;

  try {
    const collection = recipeBookStore.createCollection(name);

    recipeBookStore.saveRecipe(selectedRecipe.value);
    recipeBookStore.addRecipeToCollection(
      collection.id,
      selectedRecipe.value.id,
    );

    createCollectionDialogOpen.value = false;
    selectedRecipe.value = null;
  } catch (error) {
    createCollectionError.value = error instanceof Error
      ? error.message
      : 'Could not create collection.';
  }
}

const hasNoResults = computed(
  () => status.value === 'success' && recipes.value.length === 0,
);

// US55 - add a recipe's missing ingredients to the shopping list.
const { addMissing, message, isError, isMessageVisible } =
  useAddMissingIngredients();

const provider = getRecipeProvider();

const RECIPES_LIMIT = 12;
const EXPIRING_RECIPES_LIMIT = 6;

async function searchRecipes() {
  if (!pantryIngredients.value.length) {
    recipeSearchStore.reset();
    return;
  }

  const requestId = recipeSearchStore.startSearch(searchContext.value);

  if (!provider) {
    recipeSearchStore.setError(MISSING_API_KEY_MESSAGE);
    return;
  }

  const filters = {
    diets: dietaryLifestyle.value ? [dietaryLifestyle.value.toLowerCase()] : [],
    intolerances: allergies.value,
    excludeIngredients: excludedIngredients.value,
  };

  const searchedPantryIngredients = [...pantryIngredients.value];

  try {
    // US23 - when products are about to expire, also ask for recipes that use
    // them, so those recipes are always in the results (not only reordered).
    const [expiringRecipes, pantryRecipes] = await Promise.all([
      expiringPantryIngredients.value.length
        ? provider.search({
          ...filters,
          ingredients: expiringPantryIngredients.value,
          number: EXPIRING_RECIPES_LIMIT,
        })
        : Promise.resolve([]),
      provider.search({
        ...filters,
        ingredients: searchedPantryIngredients,
        number: RECIPES_LIMIT,
      }),
    ]);

    if (requestId !== recipeSearchStore.searchRequestId) return;

    recipeSearchStore.setResults(
      mergeRecipeResults(expiringRecipes, pantryRecipes, RECIPES_LIMIT),
      searchedPantryIngredients,
    );
  } catch (error) {
    if (requestId !== recipeSearchStore.searchRequestId) return;

    recipeSearchStore.setError(
      getRecipeErrorMessage(
        error,
        'We could not load recipes right now. Check your connection and try again.',
      ),
    );
  }
}

watch(
  searchContext,
  (context) => {
    if (
      recipeSearchStore.searchContext !== null &&
      recipeSearchStore.searchContext !== context
    ) {
      void searchRecipes();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-8 p-6">
    <header class="space-y-1">
      <h1 class="text-2xl font-bold">
        Recipe discovery
      </h1>

      <p class="text-muted-foreground">
        Find meals you can cook with what you already have in your pantry.
      </p>

      <RouterLink to="/recipes/book"
        class="inline-flex items-center gap-2 text-sm font-medium text-primary underline underline-offset-4"
        data-testid="recipe-book-link">
        <BookOpen class="size-4" />
        My Recipe Book ({{ savedRecipes.length }})
      </RouterLink>
    </header>

    <!-- Pantry stock used for the search -->
    <Card>
      <CardContent class="space-y-4">
        <div class="space-y-1">
          <h2 class="font-semibold">
            Ingredients from your pantry
          </h2>

          <p class="text-sm text-muted-foreground">
            We will look for recipes that use these products.
          </p>
        </div>

        <div v-if="pantryIngredients.length" class="flex flex-wrap gap-2" data-testid="recipe-pantry-ingredients">
          <Badge v-for="ingredient in pantryIngredients" :key="ingredient" variant="secondary"
            data-testid="recipe-pantry-ingredient">
            {{ ingredient }}
          </Badge>
        </div>

        <p v-else class="text-sm text-muted-foreground" data-testid="recipe-pantry-empty">
          Your pantry is empty. Add some products to search for recipes.

          <RouterLink to="/pantry" class="text-primary underline">
            Go to pantry
          </RouterLink>
        </p>

        <div v-if="dietaryLifestyle || allergies.length || excludedIngredients.length"
          class="space-y-1 text-sm text-muted-foreground" data-testid="recipe-restrictions">
          <p v-if="dietaryLifestyle" data-testid="recipe-diet">
            Diet: {{ dietaryLifestyle }}
          </p>

          <p v-if="allergies.length">
            Avoiding allergies: {{ allergies.join(', ') }}
          </p>

          <p v-if="excludedIngredients.length">
            Excluding: {{ excludedIngredients.join(', ') }}
          </p>
        </div>
        <Button :disabled="isLoading || !pantryIngredients.length" data-testid="recipe-search" @click="searchRecipes">
          <Loader2 v-if="isLoading" class="animate-spin" />

          <ChefHat v-else />

          {{ isLoading ? 'Searching...' : 'Find recipes' }}
        </Button>
      </CardContent>
    </Card>

    <!-- Loading -->
    <div v-if="isLoading" class="flex items-center gap-2 text-muted-foreground" role="status"
      data-testid="recipe-loading">
      <Loader2 class="size-4 animate-spin" />
      Looking for recipes...
    </div>

    <!-- API unavailable -->
    <Alert v-else-if="status === 'error'" variant="destructive" data-testid="recipe-error">
      <AlertTitle>
        Recipes unavailable
      </AlertTitle>

      <AlertDescription class="space-y-3">
        <p>{{ errorMessage }}</p>

        <Button variant="outline" size="sm" data-testid="recipe-retry" @click="searchRecipes">
          <RotateCcw />
          Try again
        </Button>
      </AlertDescription>
    </Alert>

    <!-- No results -->
    <Alert v-else-if="hasNoResults" data-testid="recipe-no-results">
      <AlertTitle>
        No recipes found
      </AlertTitle>

      <AlertDescription class="space-y-3">
        <p v-if="hasProfileRestrictions">
          No recipes matched your pantry ingredients and the active profile's dietary restrictions.
        </p>
        <p v-else>
          We could not find recipes that match your pantry right now.
        </p>

        <Button variant="outline" size="sm" data-testid="recipe-retry" @click="searchRecipes">
          <RotateCcw />
          Try again
        </Button>
      </AlertDescription>
    </Alert>

    <!-- Results -->
    <section v-else-if="recipes.length" class="space-y-4" data-testid="recipe-results">
      <h2 class="text-xl font-semibold">
        Results ({{ recipes.length }})
      </h2>

      <div class="flex flex-wrap items-center gap-2">
        <label for="recipe-sort" class="text-sm font-medium">Sort by</label>
        <select id="recipe-sort" v-model="recipeSort" class="rounded-md border bg-background px-3 py-2 text-sm"
          data-testid="recipe-sort">
          <option value="expiring">Expiring ingredients first</option>
          <option value="overlap">Best pantry match</option>
        </select>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card v-for="{ recipe, inPantry, missing, expiring, overlapPercentage } in sortedRecipeCards" :key="recipe.id"
          class="gap-0 overflow-hidden py-0" data-testid="recipe-card">
          <img v-if="recipe.image" :src="recipe.image" :alt="recipe.title" class="h-48 w-full object-cover"
            data-testid="recipe-card-image" />

          <CardContent class="space-y-3 p-4">
            <h3 class="font-semibold" data-testid="recipe-card-title">
              {{ recipe.title }}
            </h3>

            <!-- US23 - uses ingredients expiring within 48 hours -->
            <div v-if="expiring.length" class="flex items-start gap-2" data-testid="recipe-card-expiring">
              <Badge
                class="shrink-0 border-amber-500/50 bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                <Hourglass />
                Use soon
              </Badge>

              <span class="text-sm text-amber-900 dark:text-amber-200">
                Uses expiring:
                {{expiring.map((ingredient) => ingredient.name).join(', ')}}
              </span>
            </div>

            <p v-if="recipe.summary" class="line-clamp-3 text-sm text-muted-foreground"
              data-testid="recipe-card-summary">
              {{ recipe.summary }}
            </p>

            <div class="flex gap-4 text-sm text-muted-foreground">
              <span v-if="recipe.readyInMinutes" class="flex items-center gap-1">
                <Clock class="size-4" />
                {{ recipe.readyInMinutes }} min
              </span>

              <span v-if="recipe.servings" class="flex items-center gap-1">
                <Users class="size-4" />
                {{ recipe.servings }} servings
              </span>
            </div>

            <div class="space-y-1 border-t pt-3 text-sm" data-testid="recipe-card-pantry-match">
              <p class="flex items-center gap-1 font-medium" data-testid="recipe-card-used">
                <Check class="size-4 text-green-600" />
                Uses {{ inPantry.length }} of your ingredients
              </p>

              <p class="text-muted-foreground" data-testid="recipe-card-overlap">
                {{ overlapPercentage === null ? "Pantry match unavailable" : `${overlapPercentage}% pantry match` }}
              </p>

              <p v-if="missing.length" class="flex items-start gap-1 text-muted-foreground"
                data-testid="recipe-card-missing">
                <ShoppingCart class="mt-0.5 size-4 shrink-0" />

                <span>
                  Missing {{ missing.length }}:
                  {{missing.map((ingredient) => ingredient.name).join(', ')}}
                </span>
              </p>

              <p v-else class="text-green-700" data-testid="recipe-card-nothing-missing">
                Nothing to buy
              </p>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2">
              <RouterLink :to="`/recipes/${recipe.id}`" class="text-sm text-primary underline"
                data-testid="recipe-card-link">
                View recipe
              </RouterLink>

              <Button v-if="!savedRecipeIds.has(recipe.id)" variant="outline" size="sm" data-testid="recipe-card-save"
                @click="saveRecipe(recipe)">
                <BookOpen />
                Save recipe
              </Button>

              <Badge v-else variant="secondary" data-testid="recipe-card-saved">
                <Check />
                Saved
              </Badge>

              <Button variant="outline" size="sm" :disabled="!missing.length"
                :title="missing.length ? undefined : 'You already have every ingredient'"
                data-testid="recipe-card-add-missing" @click="addMissing(missing)">
                <ListPlus />
                Add missing to list
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>

    <!-- US55 - shopping list confirmation -->
    <Alert v-if="isMessageVisible" :variant="isError ? 'destructive' : 'default'"
      class="fixed bottom-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 shadow-lg sm:bottom-6"
      :class="isError ? '' : 'border-green-500/50 text-green-700 dark:text-green-400'" role="status"
      data-testid="recipe-shopping-list-message">
      <CheckCircle2 v-if="!isError" class="size-4" />

      <AlertDescription :class="isError ? '' : 'text-green-700 dark:text-green-400'">
        {{ message }}

        <RouterLink v-if="!isError" to="/shopping-list" class="underline">
          View list
        </RouterLink>
      </AlertDescription>
    </Alert>

    <RecipeCollectionSelector v-model:open="saveDialogOpen" :collections="collections"
      :recipe-title="selectedRecipe?.title ?? ''" @select="saveToCollection"
      @save-without-collection="saveWithoutCollection" @create="openCreateCollectionDialog" />

    <CreateCollectionDialog v-model:open="createCollectionDialogOpen" :error-message="createCollectionError"
      @create="createCollectionForRecipe" />
  </div>
</template>