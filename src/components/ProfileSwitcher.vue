<script setup lang="ts">
import { computed } from "vue";
import { useProfileStore } from "@/stores/profile";

const profileStore = useProfileStore();

const activeProfile = computed(() =>
  profileStore.profiles.find(
    (profile) => profile.id === profileStore.activeProfileId,
  ),
);

const handleProfileChange = (event: Event) => {
  const target = event.target as HTMLSelectElement;
  profileStore.setActiveProfile(target.value);
};
</script>

<template>
  <div>
    <label for="profile-switcher">Active household:</label>

    <select
      id="profile-switcher"
      :value="profileStore.activeProfileId ?? ''"
      @change="handleProfileChange"
    >
      <option
        v-for="profile in profileStore.profiles"
        :key="profile.id"
        :value="profile.id"
      >
        {{ profile.name }}
      </option>
    </select>

    <span v-if="activeProfile">
      {{ activeProfile.name }}
    </span>
  </div>
</template>
