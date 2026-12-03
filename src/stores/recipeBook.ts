
import { defineStore } from 'pinia';
import type {
  RecipeBook,
} from '@/types/recipeBook';
import type { Recipe } from '@/types/recipe';

export const useRecipeBookStore = defineStore('recipeBook', {
  state: (): RecipeBook => ({
    recipes: [],
  }),

  getters: {
    getRecipeById: (state) => (id: string): Recipe | undefined =>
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
    },

    markAsPrepared(id: string): void {
      const recipe = this.recipes.find(
        (savedRecipe) => savedRecipe.id === id,
      );

      if (recipe) {
        recipe.preparationCount!++;
      }
    },
  },

  persist: true,
});
