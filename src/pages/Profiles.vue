<script
  setup
  lang="ts"
>
import { computed, h, onMounted, onUnmounted } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { useProfileStore } from "@/stores/profile";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import {
  Users,
  UserRound,
  Plus,
  Pencil,
  CheckCircle2,
  ArrowLeft,
  Utensils,
} from "lucide-vue-next";
import AppBar from "@/components/AppBar.vue";
import { useAppBar } from "@/composables/useAppBar";

const profileStore = useProfileStore();
const router = useRouter();
const { setAppBar, resetAppBar } = useAppBar();

const profiles = computed(() => profileStore.profiles);

function setActiveProfile(id: string) {
  profileStore.setActiveProfile(id);
}

onMounted(() => {
  setAppBar({
    title: "Profiles",
    left: () =>
      h(
        Button,
        {
          variant: "ghost",
          size: "icon",
          onClick: () => router.back(),

        },
        () => h(ArrowLeft, { class: "size-5" })
      ),
    right: () =>
      h(
        Button,
        { variant: "outline", size: "sm", asChild: true, 'data-testid': "new-profile-button" },
        () =>
          h(RouterLink, { to: "/profiles/new" }, () => [
            h(Plus, { class: "mr-2 size-4" }),
            "New",
          ])
      ),
  });
});

onUnmounted(() => {
  resetAppBar();
});
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">

    <div class="mb-6 grid gap-4 sm:grid-cols-2">
      <Card>
        <CardContent class="flex items-center gap-3 p-5">
          <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users class="size-5" />
          </div>
          <div>
            <p class="text-2xl font-bold tabular-nums">
              {{ profiles.length }}
            </p>
            <p class="text-sm text-muted-foreground">
              {{
                profiles.length === 1
                  ? "Household profile"
                  : "Household profiles"
              }}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="flex items-center gap-3 p-5">
          <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-green-600">
            <CheckCircle2 class="size-5" />
          </div>
          <div>
            <p class="text-base font-semibold">
              {{
                profiles.find((p) => p.id === profileStore.activeProfileId)
                  ?.name ?? "None"
              }}
            </p>
            <p class="text-sm text-muted-foreground">Active household</p>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Profiles list -->
    <div class="mb-4 flex items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-semibold" data-testid="profiles-heading">Your households</h2>
        <p class="text-sm text-muted-foreground">
          Select a household to make it active.
        </p>
      </div>
    </div>

    <div v-if="profiles.length" class="grid gap-4 md:grid-cols-2">
      <Card v-for="profile in profiles" :key="profile.id" class="flex flex-col transition-colors" :class="profile.id === profileStore.activeProfileId
        ? 'border-primary/50 bg-primary/[0.02]'
        : ''
        " :data-testid="`profile-card-${profile.id}`">
        <CardHeader class="pb-3">
          <div class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 items-center gap-3">
              <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                <UserRound class="size-5 text-muted-foreground" />
              </div>

              <div class="min-w-0">
                <CardTitle :data-testid="`profile-name-${profile.id}`" class="truncate text-lg">
                  {{ profile.name }}
                </CardTitle>
                <CardDescription>
                  {{ profile.servingCount }}
                  {{ profile.servingCount === 1 ? "person" : "people" }}
                </CardDescription>
              </div>
            </div>

            <Badge v-if="profile.id === profileStore.activeProfileId" variant="success" class="shrink-0">
              <CheckCircle2 class="mr-1 size-3" />
              Active
            </Badge>
          </div>
        </CardHeader>

        <CardContent class="flex flex-1 flex-col">
          <Separator class="mb-4" />

          <div class="flex flex-1 items-start gap-3">
            <Utensils class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div class="min-w-0">
              <p class="text-sm font-medium">Dietary lifestyle</p>
              <p class="mt-1 text-sm text-muted-foreground">
                {{ profile.dietaryLifestyle }}
              </p>
            </div>
          </div>

          <Separator class="my-4" />

          <div class="flex flex-col gap-2 sm:flex-row">
            <Button v-if="profile.id !== profileStore.activeProfileId" variant="success" class="flex-1"
              @click="setActiveProfile(profile.id)">
              <CheckCircle2 class="mr-2 size-4" />
              Set as active
            </Button>

            <Button v-else variant="secondary" class="flex-1" disabled>
              <CheckCircle2 class="mr-2 size-4" />
              Current household
            </Button>

            <Button variant="outline" class="flex-1" as-child>
              <RouterLink :to="{ name: 'edit-profile', params: { id: profile.id } }">
                <Pencil class="mr-2 size-4" />
                Edit
              </RouterLink>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Empty state -->
    <Card v-else>
      <CardContent class="flex flex-col items-center py-12 text-center">
        <Users class="mb-4 size-10 text-muted-foreground" />

        <h2 class="text-lg font-semibold">No household profiles</h2>

        <p class="mt-1 max-w-sm text-sm text-muted-foreground">
          Create a household profile to start managing your preferences.
        </p>

        <Button class="mt-5" as-child>
          <RouterLink to="/profiles/new">
            <Plus class="mr-2 size-4" />
            Create profile
          </RouterLink>
        </Button>
      </CardContent>
    </Card>
  </main>
</template>
