
import { reactive, ref, watch, type ComputedRef } from "vue";

import { useProfileStore } from "@/stores/profile";
import type { HouseholdProfileFormValues } from "@/types/household";

type Profile = ReturnType<typeof useProfileStore>["profiles"][number];

export type ProfileFormValues = HouseholdProfileFormValues;

export function useProfileEditor(
  profile: ComputedRef<Profile | undefined>,
) {
  const profileStore = useProfileStore();
  const errorMessage = ref("");

  const form = reactive<ProfileFormValues>({
    name: "",
    servingCount: 4,
    dietaryLifestyle: "None",
    allergies: [],
    noAllergies: false,
    excludedIngredients: [],
    noExcludedIngredients: false,
  });

  function loadForm() {
    const current = profile.value;

    if (!current) return;

    form.name = current.name;
    form.servingCount = current.servingCount;
    form.dietaryLifestyle = current.dietaryLifestyle;
    form.allergies = [...current.allergies];
    form.noAllergies = current.noAllergies;
    form.excludedIngredients = [...current.excludedIngredients];
    form.noExcludedIngredients = current.noExcludedIngredients;

    errorMessage.value = "";
  }

  function saveProfile() {
    errorMessage.value = "";

    const current = profile.value;

    if (!current) {
      errorMessage.value = "Profile not found.";
      return false;
    }

    try {
      profileStore.updateProfile(current.id, {
        name: form.name,
        servingCount: form.servingCount,
        dietaryLifestyle: form.dietaryLifestyle,
        allergies: [...form.allergies],
        noAllergies: form.noAllergies,
        excludedIngredients: [...form.excludedIngredients],
        noExcludedIngredients: form.noExcludedIngredients,
      });

      return true;
    } catch (error) {
      errorMessage.value =
        error instanceof Error
          ? error.message
          : "Unable to update profile.";

      return false;
    }
  }

  watch(() => profile.value?.id, loadForm, { immediate: true });

  return {
    form,
    errorMessage,
    saveProfile,
  };
}
