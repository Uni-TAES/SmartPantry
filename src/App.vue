<script
  lang="ts"
  setup
>
import "./assets/main.css";
import AppBar from "./components/AppBar.vue";
import MobileNavigation from "./components/MobileNavigation.vue";
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <AppBar />

    <main class="flex-1 pb-20 md:pb-0">
      <RouterView />
    </main>
  </div>

  <MobileNavigation />
</template>