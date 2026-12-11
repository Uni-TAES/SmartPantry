<script
  lang="ts"
  setup
>
import "./assets/main.css";
import AppBar from "./components/AppBar.vue";
import MobileNavigation from "./components/MobileNavigation.vue";
import DesktopNavigation from "./components/DesktopNavigation.vue";
import OfflineBanner from "./components/OfflineBanner.vue";
import { useExpirationClock } from "@/composables/useExpirationClock";

useExpirationClock();
</script>
<template>
  <DesktopNavigation />
  <MobileNavigation />
  <AppBar />
  <div class="min-h-dvh pb-[env(safe-area-inset-bottom)]">
    <OfflineBanner />
    <RouterView />
  </div>
</template>