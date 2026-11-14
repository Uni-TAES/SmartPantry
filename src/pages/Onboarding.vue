<script
  setup
  lang="ts"
>
import { useRouter } from "vue-router";

import { useHouseholdSetup } from "@/composables/useHouseholdSetup";
import HouseholdProfileForm from "@/components/household/HouseholdProfileForm.vue";

const router = useRouter();
import { useHouseholdStore } from "@/stores/household";
const householdStore = useHouseholdStore();
const { form, isSubmitting, completeSetup } = useHouseholdSetup();

function handleSubmit() {
  const success = completeSetup();

  if (success) {
    router.push("/dashboard");
  }
}
</script>

<template>
  <main class="container mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
    <!-- <div class="mb-6 space-y-2">
      <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
        Set up your household
      </h1>

      <p class="text-sm text-muted-foreground sm:text-base">
        Tell us a little about your household to personalise your pantry
        experience.
      </p>
    </div> -->

    <HouseholdProfileForm v-model="form" title="Household details"
      description="Set up your household information and food preferences." submit-label="Complete setup"
      :show-cancel="false" :submitting="isSubmitting" :error-message="householdStore.errorMessage"
      @submit="handleSubmit" test-id="onboarding" />
  </main>
</template>
