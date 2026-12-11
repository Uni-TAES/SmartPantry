
import { defineStore } from 'pinia';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import type { Recipe } from '@/types/recipe';

interface OfflineRecipeState {
  compressedRecipes: string;
}


function decompressRecipes(compressedRecipes: string): Recipe[] {
  if (!compressedRecipes) {
    return [];
  }

  try {
    const decompressed = decompressFromUTF16(compressedRecipes);

    if (!decompressed) {
      return [];
    }

    const recipes = JSON.parse(decompressed) as (Recipe | null)[];

    return recipes.filter(
      (recipe): recipe is Recipe => recipe !== null,
    );
  } catch {
    return [];
  }
}

export const useOfflineRecipeStore = defineStore('offlineRecipes', {
  state: (): OfflineRecipeState => ({
    compressedRecipes: '',
  }),

  getters: {
    getRecipeById: (state) => (id: string): Recipe | undefined => {
      return decompressRecipes(state.compressedRecipes).find(
        (recipe) => recipe.id === id,
      );
    },

    getAllRecipes: (state): Recipe[] => {
      return decompressRecipes(state.compressedRecipes);
    },

    hasRecipe: (state) => (id: string): boolean => {
      return decompressRecipes(state.compressedRecipes).some(
        (recipe) => recipe.id === id,
      );
    },
  },

  actions: {
    saveRecipe(recipe: Recipe): void {
      const recipes = this.getAllRecipes;
      const index = recipes.findIndex((item) => item.id === recipe.id);

      if (index !== -1) {
        recipes[index] = recipe;
      } else {
        recipes.push(recipe);
      }

      this.compressedRecipes = compressToUTF16(
        JSON.stringify(recipes),
      );
    },

    removeRecipe(id: string): void {
      const recipes = this.getAllRecipes.filter(
        (recipe) => recipe.id !== id,
      );

      this.compressedRecipes = recipes.length
        ? compressToUTF16(JSON.stringify(recipes))
        : '';
    },

    clearRecipes(): void {
      this.compressedRecipes = '';
    },


  },

  persist: true,
});
