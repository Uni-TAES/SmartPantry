<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    name?: string;
    size?: "sm" | "md" | "lg";
  }>(),
  { name: "", size: "md" },
);

const initial = computed(() => props.name.trim().charAt(0).toUpperCase() || "?");

const sizeClasses = {
  sm: "size-8 text-sm",
  md: "size-10 text-base",
  lg: "size-12 text-lg",
};
</script>

<template>
  <span
    class="flex shrink-0 items-center justify-center rounded-full bg-sun font-heading font-bold text-sun-foreground ring-2 ring-card"
    :class="sizeClasses[props.size]" aria-hidden="true">
    {{ initial }}
  </span>
</template>
