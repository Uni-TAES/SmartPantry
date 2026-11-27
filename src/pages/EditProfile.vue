<script
  setup
  lang="ts"
>
import { computed } from "vue";
import { useRoute, useRouter, RouterLink } from "vue-router";

import { useProfileStore } from "@/stores/profile";
import { useProfileEditor } from "@/composables/useProfileEditor";

import { Button } from "@/components/ui/button";
import HouseholdProfileForm from "@/components/household/HouseholdProfileForm.vue";

const route = useRoute();
const router = useRouter();

const profileStore = useProfileStore();

const profile = computed(() =>
  profileStore.profiles.find((item) => item.id === route.params.id),
);

const { form, errorMessage, saveProfile } = useProfileEditor(profile);

function handleSave() {
  if (!saveProfile()) return;

  router.push({
    path: "/profile",
    query: { updated: "1" },
  });
}
</script>

<template>
  <main class="container mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="mb-6 space-y-2">
      <Button variant="ghost" size="sm" as-child class="-ml-3">
        <RouterLink to="/profile">Back to profiles</RouterLink>
      </Button>

      <h1 data-testid="profile-editor-heading" class="text-2xl font-bold tracking-tight sm:text-3xl">
        Update profile
      </h1>

      <p class="text-sm text-muted-foreground sm:text-base">
        Manage your household information and food preferences.
      </p>
    </div>

    <HouseholdProfileForm v-if="profile" v-model="form" title="Household details"
      description="Update your household preferences and dietary requirements." submit-label="Save changes"
      :error-message="errorMessage" @submit="handleSave" @cancel="router.push('/profile')" />

    <div v-else class="space-y-4">
      <p data-testid="profile-error" role="alert" class="text-sm text-muted-foreground">
        Profile not found.
      </p>

      <Button variant="outline" as-child>
        <RouterLink to="/profile">Back to profiles</RouterLink>
      </Button>
    </div>
  </main>
</template>