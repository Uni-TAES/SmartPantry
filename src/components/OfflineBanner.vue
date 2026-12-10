<script
  lang="ts"
  setup
>
import { WifiOff } from "lucide-vue-next";
import { useOnlineStatus } from "@/composables/useOnlineStatus";

const { isOnline } = useOnlineStatus();
</script>
<template>
  <div
    v-if="!isOnline"
    role="status"
    data-testid="offline-banner"
    class="flex items-center gap-2 bg-muted px-4 py-2 text-sm text-muted-foreground"
  >
    <WifiOff class="size-4 shrink-0" />
    <span>You are offline. Your pantry, shopping list and saved recipes are still available.</span>
  </div>
</template>
