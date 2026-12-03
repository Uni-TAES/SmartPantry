import { defineStore } from "pinia";
import type { Recipe } from "@/types/recipe";

export type RecipeSearchStatus = "idle" | "loading" | "success" | "error";

interface RecipeSearchState {
  recipes: Recipe[];
  status: RecipeSearchStatus;
  errorMessage: string;
}

// US10 - Keeps the last recipe search so the results are still there when
// the user opens a recipe and comes back. Not persisted on purpose.
export const useRecipeSearchStore = defineStore("recipeSearch", {
  state: (): RecipeSearchState => ({
    recipes: [],
    status: "idle",
    errorMessage: "",
  }),

  actions: {
    startSearch() {
      this.recipes = [];
      this.errorMessage = "";
      this.status = "loading";
    },

    setResults(recipes: Recipe[]) {
      this.recipes = recipes;
      this.status = "success";
    },

    setError(message: string) {
      this.recipes = [];
      this.errorMessage = message;
      this.status = "error";
    },

    reset() {
      this.recipes = [];
      this.errorMessage = "";
      this.status = "idle";
    },
  },
});
