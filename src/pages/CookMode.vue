<script setup lang="ts">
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
  Trophy,
} from 'lucide-vue-next';

import {
  getRecipeErrorMessage,
  getRecipeProvider,
  MISSING_API_KEY_MESSAGE,
} from '@/adapters/recipes';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import CookingTimer from '@/components/cook-mode/CookingTimer.vue';
import TimerCompletionAlerts from '@/components/cook-mode/TimerCompletionAlerts.vue';
import { useCookingTimers } from '@/composables/useCookingTimers';
import { getPantryIngredients, hasIngredient } from '@/lib/pantry-ingredients';
import { usePantryStore } from '@/stores/pantry';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { Recipe, RecipeStepIngredient } from '@/types/recipe';

type PageStatus = 'loading' | 'success' | 'error';

const route = useRoute();
const router = useRouter();

const provider = getRecipeProvider();
const recipeStore = useRecipeBookStore();
const pantryStore = usePantryStore();
const { timers, alerts, setSteps, start, pause, resume, reset, updateDuration, dismiss, clear } =
  useCookingTimers();

const recipe = ref<Recipe | null>(null);
const status = ref<PageStatus>('loading');
const errorMessage = ref('');
const currentStepIndex = ref(0);
const isCompleted = ref(false);
const completedCount = ref(0);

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

function finishRecipe() {
  recipeStore.markAsPrepared(recipeId.value);
  isCompleted.value = true;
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
  isCompleted.value = false;
  clear();

  if (recipeId.value.startsWith('generated-')) {
    const savedRecipe = recipeStore.getRecipeById(recipeId.value);

    if (savedRecipe) {
      recipe.value = savedRecipe;
      status.value = 'success';
    } else {
      status.value = 'error';
      errorMessage.value = 'This generated recipe is no longer in your recipe book.';
    }

    return;
  }

  if (!provider) {
    status.value = 'error';
    errorMessage.value = MISSING_API_KEY_MESSAGE;
    return;
  }

  status.value = 'loading';

  try {
    recipe.value = await provider.getById(recipeId.value);
    setSteps(recipe.value.steps ?? []);
    status.value = 'success';
  } catch (error) {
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
    <header class="mb-6 flex items-center justify-between gap-4">
      <div class="flex min-w-0 items-center gap-2">
        <ChefHat class="size-6 shrink-0 text-primary" />
        <div class="min-w-0">
          <p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cook Mode</p>
          <h1 class="truncate text-lg font-bold" data-testid="cook-mode-recipe-title">
            {{ recipe?.title ?? 'Preparing recipe' }}
          </h1>
        </div>
      </div>
      <Button variant="ghost" size="sm" data-testid="cook-mode-exit" @click="exitCookMode">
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

      <Alert v-if="missingIngredients.length" variant="destructive" data-testid="cook-mode-missing-ingredients">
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
        <AlertDescription>This recipe does not include preparation steps, so Cook Mode cannot be started.
        </AlertDescription>
      </Alert>

      <section v-else-if="isCompleted" class="flex flex-1 flex-col items-center justify-center py-10 text-center"
        data-testid="cook-mode-completion">
        <div class="mb-5 flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Trophy class="size-10" />
        </div>
        <p class="eyebrow">Recipe completed</p>
        <h2 class="mt-2 text-3xl font-bold">Well done!</h2>
        <p class="mt-3 max-w-md text-muted-foreground">
          You made {{ recipe.title }}. Every recipe you complete is another win for your household.
        </p>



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
            <span class="font-medium" data-testid="cook-mode-step-counter">Step {{ currentStepIndex + 1 }} of {{
              steps.length }}</span>
            <span class="text-muted-foreground">{{ Math.round(progress) }}%</span>
          </div>
          <div class="h-2 overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full bg-primary transition-all" :style="{ width: `${progress}%` }"
              data-testid="cook-mode-progress" />
          </div>
        </section>

        <Card class="flex flex-1 flex-col">
          <CardContent class="flex flex-1 flex-col gap-7 p-5 sm:p-8">
            <div>
              <p class="eyebrow">Step {{ currentStep?.number ?? currentStepIndex + 1 }}</p>
              <p class="mt-4 text-2xl font-semibold leading-relaxed sm:text-3xl" data-testid="cook-mode-instruction">
                {{ currentStep?.instruction }}
              </p>
            </div>

            <CookingTimer v-if="currentStepTimer" :timer="currentStepTimer" @start="start(currentStepTimer.stepId)"
              @pause="pause(currentStepTimer.stepId)" @resume="resume(currentStepTimer.stepId)"
              @reset="reset(currentStepTimer.stepId)"
              @update-duration="updateDuration(currentStepTimer.stepId, $event)" />

            <section class="mt-auto border-t pt-5" data-testid="cook-mode-step-ingredients">
              <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Ingredients for this
                step</h2>
              <ul v-if="currentStep?.ingredients.length" class="space-y-3">
                <li v-for="(ingredient, index) in currentStep.ingredients"
                  :key="`${ingredient.id ?? ingredient.name}-${index}`" class="flex items-center gap-3 text-base"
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
          </CardContent>
        </Card>

        <footer class="mt-5 grid grid-cols-2 gap-3">
          <Button variant="outline" :disabled="isFirstStep" data-testid="cook-mode-previous" @click="previousStep">
            <ChevronLeft />
            Previous
          </Button>
          <Button v-if="!isLastStep" data-testid="cook-mode-next" @click="nextStep">
            Next
            <ChevronRight />
          </Button>
          <Button v-else data-testid="cook-mode-finish" @click="finishRecipe">
            <Trophy />
            Finish recipe
          </Button>
        </footer>
      </template>
    </template>
  </main>
</template>
