
import { defineStore } from "pinia";
import { useProfileStore } from "./profile";

export const useHouseholdStore = defineStore("household", {
  state: () => ({
    name: "",
    servingCount: "4",
    dietaryLifestyle: "None",

    allergies: [] as string[],
    noAllergies: false,

    excludedIngredients: [] as string[],
    noExcludedIngredients: false,

    errorMessage: "",
  }),

  actions: {
    addAllergy(value: string) {
      if (this.noAllergies) return;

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


    setNoAllergies(value: boolean) {
      this.noAllergies = value;

      if (value) {
        this.allergies = [];
      }

      this.errorMessage = "";
    },

    addIngredient(value: string) {
      if (this.noExcludedIngredients) return;

      const ingredient = value.trim();

      if (!ingredient) return;

      if (!this.excludedIngredients.includes(ingredient)) {
        this.excludedIngredients.push(ingredient);
      }
    },

    removeIngredient(index: number) {
      this.excludedIngredients.splice(index, 1);
    },

    setNoExcludedIngredients(value: boolean) {
      this.noExcludedIngredients = value;

      if (value) {
        this.excludedIngredients = [];
      }

      this.errorMessage = "";
    },

    completeSetup() {
      if (!this.noAllergies && this.allergies.length === 0) {
        this.errorMessage =
          "Please specify your allergies or confirm that you have none.";
        return false;
      }

      if (
        !this.noExcludedIngredients &&
        this.excludedIngredients.length === 0
      ) {
        this.errorMessage =
          "Please specify excluded ingredients or confirm that you have none.";
        return false;
      }

      try {
        const profileStore = useProfileStore();

        profileStore.createProfile({
          name: this.name.trim() || "My Household",
          servingCount: Number(this.servingCount),
          dietaryLifestyle: this.dietaryLifestyle,
          allergies: [...this.allergies],
          noAllergies: this.noAllergies,
          excludedIngredients: [...this.excludedIngredients],
          noExcludedIngredients: this.noExcludedIngredients,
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
