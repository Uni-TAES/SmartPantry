import { computed, ref } from "vue";
import { storeToRefs } from "pinia";

import { useRecipeBookStore } from "@/stores/recipeBook";
import type { Recipe } from "@/types/recipe";

// Shared by the recipe cards and the recipe details page, so saving a recipe
// (with or without a collection) behaves the same in both.
export function useSaveRecipe() {
  const recipeBookStore = useRecipeBookStore();
  const { recipes: savedRecipes, collections } = storeToRefs(recipeBookStore);

  const selectedRecipe = ref<Recipe | null>(null);
  const saveDialogOpen = ref(false);
  const createCollectionDialogOpen = ref(false);
  const createCollectionError = ref("");

  const savedRecipeIds = computed(
    () => new Set(savedRecipes.value.map((recipe) => recipe.id)),
  );

  function saveRecipe(recipe: Recipe) {
    selectedRecipe.value = recipe;
    saveDialogOpen.value = true;
  }

  async function saveWithoutCollection() {
    if (!selectedRecipe.value) return;

    await recipeBookStore.saveRecipe(selectedRecipe.value);

    saveDialogOpen.value = false;
    selectedRecipe.value = null;
  }

  async function saveToCollection(collectionId: string) {
    if (!selectedRecipe.value) return;

    await recipeBookStore.saveRecipe(selectedRecipe.value);
    recipeBookStore.addRecipeToCollection(
      collectionId,
      selectedRecipe.value.id,
    );

    saveDialogOpen.value = false;
    selectedRecipe.value = null;
  }

  function openCreateCollectionDialog() {
    saveDialogOpen.value = false;
    createCollectionError.value = "";
    createCollectionDialogOpen.value = true;
  }

  async function createCollectionForRecipe(name: string) {
    if (!selectedRecipe.value) return;

    try {
      const collection = recipeBookStore.createCollection(name);

      await recipeBookStore.saveRecipe(selectedRecipe.value);
      recipeBookStore.addRecipeToCollection(
        collection.id,
        selectedRecipe.value.id,
      );

      createCollectionDialogOpen.value = false;
      selectedRecipe.value = null;
    } catch (error) {
      createCollectionError.value = error instanceof Error
        ? error.message
        : "Could not create collection.";
    }
  }

  return {
    savedRecipes,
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
  };
}
