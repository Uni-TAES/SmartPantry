<script
  setup
  lang="ts"
>
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";

import { Button } from "@/components/ui/button";
import { useNavigation } from "@/composables/useNavigation";
import { useProfileStore } from "@/stores/profile";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Check,
  ChevronUp,
} from "lucide-vue-next";

const route = useRoute();

const {
  navigation,
  isNavigationHidden,
  isActive,
} = useNavigation();

const profileStore = useProfileStore();

const mainNavigation = computed(() =>
  navigation.value.filter((item) => item.path !== "/profile"),
);

const activeProfile = computed(() =>
  profileStore.profiles.find(
    (profile) => profile.id === profileStore.activeProfileId,
  ),
);

const profileIcon = computed(() =>
  navigation.value.find((item) => item.path === "/profile")?.meta.navigation?.icon,
);

const isProfileActive = computed(() =>
  route.path === "/profile" || route.path.startsWith("/profiles"),
);

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${navigation.value.length}, minmax(0, 1fr))`,
}));
</script>

<template>
  <nav v-if="!isNavigationHidden" data-testid="mobile-navigation"
    class="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
    aria-label="Mobile navigation">
    <div class="mx-auto grid w-full max-w-lg px-2 pb-[env(safe-area-inset-bottom)]" :style="gridStyle">
      <Button v-for="item in mainNavigation" :key="item.path" variant="ghost" size="sm" as-child
        class="h-16 w-full flex-col gap-1 rounded-none">
        <RouterLink :to="item.path" :data-testid="`mobile-navigation-${item.path.slice(1)}`"
          :aria-current="isActive(item.path) ? 'page' : undefined"
          :class="isActive(item.path) ? 'text-primary' : 'text-muted-foreground'">
          <component :is="item.meta.navigation!.icon" class="size-5" aria-hidden="true" />

          <span class="text-[10px] font-medium">
            {{ item.meta.navigation!.label }}
          </span>
        </RouterLink>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="ghost" size="sm" class="h-16 w-full flex-col gap-1 rounded-none"
            data-testid="mobile-navigation-profile" :aria-current="isProfileActive ? 'page' : undefined"
            :class="isProfileActive ? 'text-primary' : 'text-muted-foreground'">
            <component :is="profileIcon" class="size-5" aria-hidden="true" />

            <span class="flex max-w-full items-center gap-1 text-[10px] font-medium">
              <span class="truncate" data-testid="mobile-navigation-active-profile">
                {{ activeProfile?.name ?? "Profile" }}
              </span>

              <ChevronUp class="size-3 shrink-0" aria-hidden="true" />
            </span>
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent side="top" align="end" class="mb-2 w-56" data-testid="mobile-navigation-profile-dropdown">
          <DropdownMenuLabel>
            Household profiles
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <DropdownMenuItem as-child>
            <RouterLink to="/profile" data-testid="mobile-navigation-profile-view">
              View active profile
            </RouterLink>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem v-for="profile in profileStore.profiles" :key="profile.id"
            :data-testid="`mobile-navigation-profile-option-${profile.id}`"
            @select="profileStore.setActiveProfile(profile.id)">
            <span class="flex-1">
              {{ profile.name }}
            </span>

            <Check v-if="profile.id === profileStore.activeProfileId" class="size-4"
              data-testid="mobile-navigation-profile-active-indicator" aria-label="Active profile" />
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem as-child>
            <RouterLink to="/profiles" data-testid="mobile-navigation-manage-profiles">
              Manage profiles
            </RouterLink>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </nav>
</template>
