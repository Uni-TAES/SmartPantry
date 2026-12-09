
import { defineStore } from 'pinia';
import type {
  RecipeBook,
  RecipeCollection,
  SavedRecipe,
} from '@/types/recipeBook';
import type { Recipe } from '@/types/recipe';

export const useRecipeBookStore = defineStore('recipeBook', {
  state: (): RecipeBook => ({
    recipes: [],
    collections: []
  }),

  getters: {
    getRecipeById: (state) => (id: string): SavedRecipe | undefined =>
      state.recipes.find((recipe) => recipe.id === id),

  },

  actions: {
    saveRecipe(recipe: Recipe): void {
      const exists = this.recipes.some(
        (savedRecipe) => savedRecipe.id === recipe.id,
      );

      if (!exists) {
        this.recipes.push({ ...recipe, preparationCount: 0 });
      }
    },

    removeRecipe(id: string): void {
      this.recipes = this.recipes.filter(
        (recipe) => recipe.id !== id,
      );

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
        recipe.preparationCount = (recipe.preparationCount ?? 0) + 1;
      }
    },

    // Collections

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
