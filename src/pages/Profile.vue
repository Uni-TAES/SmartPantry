<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";

import {
  CheckCircle2,
  Users,
  Utensils,
  Heart,
  Ban,
  Pencil,
  Trash2,
  ArrowLeft,
  Settings2,
} from "lucide-vue-next";

const profileStore = useProfileStore();
const route = useRoute();
const router = useRouter();

const showSuccess = ref(false);
let successTimeout: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  if (route.query.updated !== "1") return;

  showSuccess.value = true;

  const query = { ...route.query };
  delete query.updated;

  void router.replace({ path: route.path, query });

  successTimeout = setTimeout(() => {
    showSuccess.value = false;
  }, 3000);
});

onUnmounted(() => {
  if (successTimeout !== undefined) {
    clearTimeout(successTimeout);
  }
});

const activeProfile = computed(() =>
  profileStore.profiles.find(
    (profile) => profile.id === profileStore.activeProfileId,
  ),
);

function deleteActiveProfile() {
  if (!activeProfile.value || profileStore.profiles.length <= 1) return;

  try {
    profileStore.deleteProfile(activeProfile.value.id);
    void router.push("/profiles");
  } catch (error) {
    window.alert(
      error instanceof Error ? error.message : "Failed to delete profile.",
    );
  }
}
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
    <!-- Page header -->
    <div class="mb-6 flex flex-col gap-4 sm:mb-8">
      <div>
        <div class="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <RouterLink
            to="/dashboard"
            class="transition-colors hover:text-foreground"
          >
            Dashboard
          </RouterLink>
          <span>/</span>
          <span class="text-foreground">Profile</span>
        </div>

        <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
          Household Profile
        </h1>
        <p class="mt-1 text-sm text-muted-foreground sm:text-base">
          View and manage your household preferences.
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <Button variant="outline" as-child>
          <RouterLink to="/dashboard">
            <ArrowLeft class="mr-2 size-4" />
            Dashboard
          </RouterLink>
        </Button>

        <Button variant="outline" as-child>
          <RouterLink to="/profiles">
            <Settings2 class="mr-2 size-4" />
            Manage profiles
          </RouterLink>
        </Button>
      </div>
    </div>

    <!-- Success notification -->
    <Alert
      v-if="showSuccess"
      class="mb-6 border-green-500/50 text-green-700 dark:text-green-400"
    >
      <CheckCircle2 class="size-4" />
      <AlertDescription> Profile updated successfully. </AlertDescription>
    </Alert>

    <template v-if="activeProfile">
      <!-- Profile overview -->
      <Card class="mb-6">
        <CardHeader>
          <div
            class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
          >
            <div class="flex items-center gap-3">
              <div
                class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
              >
                <Users class="size-6" />
              </div>

              <div class="min-w-0">
                <CardTitle class="truncate text-xl">
                  {{ activeProfile.name }}
                </CardTitle>
                <CardDescription> Active household profile </CardDescription>
              </div>
            </div>

            <Badge variant="secondary" class="w-fit"> Active </Badge>
          </div>
        </CardHeader>

        <CardContent>
          <Button class="w-full sm:w-auto" as-child>
            <RouterLink
              :to="{
                name: 'edit-profile',
                params: { id: activeProfile.id },
              }"
            >
              <Pencil class="mr-2 size-4" />
              Update Profile
            </RouterLink>
          </Button>
        </CardContent>
      </Card>

      <!-- Profile details -->
      <div class="grid gap-6 md:grid-cols-2">
        <!-- General preferences -->
        <Card>
          <CardHeader>
            <CardTitle class="text-lg"> General Information </CardTitle>
            <CardDescription>
              Your household's basic preferences.
            </CardDescription>
          </CardHeader>

          <CardContent class="space-y-5">
            <div class="flex items-start gap-3">
              <div class="rounded-lg bg-muted p-2">
                <Users class="size-4 text-muted-foreground" />
              </div>

              <div class="flex-1">
                <p class="text-sm font-medium">Serving count</p>
                <p class="text-sm text-muted-foreground">
                  {{ activeProfile.servingCount }}
                  {{ activeProfile.servingCount === 1 ? "person" : "people" }}
                </p>
              </div>
            </div>

            <Separator />

            <div class="flex items-start gap-3">
              <div class="rounded-lg bg-muted p-2">
                <Utensils class="size-4 text-muted-foreground" />
              </div>

              <div class="flex-1">
                <p class="text-sm font-medium">Dietary lifestyle</p>
                <p class="mt-1 text-sm text-muted-foreground">
                  {{ activeProfile.dietaryLifestyle }}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- Dietary restrictions -->
        <Card>
          <CardHeader>
            <CardTitle class="text-lg"> Dietary Restrictions </CardTitle>
            <CardDescription>
              Allergies and ingredients to avoid.
            </CardDescription>
          </CardHeader>

          <CardContent class="space-y-5">
            <div class="flex items-start gap-3">
              <div class="rounded-lg bg-muted p-2">
                <Heart class="size-4 text-muted-foreground" />
              </div>

              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium">Allergies</p>

                <div
                  v-if="activeProfile.allergies.length"
                  class="mt-2 flex flex-wrap gap-2"
                >
                  <Badge
                    v-for="allergy in activeProfile.allergies"
                    :key="allergy"
                    variant="destructive"
                  >
                    {{ allergy }}
                  </Badge>
                </div>

                <p v-else class="mt-1 text-sm text-muted-foreground">
                  No allergies
                </p>
              </div>
            </div>

            <Separator />

            <div class="flex items-start gap-3">
              <div class="rounded-lg bg-muted p-2">
                <Ban class="size-4 text-muted-foreground" />
              </div>

              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium">Excluded ingredients</p>

                <div
                  v-if="activeProfile.excludedIngredients.length"
                  class="mt-2 flex flex-wrap gap-2"
                >
                  <Badge
                    v-for="ingredient in activeProfile.excludedIngredients"
                    :key="ingredient"
                    variant="secondary"
                  >
                    {{ ingredient }}
                  </Badge>
                </div>

                <p v-else class="mt-1 text-sm text-muted-foreground">
                  No excluded ingredients
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Danger zone -->
      <Card class="mt-6 border-destructive/30">
        <CardHeader>
          <CardTitle class="text-lg text-destructive"> Danger Zone </CardTitle>
          <CardDescription>
            Permanently remove this household profile.
          </CardDescription>
        </CardHeader>

        <CardContent
          class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
        >
          <p class="text-sm text-muted-foreground">
            This action cannot be undone.
          </p>

          <AlertDialog>
            <AlertDialogTrigger as-child>
              <Button
                variant="destructive"
                class="w-full sm:w-auto"
                :disabled="profileStore.profiles.length <= 1"
              >
                <Trash2 class="mr-2 size-4" />
                Delete Profile
              </Button>
            </AlertDialogTrigger>

            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle> Delete household profile? </AlertDialogTitle>

                <AlertDialogDescription>
                  Are you sure you want to delete
                  <strong>{{ activeProfile.name }}</strong
                  >? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>

              <AlertDialogFooter>
                <AlertDialogCancel> Cancel </AlertDialogCancel>

                <AlertDialogAction
                  class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  @click="deleteActiveProfile"
                >
                  Delete Profile
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>

      <p
        v-if="profileStore.profiles.length <= 1"
        class="mt-3 text-xs text-muted-foreground"
      >
        You cannot delete the last remaining household profile.
      </p>
    </template>

    <!-- Empty state -->
    <Card v-else>
      <CardContent class="flex flex-col items-center py-12 text-center">
        <Users class="mb-4 size-10 text-muted-foreground" />

        <h2 class="text-lg font-semibold">No active profile found</h2>

        <p class="mt-1 text-sm text-muted-foreground">
          Select or create a household profile to continue.
        </p>

        <Button class="mt-5" as-child>
          <RouterLink to="/profiles"> Manage profiles </RouterLink>
        </Button>
      </CardContent>
    </Card>
  </main>
</template>
