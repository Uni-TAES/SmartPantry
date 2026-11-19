<script setup lang="ts">
import { Button } from "@/components/ui/button";
import { useNavigation } from "@/composables/useNavigation";

const {
    navigation,
    isNavigationHidden,
    isActive,
} = useNavigation();
</script>

<template>
    <nav v-if="!isNavigationHidden" data-testid="desktop-navigation" aria-label="Main navigation"
        class="sticky top-0 z-40 hidden h-16 border-b bg-background md:block">
        <div class="container mx-auto flex h-full max-w-5xl items-center gap-2 px-4">
            <RouterLink to="/dashboard" data-testid="desktop-navigation-brand"
                class="mr-auto rounded-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="SmartPantry — Dashboard">
                SmartPantry
            </RouterLink>

            <Button v-for="item in navigation" :key="item.path" :variant="isActive(item.path) ? 'secondary' : 'ghost'"
                as-child>
                <RouterLink :to="item.path" :data-testid="`desktop-navigation-${item.path.slice(1)}`"
                    :aria-current="isActive(item.path) ? 'page' : undefined">
                    <component :is="item.meta.navigation!.icon" class="size-4" aria-hidden="true" />
                    <span>{{ item.meta.navigation!.label }}</span>
                </RouterLink>
            </Button>
        </div>
    </nav>
</template>