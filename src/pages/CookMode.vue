<script
  setup
  lang="ts"
>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Award,
  ChefHat,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  RefreshCw,
  Loader2,
  Minus,
  Plus,
  Trophy,
  X,
} from 'lucide-vue-next';

import { getRecipeErrorMessage } from '@/adapters/recipes';
import { getRecipeById } from '@/services/recipe-repository';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { Recipe, RecipeStepIngredient } from '@/types/recipe';
import { useRecipeBookStore } from '@/stores/recipeBook';
import {
  useMealCompletion,
  type MealCompletionResult,
} from '@/composables/useMealCompletion';
import { normalizeUnit } from '@/lib/units';
import CookingTimer from '@/components/cook-mode/CookingTimer.vue';
import TimerCompletionAlerts from '@/components/cook-mode/TimerCompletionAlerts.vue';
import { useCookingTimers } from '@/composables/useCookingTimers';
import { getPantryIngredients, hasIngredient } from '@/lib/pantry-ingredients';
import { usePantryStore } from '@/stores/pantry';

type PageStatus = 'loading' | 'success' | 'error';
type CookPhase = 'cooking' | 'summary' | 'completed';

const route = useRoute();
const router = useRouter();

const recipeStore = useRecipeBookStore();
const pantryStore = usePantryStore();
const {
  timers,
  alerts,
  setSteps,
  start,
  pause,
  resume,
  reset,
  updateDuration,
  dismiss,
  clear,
} = useCookingTimers();

const recipe = ref<Recipe | null>(null);
const status = ref<PageStatus>('loading');
const errorMessage = ref('');
const currentStepIndex = ref(0);
const phase = ref<CookPhase>('cooking');
const completionResult = ref<MealCompletionResult | null>(null);

const mealCompletion = useMealCompletion(recipe);
const {
  items: consumptionItems,
  errors: consumptionErrors,
  isValid: consumptionIsValid,
  isSaved: recipeIsSaved,
  saveToRecipeBook,
} = mealCompletion;

const savedRecipe = computed(() => recipeStore.getRecipeById(recipeId.value));
const completedCount = computed(() =>
  recipeStore.recipes.reduce((total, saved) => total + (saved.preparationCount ?? 0), 0),
);

const recipeId = computed(() => String(route.params.id ?? ''));
const steps = computed(() => recipe.value?.steps ?? []);
const currentStep = computed(() => steps.value[currentStepIndex.value]);
const currentStepTimer = computed(() => {
  const step = currentStep.value;
  return step ? timers[String(step.number)] : undefined;
});
const pantryIngredients = computed(() =>
  getPantryIngredients(pantryStore.products),
);
const missingIngredients = computed(() =>
  (recipe.value?.ingredients ?? []).filter(
    (ingredient) => !hasIngredient(ingredient, pantryIngredients.value),
  ),
);
const isFirstStep = computed(() => currentStepIndex.value === 0);
const isLastStep = computed(
  () => steps.value.length > 0 && currentStepIndex.value === steps.value.length - 1,
);
const progress = computed(() =>
  steps.value.length ? ((currentStepIndex.value + 1) / steps.value.length) * 100 : 0,
);
const earnedBadges = computed(() => {
  const badges = [
    { threshold: 1, label: 'First dish', description: 'Completed your first recipe.' },
    { threshold: 5, label: 'Home cook', description: 'Completed five recipes.' },
    { threshold: 10, label: 'Kitchen regular', description: 'Completed ten recipes.' },
  ];

  return badges.filter((badge) => completedCount.value >= badge.threshold);
});

function exitCookMode() {
  void router.push(`/recipes/${recipeId.value}`);
}

function previousStep() {
  if (currentStepIndex.value > 0) currentStepIndex.value -= 1;
}

function nextStep() {
  if (currentStepIndex.value < steps.value.length - 1) {
    currentStepIndex.value += 1;
  }
}

// US45 - Finishing the last step opens the summary; nothing is saved or
// counted until the user confirms or skips there.
function finishRecipe() {
  mealCompletion.start();
  phase.value = 'summary';
}

// US65 - Going back abandons the completion, so the counter stays the same.
function backToSteps() {
  phase.value = 'cooking';
}

async function confirmMeal() {
  const result = await mealCompletion.confirm();

  if (!result) return;

  completionResult.value = result;
  phase.value = 'completed';
}

async function skipStockUpdate() {
  const result = await mealCompletion.skip();

  if (!result) return;

  completionResult.value = result;
  phase.value = 'completed';
}

// Steps for the - and + buttons: 10 g or ml, 0.1 kg or l, otherwise 1.
function adjustStep(unit: string): number {
  const normalized = normalizeUnit(unit);

  if (normalized === 'g' || normalized === 'ml') return 10;
  if (normalized === 'kg' || normalized === 'l') return 0.1;

  return 1;
}

function exceedsStock(consumed: string, available: number | null): boolean {
  return available !== null && Number(consumed) > available;
}

function formatAmount(ingredient: RecipeStepIngredient): string {
  if (ingredient.amount === undefined) return '';

  const amount = Number.isInteger(ingredient.amount)
    ? String(ingredient.amount)
    : String(Math.round(ingredient.amount * 100) / 100);

  return [amount, ingredient.unit].filter(Boolean).join(' ');
}

async function loadRecipe() {
  recipe.value = null;
  errorMessage.value = '';
  currentStepIndex.value = 0;
  phase.value = 'cooking';
  completionResult.value = null;
  clear();
  status.value = 'loading';

  console.log(`[CookMode] Loading recipe ${recipeId.value}`);

  try {
    recipe.value = await getRecipeById(recipeId.value);

    console.log(`[CookMode] Recipe loaded successfully: ${recipe.value.title}`);

    setSteps(recipe.value.steps ?? []);
    status.value = 'success';
  } catch (error) {
    console.error(`[CookMode] Failed to load recipe ${recipeId.value}:`, error);

    status.value = 'error';
    errorMessage.value = getRecipeErrorMessage(
      error,
      'We could not load this recipe right now. Check your connection and try again.',
    );
  }
}

onMounted(loadRecipe);
watch(recipeId, loadRecipe);
</script>

<template>
  <main class="mx-auto flex min-h-[calc(100dvh-1rem)] w-full max-w-3xl flex-col px-4 py-5 sm:px-6 sm:py-8"
    data-testid="cook-mode">
    <header class="mb-6 flex items-center justify-between gap-4 border-b pb-4">
      <div class="flex min-w-0 items-center gap-3">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <ChefHat class="size-5" />
        </span>
        <div class="min-w-0">
          <p class="eyebrow">Cook Mode</p>
          <h1 class="truncate text-lg font-bold" data-testid="cook-mode-recipe-title">
            {{ recipe?.title ?? 'Preparing recipe' }}
          </h1>
        </div>
      </div>
      <Button class="shrink-0 bg-sun text-sun-foreground hover:bg-sun/80" data-testid="cook-mode-exit"
        @click="exitCookMode">
        <X />
        Exit
      </Button>
    </header>

    <div v-if="status === 'loading'" class="flex flex-1 items-center justify-center gap-2 text-muted-foreground"
      role="status" data-testid="cook-mode-loading">
      <Loader2 class="size-5 animate-spin" />
      Loading cooking instructions...
    </div>

    <Alert v-else-if="status === 'error'" variant="destructive" class="mx-auto w-full max-w-lg"
      data-testid="cook-mode-error">
      <div class="flex flex-col gap-4">
        <div class="space-y-1">
          <AlertTitle class="text-base">We couldn't load this recipe</AlertTitle>
          <AlertDescription class="leading-relaxed">
            {{ errorMessage || 'Something went wrong while loading the recipe. Please try again.' }}
          </AlertDescription>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <Button size="sm" @click="loadRecipe" data-testid="cook-mode-retry">
            <RefreshCw class="mr-2 size-4" />
            Try again
          </Button>

          <Button variant="outline" size="sm" @click="$router.back()">
            Go back
          </Button>
        </div>
      </div>
    </Alert>

    <template v-else-if="recipe">
      <TimerCompletionAlerts :alerts="alerts" @dismiss="(stepId) => dismiss(stepId)" />

      <Alert v-if="phase === 'cooking' && missingIngredients.length" variant="destructive"
        data-testid="cook-mode-missing-ingredients">
        <AlertTitle>Missing ingredients</AlertTitle>
        <AlertDescription>
          You need all the ingredients in your pantry before starting this recipe.
          <ul class="mt-2 list-disc space-y-1 pl-5">
            <li v-for="ingredient in missingIngredients" :key="ingredient.id ?? ingredient.name">
              {{ ingredient.name }}
            </li>
          </ul>
          <Button class="mt-3" variant="outline" size="sm" @click="exitCookMode">
            Back to recipe
          </Button>
        </AlertDescription>
      </Alert>

      <Alert v-else-if="!steps.length" data-testid="cook-mode-no-steps">
        <AlertTitle>No cooking instructions</AlertTitle>
        <AlertDescription>
          This recipe does not include preparation steps, so Cook Mode cannot be started.
        </AlertDescription>
      </Alert>

      <section v-else-if="phase === 'summary'" class="flex flex-1 flex-col gap-5" data-testid="meal-summary">
        <div>
          <p class="eyebrow">Meal completion</p>
          <h2 class="mt-2 text-2xl font-bold">What did you use?</h2>
          <p class="mt-2 text-sm text-muted-foreground">
            Check the quantities used. Confirm them to update your pantry, change any that differ, or skip the
            pantry update.
          </p>
        </div>

        <ul v-if="consumptionItems.length" class="space-y-3">
          <li v-for="item in consumptionItems" :key="item.key" class="rounded-lg border bg-card p-3"
            data-testid="meal-summary-item">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold capitalize" data-testid="meal-summary-name">{{ item.name }}</p>
                <p v-if="item.productId" class="text-xs text-muted-foreground" data-testid="meal-summary-available">
                  In pantry: {{ item.available }} {{ item.unit }} ({{ item.productName }})
                </p>
                <p v-else class="text-xs text-muted-foreground" data-testid="meal-summary-not-in-pantry">
                  Not in your pantry
                </p>
              </div>

              <div v-if="item.productId" class="flex items-center gap-2">
                <Button variant="outline" size="icon" class="size-8" :aria-label="`Use less ${item.name}`"
                  data-testid="meal-summary-decrease" @click="mealCompletion.adjust(item.key, -adjustStep(item.unit))">
                  <Minus />
                </Button>
                <Input v-model="item.consumed" inputmode="decimal" class="h-8 w-20 text-center"
                  :aria-label="`Quantity of ${item.name} used`" :aria-invalid="!!consumptionErrors[item.key]"
                  data-testid="meal-summary-quantity" />
                <Button variant="outline" size="icon" class="size-8" :aria-label="`Use more ${item.name}`"
                  data-testid="meal-summary-increase" @click="mealCompletion.adjust(item.key, adjustStep(item.unit))">
                  <Plus />
                </Button>
                <span class="w-12 text-sm text-muted-foreground" data-testid="meal-summary-unit">{{ item.unit }}</span>
              </div>
              <span v-else class="text-sm text-muted-foreground" data-testid="meal-summary-recipe-quantity">
                {{ [item.consumed, item.unit].filter(Boolean).join(' ') }}
              </span>
            </div>

            <p v-if="item.productId && consumptionErrors[item.key]" class="mt-2 text-xs text-destructive"
              data-testid="meal-summary-error">
              {{ consumptionErrors[item.key] }}
            </p>
            <p v-else-if="item.productId && !item.converted" class="mt-2 text-xs text-muted-foreground"
              data-testid="meal-summary-unit-warning">
              The recipe uses a different unit. Enter how much you used in {{ item.unit }}.
            </p>
            <p v-else-if="exceedsStock(item.consumed, item.available)"
              class="mt-2 text-xs text-amber-700 dark:text-amber-300" data-testid="meal-summary-shortage">
              You only have {{ item.available }} {{ item.unit }}. It will be removed from your pantry.
            </p>
          </li>
        </ul>
        <p v-else class="text-sm text-muted-foreground" data-testid="meal-summary-empty">
          This recipe has no ingredients to review.
        </p>

        <label v-if="!recipeIsSaved" class="flex items-center gap-3 rounded-lg border p-3 text-sm">
          <input v-model="saveToRecipeBook" type="checkbox" class="size-4 accent-primary"
            data-testid="meal-summary-save" />
          Save this recipe to my Recipe Book
        </label>

        <div class="mt-auto grid gap-3 sm:grid-cols-2">
          <Button :disabled="!consumptionIsValid" data-testid="meal-summary-confirm" @click="confirmMeal">
            <CheckCircle2 />
            Confirm and update pantry
          </Button>
          <Button variant="outline" data-testid="meal-summary-skip" @click="skipStockUpdate">
            Skip pantry update
          </Button>
          <Button variant="ghost" class="sm:col-span-2" data-testid="meal-summary-back" @click="backToSteps">
            <ChevronLeft />
            Back to steps
          </Button>
        </div>
      </section>

      <section v-else-if="phase === 'completed'" class="flex flex-1 flex-col items-center justify-center py-10 text-center"
        data-testid="cook-mode-completion">
        <div class="mb-5 flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Trophy class="size-10" />
        </div>
        <p class="eyebrow">Recipe completed</p>
        <h2 class="mt-2 text-3xl font-bold">Well done!</h2>
        <p class="mt-3 max-w-md text-muted-foreground">
          You made {{ recipe.title }}. Every recipe you complete is another win for your household.
        </p>

        <div class="mt-6 w-full max-w-sm space-y-2 rounded-lg border bg-card p-4 text-left text-sm"
          data-testid="cook-mode-result">
          <p v-if="completionResult?.stockUpdated" data-testid="cook-mode-stock-updated">
            Your pantry was updated with the quantities you used.
          </p>
          <p v-else data-testid="cook-mode-stock-skipped">Your pantry was not changed.</p>
          <p v-if="completionResult?.removed.length" data-testid="cook-mode-removed">
            Used up and removed: {{ completionResult.removed.join(', ') }}.
          </p>
          <p v-if="savedRecipe" data-testid="cook-mode-cooked-count">
            You have cooked this recipe {{ savedRecipe.preparationCount }}
            {{ savedRecipe.preparationCount === 1 ? 'time' : 'times' }}.
          </p>
        </div>

        <div v-if="earnedBadges.length" class="mt-6 w-full max-w-sm space-y-3" data-testid="cook-mode-earned-badges">
          <h3 class="font-semibold">Achievements unlocked</h3>
          <div v-for="badge in earnedBadges" :key="badge.threshold"
            class="flex items-center gap-3 rounded-lg border bg-card p-3 text-left">
            <div
              class="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <Award class="size-5" />
            </div>
            <div>
              <p class="font-semibold">{{ badge.label }}</p>
              <p class="text-sm text-muted-foreground">{{ badge.description }}</p>
            </div>
          </div>
        </div>

        <Button class="mt-8 w-full max-w-sm" data-testid="cook-mode-finish-exit" @click="exitCookMode">
          <CheckCircle2 />
          Back to recipe
        </Button>
      </section>

      <template v-else>
        <section class="mb-6 space-y-2" aria-label="Cooking progress">
          <div class="flex items-center justify-between text-sm">
            <span class="font-medium" data-testid="cook-mode-step-counter">
              Step {{ currentStepIndex + 1 }} of {{ steps.length }}
            </span>
            <span class="text-muted-foreground">{{ Math.round(progress) }}%</span>
          </div>
          <div class="h-2 overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full bg-primary transition-all" :style="{ width: `${progress}%` }"
              data-testid="cook-mode-progress" />
          </div>
        </section>

        <Card>
          <CardContent class="p-5 sm:p-8">
            <div class="flex items-center gap-3">
              <span
                class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-heading font-bold text-primary-foreground">
                {{ currentStep?.number ?? currentStepIndex + 1 }}
              </span>
              <p class="eyebrow">Step {{ currentStep?.number ?? currentStepIndex + 1 }}</p>
            </div>
            <p class="mt-4 text-2xl font-semibold leading-relaxed sm:text-3xl" data-testid="cook-mode-instruction">
              {{ currentStep?.instruction }}
            </p>

            <CookingTimer v-if="currentStepTimer" :timer="currentStepTimer" @start="start(currentStepTimer.stepId)"
              @pause="pause(currentStepTimer.stepId)" @resume="resume(currentStepTimer.stepId)"
              @reset="reset(currentStepTimer.stepId)"
              @update-duration="updateDuration(currentStepTimer.stepId, $event)" />
          </CardContent>
        </Card>

        <section class="mt-4 rounded-2xl border border-primary/20 bg-accent/60 p-4 sm:p-5"
          data-testid="cook-mode-step-ingredients">
          <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-accent-foreground">Ingredients for this
            step</h2>
          <ul v-if="currentStep?.ingredients.length" class="flex flex-wrap gap-2">
            <li v-for="(ingredient, index) in currentStep.ingredients"
              :key="`${ingredient.id ?? ingredient.name}-${index}`"
              class="flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-base"
              data-testid="cook-mode-step-ingredient">
              <CircleCheck class="size-4 shrink-0 text-primary" />
              <span>
                <span v-if="formatAmount(ingredient)" class="font-semibold">{{ formatAmount(ingredient) }} </span>
                {{ ingredient.name }}
              </span>
            </li>
          </ul>
          <p v-else class="text-sm text-muted-foreground" data-testid="cook-mode-no-step-ingredients">
            No specific ingredients are listed for this step. Follow the instruction above.
          </p>
        </section>

        <footer class="mt-auto grid grid-cols-2 gap-3 pt-6">
          <Button variant="outline" size="lg" :disabled="isFirstStep" data-testid="cook-mode-previous"
            @click="previousStep">
            <ChevronLeft />
            Previous
          </Button>
          <Button v-if="!isLastStep" size="lg" data-testid="cook-mode-next" @click="nextStep">
            Next
            <ChevronRight />
          </Button>
          <Button v-else size="lg" data-testid="cook-mode-finish" @click="finishRecipe">
            <Trophy />
            Finish recipe
          </Button>
        </footer>
      </template>
    </template>
  </main>
</template>
