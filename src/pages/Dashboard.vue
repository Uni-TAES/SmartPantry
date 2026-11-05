<script setup lang="ts">
import UserProfileMenu from "@/components/UserProfileMenu.vue";
</script>

<template>
  <main class="dashboard-container">
    <header class="dashboard-header">
      <h1>Dashboard</h1>
      <UserProfileMenu />
    </header>
  </main>
</template>

<style scoped>
.dashboard-container {
  max-width: 800px;
  margin: 40px auto;
  padding: 0 20px;
  font-family: system-ui, -apple-system, sans-serif;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

h1 {
  color: #333;
  margin: 0;
}

.dashboard-content {
  margin-top: 20px;
}
</style>
