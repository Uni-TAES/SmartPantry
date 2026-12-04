<script
  setup
  lang="ts"
>
import { computed, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";

import BrandMark from "@/components/BrandMark.vue";
import ProfileAvatar from "@/components/ProfileAvatar.vue";
import { useNavigation } from "@/composables/useNavigation";
import { useProfileStore } from "@/stores/profile";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import {
  Check,
  ChevronDown,
  Settings2,
  UserRound,
  X,
} from "lucide-vue-next";

const route = useRoute();

const {
  navigation,
  isNavigationHidden,
  isActive,
} = useNavigation();

const profileStore = useProfileStore();

const isProfileMenuOpen = ref(false);

const mainNavigation = computed(() =>
  navigation.value.filter((item) => item.path !== "/profile"),
);

const activeProfile = computed(() =>
  profileStore.profiles.find(
    (profile) => profile.id === profileStore.activeProfileId,
  ),
);

const isProfileActive = computed(() =>
  route.path === "/profile" || route.path.startsWith("/profiles"),
);

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${mainNavigation.value.length}, minmax(0, 1fr))`,
}));

function selectProfile(id: string) {
  profileStore.setActiveProfile(id);
  isProfileMenuOpen.value = false;
}
</script>

<template>
  <nav v-if="!isNavigationHidden" data-testid="mobile-navigation"
    class="sticky top-0 z-40 border-b bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md supports-[backdrop-filter]:bg-background/75 md:hidden"
    aria-label="Mobile navigation">
    <div class="mx-auto w-full max-w-lg px-4">
      <div class="flex h-12 items-center">
        <BrandMark />
      </div>

      <div class="flex items-center gap-2 pb-2">
        <div class="grid flex-1 gap-1" :style="gridStyle">
          <RouterLink v-for="item in mainNavigation" :key="item.path" :to="item.path"
            :data-testid="`mobile-navigation-${item.path.slice(1)}`"
            :aria-current="isActive(item.path) ? 'page' : undefined"
            class="flex h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            :class="isActive(item.path)
              ? 'bg-accent text-accent-foreground'
              : 'text-muted-foreground active:bg-muted'">
            <component :is="item.meta.navigation!.icon" class="size-5" aria-hidden="true" />

            <span class="max-w-full truncate text-[11px] font-semibold">
              {{ item.meta.navigation!.label }}
            </span>
          </RouterLink>
        </div>

        <Sheet v-model:open="isProfileMenuOpen">
          <SheetTrigger as-child>
            <button type="button" data-testid="mobile-navigation-profile"
              :aria-current="isProfileActive ? 'page' : undefined" aria-label="Household profiles"
              class="flex h-12 shrink-0 items-center gap-1 rounded-full border bg-card py-1 pr-2 pl-1 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              :class="isProfileActive ? 'border-primary/50 ring-2 ring-accent' : ''">
              <ProfileAvatar :name="activeProfile?.name" />

              <span class="sr-only" data-testid="mobile-navigation-active-profile">
                {{ activeProfile?.name ?? "Profile" }}
              </span>

              <ChevronDown class="size-4 text-muted-foreground" aria-hidden="true" />
            </button>
          </SheetTrigger>

          <SheetContent data-testid="mobile-navigation-profile-dropdown">
            <div class="flex h-14 items-center justify-between border-b px-4">
              <BrandMark />

              <SheetClose
                class="flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <X class="size-5" />
                <span class="sr-only">Close</span>
              </SheetClose>
            </div>

            <div class="flex-1 overflow-y-auto px-4 py-5">
              <SheetTitle class="eyebrow mb-3 leading-normal">
                Switch profile
              </SheetTitle>

              <SheetDescription class="sr-only">
                Choose the household profile that is eating, or manage your profiles.
              </SheetDescription>

              <ul class="space-y-2">
                <li v-for="profile in profileStore.profiles" :key="profile.id">
                  <button type="button" :data-testid="`mobile-navigation-profile-option-${profile.id}`"
                    class="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    :class="profile.id === profileStore.activeProfileId
                      ? 'bg-accent text-accent-foreground'
                      : 'hover:bg-muted active:bg-muted'"
                    @click="selectProfile(profile.id)">
                    <ProfileAvatar :name="profile.name" />

                    <span class="min-w-0 flex-1 truncate font-semibold">
                      {{ profile.name }}
                    </span>

                    <Check v-if="profile.id === profileStore.activeProfileId" class="size-5 shrink-0"
                      data-testid="mobile-navigation-profile-active-indicator" aria-label="Active profile" />
                  </button>
                </li>
              </ul>

              <div class="my-5 border-t" />

              <div class="space-y-1">
                <RouterLink to="/profile" data-testid="mobile-navigation-profile-view"
                  class="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors hover:bg-muted active:bg-muted"
                  @click="isProfileMenuOpen = false">
                  <UserRound class="size-5 text-muted-foreground" aria-hidden="true" />
                  View active profile
                </RouterLink>

                <RouterLink to="/profiles" data-testid="mobile-navigation-manage-profiles"
                  class="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors hover:bg-muted active:bg-muted"
                  @click="isProfileMenuOpen = false">
                  <Settings2 class="size-5 text-muted-foreground" aria-hidden="true" />
                  Manage profiles
                </RouterLink>
              </div>
            </div>

            <div class="m-4 rounded-2xl bg-warning-soft p-4">
              <p class="font-heading text-sm font-bold text-warning-foreground">
                Household pantry
              </p>

              <p class="mt-1 text-xs leading-relaxed text-warning-foreground/90">
                Pantry items stay shared, no matter which profile is active.
              </p>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  </nav>
</template>
