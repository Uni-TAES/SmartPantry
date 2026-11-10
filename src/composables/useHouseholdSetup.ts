
import { reactive, ref } from "vue";

import { useHouseholdStore } from "@/stores/household";
import type { HouseholdProfileFormValues } from "@/types/household";

export function useHouseholdSetup() {
  const householdStore = useHouseholdStore();

  const form = reactive<HouseholdProfileFormValues>({
    name: "",
    servingCount: 4,
    dietaryLifestyle: "None",
    allergies: [],
    noAllergies: false,
    excludedIngredients: [],
    noExcludedIngredients: false,
  });

  const isSubmitting = ref(false);

  function completeSetup(): boolean {
    if (isSubmitting.value) return false;

    isSubmitting.value = true;

    try {
      householdStore.name = form.name;
      householdStore.servingCount = String(form.servingCount);
      householdStore.dietaryLifestyle = form.dietaryLifestyle;

      householdStore.allergies = [...form.allergies];
      householdStore.noAllergies = form.noAllergies;

      householdStore.excludedIngredients = [...form.excludedIngredients];
      householdStore.noExcludedIngredients = form.noExcludedIngredients;

      return householdStore.completeSetup();
    } catch (error) {
      console.error("Failed to complete household setup:", error);
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    form,
    isSubmitting,
    completeSetup,
  };
}
