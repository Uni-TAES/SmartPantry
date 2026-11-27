<script
    setup
    lang="ts"
>
import { computed } from "vue";
import { useRoute, RouterLink } from "vue-router";

import { useNavigation } from "@/composables/useNavigation";
import { useProfileStore } from "@/stores/profile";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Check, ChevronDown, Cog, Users } from "lucide-vue-next";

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
        class="sticky top-0 z-40 hidden h-16 border-b bg-background md:block">
        <div class="container mx-auto flex h-full max-w-5xl items-center gap-2 px-4">
            <RouterLink to="/dashboard" data-testid="desktop-navigation-brand"
                class="mr-auto rounded-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="SmartPantry — Dashboard">
                SmartPantry
            </RouterLink>

            <Button v-for="item in mainNavigation" :key="item.path"
                :variant="isActive(item.path) ? 'secondary' : 'ghost'" as-child>
                <RouterLink :to="item.path" :data-testid="`desktop-navigation-${item.path.slice(1)}`"
                    :aria-current="isActive(item.path) ? 'page' : undefined">
                    <component :is="item.meta.navigation!.icon" class="size-4" aria-hidden="true" />
                    <span>{{ item.meta.navigation!.label }}</span>
                </RouterLink>
            </Button>

            <DropdownMenu>
                <DropdownMenuTrigger as-child>
                    <Button :variant="isProfileActive ? 'secondary' : 'ghost'" data-testid="desktop-navigation-profile"
                        :aria-current="isProfileActive ? 'page' : undefined">
                        <Users class="size-4" aria-hidden="true" />

                        <span data-testid="desktop-navigation-active-profile">
                            {{ activeProfile?.name ?? "Profile" }}
                        </span>

                        <ChevronDown class="size-4" aria-hidden="true" />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" class="w-56" data-testid="desktop-navigation-profile-dropdown">
                    <DropdownMenuLabel>
                        Household profiles
                    </DropdownMenuLabel>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem as-child>
                        <RouterLink to="/profile" data-testid="desktop-navigation-profile-view">
                            <Users class="mr-2 size-4" />
                            View active profile
                        </RouterLink>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem v-for="profile in profileStore.profiles" :key="profile.id"
                        :data-testid="`desktop-navigation-profile-option-${profile.id}`"
                        @select="profileStore.setActiveProfile(profile.id)">
                        <span>{{ profile.name }}</span>

                        <Check v-if="profile.id === profileStore.activeProfileId" class="ml-auto size-4"
                            data-testid="desktop-navigation-profile-active-indicator" aria-label="Active profile" />
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem as-child>
                        <RouterLink to="/profiles" data-testid="desktop-navigation-manage-profiles">
                            <Cog class="mr-2 size-4" />
                            Manage profiles
                        </RouterLink>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    </nav>
</template>
