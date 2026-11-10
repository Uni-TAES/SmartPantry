<script
  setup
  lang="ts"
>
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";

import { useProfileStore } from "@/stores/profile";
import type { HouseholdProfileFormValues } from "@/types/household";

import HouseholdProfileForm from "@/components/household/HouseholdProfileForm.vue";

import { Users } from "lucide-vue-next";

const router = useRouter();
const profileStore = useProfileStore();

const errorMessage = ref("");

const form = reactive<HouseholdProfileFormValues>({
  name: "",
  servingCount: 4,
  dietaryLifestyle: "None",
  allergies: [],
  noAllergies: false,
  excludedIngredients: [],
  noExcludedIngredients: false,
});

function handleSubmit() {
  errorMessage.value = "";

  try {
    const created = profileStore.createProfile({
      name: form.name.trim(),
      servingCount: form.servingCount,
      dietaryLifestyle: form.dietaryLifestyle,
      allergies: [...form.allergies],
      noAllergies: form.noAllergies,
      excludedIngredients: [...form.excludedIngredients],
      noExcludedIngredients: form.noExcludedIngredients,
      isDefault: false,
    });

    router.push("/profiles");

    // Activate the new profile only if requested.
    if (created && form.setAsActive) {
      profileStore.setActiveProfile(created.id);
    }
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to create profile.";
  }
}

function handleCancel() {
  router.push("/profiles");
}
</script>

<template>
  <main class="container mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="mb-6 space-y-2">
      <div class="flex items-center gap-2 text-sm text-muted-foreground">
        <Users class="size-4" />
        <span>Household profiles</span>
        <span>/</span>
        <span class="text-foreground">New profile</span>
      </div>

      <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
        Create household profile
      </h1>

      <p class="text-sm text-muted-foreground sm:text-base">
        Configure your household size and dietary preferences.
      </p>
    </div>

    <HouseholdProfileForm v-model="form" title="Household details"
      description="Set up your household information and food preferences." submit-label="Create profile"
      :error-message="errorMessage" @submit="handleSubmit" @cancel="handleCancel" />
  </main>
</template>