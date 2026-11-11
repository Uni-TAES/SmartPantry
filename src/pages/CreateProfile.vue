<script
  setup
  lang="ts"
>
import { h, onMounted, onUnmounted, reactive, ref } from "vue";
import { useRouter } from "vue-router";

import { useProfileStore } from "@/stores/profile";
import type { HouseholdProfileFormValues } from "@/types/household";

import HouseholdProfileForm from "@/components/household/HouseholdProfileForm.vue";

import { ArrowLeft, Users } from "lucide-vue-next";
import Button from "@/components/ui/button/Button.vue";
import { useAppBar } from "@/composables/useAppBar";

const router = useRouter();
const profileStore = useProfileStore();
const { setAppBar, resetAppBar } = useAppBar();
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


onMounted(() => {
  setAppBar({
    title: "New profile",
    left: () =>
      h(
        Button,
        {
          variant: "ghost",
          size: "icon",
          onClick: () => router.back(),
        },
        () => h(ArrowLeft, { class: "size-5" })
      ),
  });
});

onUnmounted(() => {
  resetAppBar();
});
</script>

<template>
  <main class="container mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">

    <HouseholdProfileForm v-model="form" title="Household details"
      description="Set up your household information and food preferences." submit-label="Create profile"
      :error-message="errorMessage" @submit="handleSubmit" @cancel="handleCancel" />
  </main>
</template>