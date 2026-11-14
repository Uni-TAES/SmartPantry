<script setup lang="ts">
import { computed } from "vue";
import { useRouter, useRoute } from "vue-router";
import { Button } from "@/components/ui/button";

const router = useRouter();
const route = useRoute();

const isNavigationHidden = computed(() => route.meta.hideMobileNavigation);
const navigation = computed(() =>
  router
    .getRoutes()
    .filter((route) => route.meta.navigation)
    .sort((a, b) => a.meta.navigation!.order - b.meta.navigation!.order),
);

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${navigation.value.length}, minmax(0, 1fr))`,
}));
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
    aria-label="Mobile navigation"
    v-if="!isNavigationHidden"
  >
    <div
      class="mx-auto grid w-full max-w-lg px-2 pb-[env(safe-area-inset-bottom)]"
      :style="gridStyle"
    >
      <Button
        v-for="item in navigation"
        :key="item.path"
        variant="ghost"
        size="sm"
        as-child
        class="h-16 w-full flex-col gap-1 rounded-none"
      >
        <RouterLink
          :to="item.path"
          :aria-current="route.path === item.path ? 'page' : undefined"
          :class="
            route.path === item.path ? 'text-primary' : 'text-muted-foreground'
          "
        >
          <component :is="item.meta.navigation!.icon" class="size-5" />

          <span class="text-[10px] font-medium">
            {{ item.meta.navigation!.label }}
          </span>
        </RouterLink>
      </Button>
    </div>
  </nav>
</template>
