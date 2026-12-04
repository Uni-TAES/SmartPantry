<script
  setup
  lang="ts"
>
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { ArrowLeft, ArrowRight, ChefHat, Loader2 } from 'lucide-vue-next';
import { getRecipeErrorMessage, getRecipeProvider, MISSING_API_KEY_MESSAGE } from '@/adapters/recipes';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Recipe, RecipeStepIngredient } from '@/types/recipe';

type PageStatus = 'loading' | 'success' | 'error';
const route = useRoute();
const recipe = ref<Recipe | null>(null);
const status = ref<PageStatus>('loading');
const errorMessage = ref('');
const currentStepIndex = ref(0);
const recipeId = computed(() => String(route.params.id ?? ''));
const steps = computed(() => recipe.value?.steps ?? []);
const currentStep = computed(() => steps.value[currentStepIndex.value]);
const isFirstStep = computed(() => currentStepIndex.value === 0);
const isLastStep = computed(() => currentStepIndex.value >= steps.value.length - 1);
const provider = getRecipeProvider();

async function loadRecipe() {
  recipe.value = null;
  currentStepIndex.value = 0;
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
    errorMessage.value = getRecipeErrorMessage(error, 'We could not load this recipe right now. Check your connection and try again.');
  }
}
function previousStep() {
  if (!isFirstStep.value) currentStepIndex.value -= 1;
}
function nextStep() {
  if (!isLastStep.value) currentStepIndex.value += 1;
}
function formatAmount(ingredient: RecipeStepIngredient): string {
  if (ingredient.amount === undefined) return '';
  const amount = Number.isInteger(ingredient.amount) ? String(ingredient.amount) : String(Math.round(ingredient.amount * 100) / 100);
  return [amount, ingredient.unit].filter(Boolean).join(' ');
}
onMounted(loadRecipe);
watch(recipeId, loadRecipe);
</script>

<template>
  <main class="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 p-4 pb-8 sm:p-6" data-testid="cook-mode">
    <RouterLink :to="`/recipes/${recipeId}`"
      class="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      data-testid="cook-mode-back">
      <ArrowLeft class="size-4" /> Exit Cook Mode
    </RouterLink>
    <div v-if="status === 'loading'" class="flex items-center gap-2 text-muted-foreground" role="status"
      data-testid="cook-mode-loading">
      <Loader2 class="size-4 animate-spin" /> Loading recipe...
    </div>
    <Alert v-else-if="status === 'error'" variant="destructive" data-testid="cook-mode-error">
      <AlertTitle>Recipe unavailable</AlertTitle>
      <AlertDescription>{{ errorMessage }}</AlertDescription>
    </Alert>
    <template v-else-if="recipe && steps.length">
      <header class="space-y-2">
        <div class="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <ChefHat class="size-4" /> Cook Mode
        </div>
        <h1 class="text-2xl font-bold" data-testid="cook-mode-recipe-title">{{ recipe.title }}</h1>
        <p class="text-sm text-muted-foreground" data-testid="cook-mode-step-counter" aria-live="polite">Step {{
          currentStepIndex + 1 }} of {{ steps.length }}</p>
        <div class="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar"
          :aria-valuenow="currentStepIndex + 1" :aria-valuemin="1" :aria-valuemax="steps.length"
          :aria-label="`Step ${currentStepIndex + 1} of ${steps.length}`">
          <div class="h-full rounded-full bg-primary transition-all"
            :style="{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }" />
        </div>
      </header>
      <Card class="flex-1">
        <CardContent class="space-y-6 p-5 sm:p-8">
          <section class="space-y-3" aria-live="polite">
            <p class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Instruction {{
              currentStep?.number ?? currentStepIndex + 1 }}</p>
            <p class="text-xl leading-relaxed sm:text-2xl" data-testid="cook-mode-instruction">{{
              currentStep?.instruction }}</p>
          </section>
          <section class="space-y-3" data-testid="cook-mode-ingredients">
            <h2 class="font-semibold">Ingredients for this step</h2>
            <p v-if="!currentStep?.ingredients.length" class="text-sm text-muted-foreground"
              data-testid="cook-mode-no-step-ingredients">No specific ingredients are listed for this step.</p>
            <ul v-else class="divide-y">
              <li v-for="(ingredient, index) in currentStep.ingredients"
                :key="`${ingredient.id ?? ingredient.name}-${index}`"
                class="flex items-center justify-between gap-4 py-3 text-sm" data-testid="cook-mode-ingredient">
                <span>{{ ingredient.name }}</span><span v-if="formatAmount(ingredient)"
                  class="shrink-0 font-medium tabular-nums">{{ formatAmount(ingredient) }}</span>
              </li>
            </ul>
          </section>
        </CardContent>
      </Card>
      <nav class="grid grid-cols-2 gap-3" aria-label="Recipe steps">
        <Button variant="outline" :disabled="isFirstStep" data-testid="cook-mode-previous" @click="previousStep">
          <ArrowLeft /> Previous
        </Button>
        <Button :disabled="isLastStep" data-testid="cook-mode-next" @click="nextStep">Next
          <ArrowRight />
        </Button>
      </nav>
    </template>
    <Alert v-else-if="recipe" data-testid="cook-mode-no-steps">
      <AlertTitle>Cooking steps unavailable</AlertTitle>
      <AlertDescription>This recipe does not include preparation steps, so Cook Mode cannot be started.
      </AlertDescription>
      <Button as-child variant="outline" class="mt-3">
        <RouterLink :to="`/recipes/${recipeId}`">Back to recipe</RouterLink>
      </Button>
    </Alert>
  </main>
</template>
