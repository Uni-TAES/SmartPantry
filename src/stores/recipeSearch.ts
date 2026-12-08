import { defineStore } from "pinia";
import type { Recipe } from "@/types/recipe";

export type RecipeSearchStatus = "idle" | "loading" | "success" | "error";

interface RecipeSearchState {
  recipes: Recipe[];
  status: RecipeSearchStatus;
  errorMessage: string;
  searchedPantryIngredients: string[];
}

// US10 - Keeps the last recipe search so the results are still there when
// the user opens a recipe and comes back. Not persisted on purpose.
export const useRecipeSearchStore = defineStore("recipeSearch", {
  state: (): RecipeSearchState => ({
    recipes: [],
    status: "idle",
    errorMessage: "",
    searchedPantryIngredients: [],
  }),

  getters: {
    canReusePantryMatches: (state) => (currentIngredients: string[]) =>
      state.searchedPantryIngredients.every((ingredient) =>
        currentIngredients.includes(ingredient),
      ),
  },

  actions: {
    startSearch() {
      this.recipes = [];
      this.searchedPantryIngredients = [];
      this.errorMessage = "";
      this.status = "loading";
    },

    setResults(recipes: Recipe[], searchedPantryIngredients: string[] = []) {
      this.recipes = recipes;
      this.searchedPantryIngredients = [...searchedPantryIngredients];
      this.status = "success";
    },

    setError(message: string) {
      this.recipes = [];
      this.searchedPantryIngredients = [];
      this.errorMessage = message;
      this.status = "error";
    },

    reset() {
      this.recipes = [];
      this.searchedPantryIngredients = [];
      this.errorMessage = "";
      this.status = "idle";
    },
  },
});
