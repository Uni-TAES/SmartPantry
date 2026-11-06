<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Users,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  CheckCircle2,
} from "lucide-vue-next";
import { ref } from "vue";

const router = useRouter();
const profileStore = useProfileStore();
const { profiles, activeProfileId } = storeToRefs(profileStore);

const profileToDelete = ref<string | null>(null);

const selectedProfile = computed(() =>
  profiles.value.find((profile) => profile.id === profileToDelete.value),
);

function confirmDelete() {
  if (!profileToDelete.value) return;

  profileStore.deleteProfile(profileToDelete.value);
  profileToDelete.value = null;

  if (profiles.value.length === 0) {
    void router.push("/onboarding");
  }
}
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
    <!-- Page header -->
    <div
      class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
    >
      <div>
        <div class="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Users class="size-4" />
          Household management
        </div>

        <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
          Household Profiles
        </h1>

        <p class="mt-1 text-sm text-muted-foreground sm:text-base">
          Manage your household profiles and preferences.
        </p>
      </div>

      <Button as-child class="w-full sm:w-auto">
        <RouterLink to="/profiles/new">
          <Plus class="mr-2 size-4" />
          Add household
        </RouterLink>
      </Button>
    </div>

    <!-- Profile count -->
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold">Your households</h2>
        <p class="text-sm text-muted-foreground">
          {{ profiles.length }}
          {{ profiles.length === 1 ? "profile" : "profiles" }}
        </p>
      </div>
    </div>

    <!-- Profiles grid -->
    <div
      v-if="profiles.length"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <Card
        v-for="profile in profiles"
        :key="profile.id"
        class="relative transition-colors"
        :class="
          profile.id === activeProfileId
            ? 'border-primary/50 bg-primary/[0.02]'
            : ''
        "
      >
        <CardHeader
          class="flex flex-row items-start justify-between gap-3 space-y-0"
        >
          <div class="flex min-w-0 items-center gap-3">
            <Avatar class="size-12 shrink-0">
              <AvatarFallback
                class="bg-primary/10 text-lg font-semibold text-primary"
              >
                {{ profile.name.charAt(0).toUpperCase() }}
              </AvatarFallback>
            </Avatar>

            <div class="min-w-0">
              <CardTitle class="truncate text-base">
                {{ profile.name }}
              </CardTitle>
              <CardDescription>
                {{ profile.servingCount }}
                {{ profile.servingCount === 1 ? "person" : "people" }}
              </CardDescription>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button
                variant="ghost"
                size="icon"
                class="size-8 shrink-0"
                :aria-label="`Options for ${profile.name}`"
              >
                <MoreHorizontal class="size-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem
                @select="
                  router.push({
                    name: 'edit-profile',
                    params: { id: profile.id },
                  })
                "
              >
                <Pencil class="mr-2 size-4" />
                Edit profile
              </DropdownMenuItem>

              <DropdownMenuItem
                class="text-destructive focus:text-destructive"
                @select="profileToDelete = profile.id"
              >
                <Trash2 class="mr-2 size-4" />
                Delete profile
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>

        <CardContent class="space-y-4">
          <div>
            <p
              class="text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              Dietary lifestyle
            </p>
            <p class="mt-1 text-sm">
              {{ profile.dietaryLifestyle }}
            </p>
          </div>

          <div class="flex items-center justify-between gap-2">
            <Badge v-if="profile.id === activeProfileId" variant="secondary">
              <CheckCircle2 class="mr-1 size-3" />
              Active household
            </Badge>

            <span v-else class="text-xs text-muted-foreground"> Inactive </span>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Empty state -->
    <Card v-else>
      <CardContent class="flex flex-col items-center py-12 text-center">
        <div
          class="mb-4 flex size-14 items-center justify-center rounded-full bg-muted"
        >
          <Users class="size-7 text-muted-foreground" />
        </div>

        <h2 class="text-lg font-semibold">No household profiles</h2>

        <p class="mt-1 max-w-sm text-sm text-muted-foreground">
          Create a household profile to start managing your preferences.
        </p>

        <Button class="mt-5" as-child>
          <RouterLink to="/profiles/new">
            <Plus class="mr-2 size-4" />
            Create household
          </RouterLink>
        </Button>
      </CardContent>
    </Card>

    <!-- Delete confirmation -->
    <AlertDialog
      :open="profileToDelete !== null"
      @update:open="
        (open) => {
          if (!open) profileToDelete = null;
        }
      "
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle> Delete household profile? </AlertDialogTitle>

          <AlertDialogDescription>
            Are you sure you want to delete
            <strong>{{ selectedProfile?.name }}</strong
            >? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel> Cancel </AlertDialogCancel>

          <AlertDialogAction
            class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            @click="confirmDelete"
          >
            <Trash2 class="mr-2 size-4" />
            Delete profile
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </main>
</template>
