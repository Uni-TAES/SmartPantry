<script
  setup
  lang="ts"
>
import { computed, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  ChefHat,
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
import { useSaveRecipe } from '@/composables/useSaveRecipe';
import {
  CreateCollectionDialog,
  RecipeCollectionSelector,
} from '@/components/recipe-book';
import {
  getPantryIngredients,
  hasIngredient,
  withSearchPantryMatch,
} from '@/lib/pantry-ingredients';
import { usePantryStore } from '@/stores/pantry';
import { useRecipeSearchStore } from '@/stores/recipeSearch';
import type { Recipe, RecipeIngredient } from '@/types/recipe';

type DetailsStatus = 'loading' | 'success' | 'error';

const route = useRoute();
const router = useRouter();
const { products } = storeToRefs(usePantryStore());
const { recipes: searchResults } = storeToRefs(useRecipeSearchStore());

const recipe = ref<Recipe | null>(null);
const status = ref<DetailsStatus>('loading');
const errorMessage = ref('');

const recipeId = computed(() => String(route.params.id ?? ''));

const pantryIngredients = computed(() =>
  getPantryIngredients(products.value),
);

// Use the pantry match Spoonacular gave for this recipe in the search, plus
// the same name comparison as the recipe cards, so both always agree.
const ingredients = computed(() => {
  const searched = searchResults.value.find(
    (result) => result.id === recipe.value?.id,
  );

  return withSearchPantryMatch(
    recipe.value?.ingredients ?? [],
    searched?.ingredients ?? [],
  ).map((ingredient) => ({
    ...ingredient,
    inPantry: hasIngredient(ingredient, pantryIngredients.value),
  }));
});

const ingredientsInPantry = computed(
  () => ingredients.value.filter((ingredient) => ingredient.inPantry).length,
);

const missingIngredients = computed(() =>
  ingredients.value.filter((ingredient) => !ingredient.inPantry),
);

// US55 - add the missing ingredients to the shopping list.
const { addMissing, message, isError, isMessageVisible } =
  useAddMissingIngredients();

const {
  collections,
  selectedRecipe,
  saveDialogOpen,
  createCollectionDialogOpen,
  createCollectionError,
  savedRecipeIds,
  saveRecipe,
  saveWithoutCollection,
  saveToCollection,
  openCreateCollectionDialog,
  createCollectionForRecipe,
} = useSaveRecipe();

const provider = getRecipeProvider();

async function loadRecipe() {
  recipe.value = null;
  errorMessage.value = '';

  if (!provider) {
    status.value = 'error';
    errorMessage.value = MISSING_API_KEY_MESSAGE;
    return;
  }

  status.value = 'loading';

  try {
    recipe.value = await provider.getById(recipeId.value);
    status.value = 'success';
  } catch (error) {
    status.value = 'error';
    errorMessage.value = getRecipeErrorMessage(
      error,
      'We could not load this recipe right now. Check your connection and try again.',
    );
  }
}

function startCooking() {
  if (!recipe.value?.steps?.length) return;
  void router.push(`/recipes/${recipe.value.id}/cook`);
}

function formatAmount(ingredient: RecipeIngredient): string {
  if (!ingredient.amount) return '';

  const amount = Number.isInteger(ingredient.amount)
    ? String(ingredient.amount)
    : String(Math.round(ingredient.amount * 100) / 100);

  return [amount, ingredient.unit].filter(Boolean).join(' ');
}

onMounted(loadRecipe);
watch(recipeId, loadRecipe);
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6 p-6">
    <RouterLink to="/recipes" class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      data-testid="recipe-details-back">
      <ArrowLeft class="size-4" />
      Back to recipes
    </RouterLink>

    <!-- Loading -->
    <div v-if="status === 'loading'" class="flex items-center gap-2 text-muted-foreground" role="status"
      data-testid="recipe-details-loading">
      <Loader2 class="size-4 animate-spin" />
      Loading recipe...
    </div>

    <!-- API unavailable -->
    <Alert v-else-if="status === 'error'" variant="destructive" data-testid="recipe-details-error">
      <AlertTitle>Recipe unavailable</AlertTitle>
      <AlertDescription class="space-y-3">
        <p>{{ errorMessage }}</p>
        <Button variant="outline" size="sm" data-testid="recipe-details-retry" @click="loadRecipe">
          <RotateCcw />
          Try again
        </Button>
      </AlertDescription>
    </Alert>

    <!-- Recipe -->
    <article v-else-if="recipe" class="space-y-6" data-testid="recipe-details">
      <img v-if="recipe.image" :src="recipe.image" :alt="recipe.title" class="h-64 w-full rounded-lg object-cover"
        data-testid="recipe-details-image" />

      <header class="space-y-3">
        <h1 class="text-2xl font-bold" data-testid="recipe-details-title">
          {{ recipe.title }}
        </h1>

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

        <p v-if="recipe.summary" class="text-muted-foreground" data-testid="recipe-details-summary">
          {{ recipe.summary }}
        </p>
      </header>

      <div class="space-y-2">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button class="w-full sm:w-auto" :disabled="!recipe.steps?.length" data-testid="recipe-details-start-cooking"
            @click="startCooking">
            <ChefHat />
            Start Cooking
          </Button>

          <Button v-if="!savedRecipeIds.has(recipe.id)" variant="outline" class="w-full sm:w-auto"
            data-testid="recipe-details-save" @click="saveRecipe(recipe)">
            <Bookmark />
            Save recipe
          </Button>

          <Badge v-else variant="secondary" class="h-11 w-full justify-center rounded-lg px-4 text-sm sm:w-auto md:h-9"
            data-testid="recipe-details-saved">
            <Check />
            Saved in your recipe book
          </Badge>
        </div>

        <p v-if="!recipe.steps?.length" class="text-sm text-muted-foreground" data-testid="recipe-details-no-steps">
          Cooking instructions are not available for this recipe, so Cook Mode cannot be started.
        </p>
      </div>

      <Card>
        <CardContent class="space-y-4">
          <div class="space-y-1">
            <h2 class="font-semibold">Ingredients</h2>
            <p class="text-sm text-muted-foreground" data-testid="recipe-details-pantry-count">
              You have {{ ingredientsInPantry }} of
              {{ ingredients.length }} ingredients in your pantry.
            </p>
          </div>

          <ul class="divide-y">
            <li v-for="(ingredient, index) in ingredients" :key="`${ingredient.id ?? ingredient.name}-${index}`"
              class="flex items-center justify-between gap-4 py-2 text-sm" data-testid="recipe-details-ingredient"
              :data-in-pantry="ingredient.inPantry">
              <span>
                <span v-if="formatAmount(ingredient)" class="text-muted-foreground">
                  {{ formatAmount(ingredient) }}
                </span>
                {{ ingredient.name }}
              </span>

              <span v-if="ingredient.inPantry" class="flex shrink-0 items-center gap-1 text-green-700">
                <Check class="size-4" />
                In pantry
              </span>
              <span v-else class="flex shrink-0 items-center gap-1 text-muted-foreground">
                <ShoppingCart class="size-4" />
                Missing
              </span>
            </li>
          </ul>

          <Button class="w-full sm:w-auto" :disabled="!missingIngredients.length"
            data-testid="recipe-details-add-missing" @click="addMissing(missingIngredients)">
            <ListPlus />
            Add {{ missingIngredients.length }} missing to shopping list
          </Button>

          <p v-if="!missingIngredients.length" class="text-sm text-green-700"
            data-testid="recipe-details-nothing-missing">
            You have every ingredient. Nothing to buy.
          </p>
        </CardContent>
      </Card>
    </article>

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
