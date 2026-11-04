import { defineStore } from "pinia";
import { useProfileStore } from "./profile";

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

      try {
        const profileStore = useProfileStore();

        profileStore.createProfile({
          name: "My Household",
          servingCount: Number(this.servingCount),
          dietaryLifestyle: this.dietaryLifestyle,
          allergies: [...this.allergies],
          excludedIngredients: [...this.excludedIngredients],
          isDefault: true,
        });

        this.errorMessage = "";

        return true;
      } catch (error) {
        console.error("Failed to create household profile:", error);
        this.errorMessage = "Unable to save household profile.";
        return false;
      }
    },
  },
});
