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
  Loader2,
  Trophy,
  X,
} from 'lucide-vue-next';

import {
  getRecipeErrorMessage,
  getRecipeProvider,
  MISSING_API_KEY_MESSAGE,
} from '@/adapters/recipes';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Recipe, RecipeStepIngredient } from '@/types/recipe';
import { useRecipeBookStore } from '@/stores/recipeBook';

type PageStatus = 'loading' | 'success' | 'error';

const route = useRoute();
const router = useRouter();

const provider = getRecipeProvider();
const recipeStore = useRecipeBookStore();

const recipe = ref<Recipe | null>(null);
const status = ref<PageStatus>('loading');
const errorMessage = ref('');
const currentStepIndex = ref(0);
const isCompleted = ref(false);
const completedCount = ref(0);

const recipeId = computed(() => String(route.params.id ?? ''));
const steps = computed(() => recipe.value?.steps ?? []);
const currentStep = computed(() => steps.value[currentStepIndex.value]);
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
  recipeStore.markAsPrepared(recipeId.value)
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

    <Alert v-else-if="status === 'error'" variant="destructive" data-testid="cook-mode-error">
      <AlertTitle>Recipe unavailable</AlertTitle>
      <AlertDescription>{{ errorMessage }}</AlertDescription>
      <Button class="mt-3" variant="outline" size="sm" @click="loadRecipe">Try again</Button>
    </Alert>

    <template v-else-if="recipe">
      <Alert v-if="!steps.length" data-testid="cook-mode-no-steps">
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
