import { defineStore } from 'pinia';
import type {
  RecipeBook,
  RecipeCollection,
} from '@/types/recipeBook';
import type { Recipe } from '@/types/recipe';
import { useOfflineRecipeStore } from './offlineRecipe';
import { getRecipeById } from '@/services/recipe-repository';

export const useRecipeBookStore = defineStore('recipeBook', {
  state: (): RecipeBook => ({
    recipes: [],
    collections: [],
  }),

  getters: {
    getRecipeById: (state) => (id: string): Recipe | undefined =>
      state.recipes.find((recipe) => recipe.id === id),
  },

  actions: {
    async saveRecipe(recipe: Recipe): Promise<void> {
      const exists = this.recipes.some(
        (savedRecipe) => savedRecipe.id === recipe.id,
      );

      if (exists) return;

      const isAiRecipe =
        recipe.source === 'ai' || recipe.id.startsWith('ai:');

      // AI recipes are already complete and must not be fetched
      // from Spoonacular.
      const completeRecipe = isAiRecipe
        ? { ...recipe, source: 'ai' as const }
        : await getRecipeById(recipe.id);

      this.recipes.push({
        ...completeRecipe,
        preparationCount: 0,
      });

      // Store the complete recipe for offline access.
      useOfflineRecipeStore().saveRecipe(completeRecipe);
    },

    removeRecipe(id: string): void {
      this.recipes = this.recipes.filter(
        (recipe) => recipe.id !== id,
      );

      // Removing a saved recipe also removes its offline copy.
      useOfflineRecipeStore().removeRecipe(id);

      this.collections.forEach((collection) => {
        const index = collection.recipeIds.indexOf(id);

        if (index !== -1) {
          collection.recipeIds.splice(index, 1);
        }
      });
    },

    markAsPrepared(id: string): void {
      const recipe = this.recipes.find(
        (savedRecipe) => savedRecipe.id === id,
      );

      if (recipe) {
        recipe.preparationCount!++;
      }
    },

    createCollection(name: string): RecipeCollection {
      const normalizedName = name.trim();

      if (!normalizedName) {
        throw new Error('Collection name cannot be empty.');
      }

      const alreadyExists = this.collections.some(
        (collection) =>
          collection.name.toLowerCase() === normalizedName.toLowerCase(),
      );

      if (alreadyExists) {
        throw new Error('A collection with this name already exists.');
      }

      const collection: RecipeCollection = {
        id: crypto.randomUUID(),
        name: normalizedName,
        recipeIds: [],
      };

      this.collections.push(collection);

      return collection;
    },

    renameCollection(id: string, name: string): void {
      const collection = this.collections.find(
        (item) => item.id === id,
      );

      if (!collection) {
        return;
      }

      const normalizedName = name.trim();

      if (!normalizedName) {
        throw new Error('Collection name cannot be empty.');
      }

      const alreadyExists = this.collections.some(
        (item) =>
          item.id !== id &&
          item.name.toLowerCase() === normalizedName.toLowerCase(),
      );

      if (alreadyExists) {
        throw new Error('A collection with this name already exists.');
      }

      collection.name = normalizedName;
    },

    deleteCollection(id: string): void {
      this.collections = this.collections.filter(
        (collection) => collection.id !== id,
      );
    },

    addRecipeToCollection(collectionId: string, recipeId: string): void {
      const collection = this.collections.find(
        (item) => item.id === collectionId,
      );

      if (!collection) {
        return;
      }

      const recipeExists = this.recipes.some(
        (recipe) => recipe.id === recipeId,
      );

      if (!recipeExists) {
        throw new Error('Recipe must be saved before adding it to a collection.');
      }

      if (!collection.recipeIds.includes(recipeId)) {
        collection.recipeIds.push(recipeId);
      }
    },

    removeRecipeFromCollection(collectionId: string, recipeId: string): void {
      const collection = this.collections.find(
        (item) => item.id === collectionId,
      );

      if (!collection) {
        return;
      }

      collection.recipeIds = collection.recipeIds.filter(
        (id) => id !== recipeId,
      );
    },
  },

  persist: true,
});