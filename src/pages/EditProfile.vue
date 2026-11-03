<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useProfileStore } from "../stores/profile";

const route = useRoute();
const profileStore = useProfileStore();

const profile = computed(() =>
  profileStore.profiles.find(
    (profile) => profile.id === route.params.id,
  ),
);
</script>

<template>
  <main>
    <h1>Update Profile</h1>

    <template v-if="profile">
      <h2>{{ profile.name }}</h2>
      <p>Serving count: {{ profile.servingCount }}</p>
    </template>

    <p v-else role="alert">Profile not found.</p>

    <RouterLink to="/profile">Back to profile</RouterLink>
  </main>
</template>