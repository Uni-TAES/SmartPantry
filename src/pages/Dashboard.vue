<script setup lang="ts">
import AddProductModal from "@/components/pantry/AddProductModal.vue";
import ProductList from "@/components/pantry/ProductList.vue"; // novo
</script>

<template>
  <main>
    <h1>Dashboard</h1>

    <RouterLink to="/profile">Profile</RouterLink>
    <AddProductModal />
    <ProductList />
  </main>
</template>
