<script
  setup
  lang="ts"
>
import { Clock, Users } from 'lucide-vue-next';

defineProps<{
  readyInMinutes?: number;
  servings?: number;
}>();
</script>

<template>
  <div class="flex gap-4 text-sm text-muted-foreground">
    <span v-if="readyInMinutes" class="flex items-center gap-1">
      <Clock class="size-4" />
      {{ readyInMinutes }} min
    </span>

    <span v-if="servings" class="flex items-center gap-1">
      <Users class="size-4" />
      {{ servings }} servings
    </span>
  </div>
</template>