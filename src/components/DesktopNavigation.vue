<script
    setup
    lang="ts"
>
import { computed } from "vue";
import { useRoute, RouterLink } from "vue-router";

import BrandMark from "@/components/BrandMark.vue";
import ProfileAvatar from "@/components/ProfileAvatar.vue";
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

import { Check, ChevronDown, Settings2, UserRound } from "lucide-vue-next";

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

const isProfileActive = computed(() =>
    route.path === "/profile" || route.path.startsWith("/profiles"),
);
</script>

<template>
    <nav v-if="!isNavigationHidden" data-testid="desktop-navigation" aria-label="Main navigation"
        class="sticky top-0 z-40 hidden h-16 border-b bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 md:block">
        <div class="container mx-auto flex h-full max-w-5xl items-center gap-1 px-6">
            <RouterLink to="/dashboard" data-testid="desktop-navigation-brand"
                class="mr-auto rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="SmartPantry — Dashboard">
                <BrandMark />
            </RouterLink>

            <RouterLink v-for="item in mainNavigation" :key="item.path" :to="item.path"
                :data-testid="`desktop-navigation-${item.path.slice(1)}`"
                :aria-current="isActive(item.path) ? 'page' : undefined"
                class="flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                :class="isActive(item.path)
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'">
                <component :is="item.meta.navigation!.icon" class="size-4" aria-hidden="true" />
                <span>{{ item.meta.navigation!.label }}</span>
            </RouterLink>

            <DropdownMenu>
                <DropdownMenuTrigger as-child>
                    <button type="button" data-testid="desktop-navigation-profile"
                        :aria-current="isProfileActive ? 'page' : undefined"
                        class="ml-3 flex h-11 items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 text-sm font-semibold shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        :class="isProfileActive ? 'border-primary/50 ring-2 ring-accent' : ''">
                        <ProfileAvatar :name="activeProfile?.name" size="sm" />

                        <span class="max-w-40 truncate" data-testid="desktop-navigation-active-profile">
                            {{ activeProfile?.name ?? "Profile" }}
                        </span>

                        <ChevronDown class="size-4 text-muted-foreground" aria-hidden="true" />
                    </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" class="w-64 rounded-xl p-2"
                    data-testid="desktop-navigation-profile-dropdown">
                    <DropdownMenuLabel class="eyebrow px-2 pt-1 pb-2">
                        Household profiles
                    </DropdownMenuLabel>

                    <DropdownMenuItem v-for="profile in profileStore.profiles" :key="profile.id"
                        :data-testid="`desktop-navigation-profile-option-${profile.id}`"
                        class="gap-3 rounded-lg py-2"
                        :class="profile.id === profileStore.activeProfileId ? 'bg-accent text-accent-foreground' : ''"
                        @select="profileStore.setActiveProfile(profile.id)">
                        <ProfileAvatar :name="profile.name" size="sm" />

                        <span class="min-w-0 flex-1 truncate font-semibold">{{ profile.name }}</span>

                        <Check v-if="profile.id === profileStore.activeProfileId" class="ml-auto size-4"
                            data-testid="desktop-navigation-profile-active-indicator" aria-label="Active profile" />
                    </DropdownMenuItem>

                    <DropdownMenuSeparator class="my-2" />

                    <DropdownMenuItem as-child class="rounded-lg py-2">
                        <RouterLink to="/profile" data-testid="desktop-navigation-profile-view">
                            <UserRound class="mr-1 size-4" />
                            View active profile
                        </RouterLink>
                    </DropdownMenuItem>

                    <DropdownMenuItem as-child class="rounded-lg py-2">
                        <RouterLink to="/profiles" data-testid="desktop-navigation-manage-profiles">
                            <Settings2 class="mr-1 size-4" />
                            Manage profiles
                        </RouterLink>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    </nav>
</template>
