import { defineStore } from "pinia";

interface HouseholdProfile {
  id: string;
  servingCount: number;
  dietaryLifestyle: string;
  allergies: string[];
  excludedIngredients: string[];
  isDefault: boolean;
  createdAt: string;
}

export const useHouseholdStore = defineStore("household", {
  state: () => ({
    servingCount: "4",
    dietaryLifestyle: "None",

    allergies: [] as string[],
    excludedIngredients: [] as string[],

    errorMessage: "",
  }),

  actions: {
    addAllergy(value: string) {
      const allergy = value.trim();

      if (!allergy) return;

      if (!this.allergies.includes(allergy)) {
        this.allergies.push(allergy);
      }

      this.errorMessage = "";
    },

    removeAllergy(index: number) {
      this.allergies.splice(index, 1);
    },

    addIngredient(value: string) {
      const ingredient = value.trim();

      if (!ingredient) return;

      if (!this.excludedIngredients.includes(ingredient)) {
        this.excludedIngredients.push(ingredient);
      }
    },

    removeIngredient(index: number) {
      this.excludedIngredients.splice(index, 1);
    },

    completeSetup() {
      if (this.allergies.length === 0) {
        this.errorMessage = "Allergy information is required.";
        return false;
      }

      const profile = {
        id: crypto.randomUUID(),
        servingCount: Number(this.servingCount),
        dietaryLifestyle: this.dietaryLifestyle,
        allergies: [...this.allergies],
        excludedIngredients: [...this.excludedIngredients],
        isDefault: true,
        createdAt: new Date().toISOString(),
      };

      try {
        localStorage.setItem("householdProfile", JSON.stringify(profile));

        localStorage.setItem("onboardingCompleted", "true");

        this.errorMessage = "";

        return true;
      } catch (error) {
        console.error("Failed to save household profile:", error);
        this.errorMessage = "Unable to save household profile.";
        return false;
      }
    },
  },
});
