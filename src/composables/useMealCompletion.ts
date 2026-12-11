import { computed, ref, type Ref } from 'vue';
import {
  buildConsumptionItems,
  computeStockChanges,
  validateConsumed,
  type ConsumptionItem,
} from '@/lib/meal-completion';
import { usePantryStore } from '@/stores/pantry';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { Recipe } from '@/types/recipe';

export interface MealCompletionResult {
  stockUpdated: boolean;
  removed: string[];
  shortages: string[];
}

// US45, US49, US58, US61, US64, US65 - The meal completion step after the last
// cooking step: review and adjust what was used, then confirm (updating the
// pantry) or skip the stock update. Either way the completion is counted.
// Leaving before that counts nothing.
export function useMealCompletion(recipe: Ref<Recipe | null>) {
  const pantryStore = usePantryStore();
  const recipeBookStore = useRecipeBookStore();

  const items = ref<ConsumptionItem[]>([]);
  const saveToRecipeBook = ref(false);

  const isSaved = computed(() =>
    Boolean(recipe.value && recipeBookStore.getRecipeById(recipe.value.id)),
  );

  const errors = computed(() =>
    Object.fromEntries(
      items.value.map((item) => [item.key, validateConsumed(item.consumed)]),
    ) as Record<string, string | null>,
  );

  const isValid = computed(() =>
    items.value.every((item) => !item.productId || !errors.value[item.key]),
  );

  function start() {
    items.value = buildConsumptionItems(recipe.value?.ingredients ?? [], pantryStore.products);
    saveToRecipeBook.value = false;
  }

  function adjust(key: string, change: number) {
    const item = items.value.find((candidate) => candidate.key === key);

    if (!item) return;

    const current = validateConsumed(item.consumed) ? 0 : Number(item.consumed);
    item.consumed = String(Math.max(0, Math.round((current + change) * 100) / 100));
  }

  // US65 - Save the recipe if the user chose to, then count the completion
  // exactly once, for recipes already saved and newly saved alike.
  // saveRecipe is async, so the recipe must be in the book before it is counted.
  async function registerCompletion() {
    if (!recipe.value) return;

    if (saveToRecipeBook.value && !isSaved.value) {
      await recipeBookStore.saveRecipe(recipe.value);
    }

    recipeBookStore.markAsPrepared(recipe.value.id);
  }

  // US49 + US61 - Deduct the confirmed quantities from the pantry.
  async function confirm(): Promise<MealCompletionResult | null> {
    if (!recipe.value || !isValid.value) return null;

    const changes = computeStockChanges(items.value, pantryStore.products);
    const removed = changes.removals.map(
      (id) => pantryStore.products.find((product) => product.id === id)?.name ?? '',
    );

    for (const { id, quantity } of changes.updates) {
      const product = pantryStore.products.find((candidate) => candidate.id === id);

      if (!product) continue;

      const { id: _id, ...data } = product;
      pantryStore.updateProduct(id, { ...data, quantity });
    }

    for (const id of changes.removals) {
      pantryStore.deleteProduct(id);
    }

    await registerCompletion();

    return { stockUpdated: true, removed, shortages: changes.shortages };
  }

  // US64 - Finish the meal without touching the pantry.
  async function skip(): Promise<MealCompletionResult | null> {
    if (!recipe.value) return null;

    await registerCompletion();

    return { stockUpdated: false, removed: [], shortages: [] };
  }

  return {
    items,
    errors,
    isValid,
    isSaved,
    saveToRecipeBook,
    start,
    adjust,
    confirm,
    skip,
  };
}
