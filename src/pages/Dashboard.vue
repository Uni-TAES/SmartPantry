<script setup lang="ts">
import AddProductModal from "@/components/pantry/AddProductModal.vue";
</script>

<template>
  <main>
    <h1>Dashboard</h1>

    <RouterLink to="/profile">Profile</RouterLink>
    <AddProductModal />
  </main>
</template>
