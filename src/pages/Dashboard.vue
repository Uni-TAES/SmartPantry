<script setup lang="ts">
import ProfileSwitcher from "@/components/ProfileSwitcher.vue";
</script>

<template>
  <main>
    <h1>Dashboard</h1>
    <ProfileSwitcher />

    <RouterLink to="/profile">Profile</RouterLink>
  </main>
</template>
