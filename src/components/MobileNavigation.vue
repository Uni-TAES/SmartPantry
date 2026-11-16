<script setup lang="ts">
import { computed } from "vue";
import { Button } from "@/components/ui/button";
import { useNavigation } from "@/composables/useNavigation";

const {
  navigation,
  isNavigationHidden,
  isActive,
} = useNavigation();

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${navigation.value.length}, minmax(0, 1fr))`,
}));
</script>

<template>
  <nav data-testid="mobile-navigation"
    class="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
    aria-label="Mobile navigation" v-if="!isNavigationHidden">
    <div class="mx-auto grid w-full max-w-lg px-2 pb-[env(safe-area-inset-bottom)]" :style="gridStyle">
      <Button v-for="item in navigation" :key="item.path" variant="ghost" size="sm" as-child
        class="h-16 w-full flex-col gap-1 rounded-none">
        <RouterLink :to="item.path" :data-testid="`mobile-navigation-${item.path.slice(1)}`"
          :aria-current="isActive(item.path) ? 'page' : undefined" :class="isActive(item.path) ? 'text-primary' : 'text-muted-foreground'
            ">
          <component :is="item.meta.navigation!.icon" class="size-5" />

          <span class="text-[10px] font-medium">
            {{ item.meta.navigation!.label }}
          </span>
        </RouterLink>
      </Button>
    </div>
  </nav>
</template>
