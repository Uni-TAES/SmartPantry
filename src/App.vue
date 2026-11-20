<script
  lang="ts"
  setup
>
import "./assets/main.css";
import AppBar from "./components/AppBar.vue";
import MobileNavigation from "./components/MobileNavigation.vue";
import DesktopNavigation from "./components/DesktopNavigation.vue";
import { useExpirationClock } from "@/composables/useExpirationClock";

useExpirationClock();
</script>
<template>
  <DesktopNavigation />
  <AppBar />
  <div class="min-h-screen pb-20 md:pb-0">
    <RouterView />
  </div>

  <MobileNavigation />
</template>