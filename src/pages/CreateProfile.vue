<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useProfileStore } from "@/stores/profile";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

import {
  Users,
  ArrowLeft,
  Plus,
  AlertCircle,
  Utensils,
  Heart,
  Ban,
  X,
} from "lucide-vue-next";

const router = useRouter();
const profileStore = useProfileStore();

const errorMessage = ref("");

const form = reactive({
  name: "",
  servingCount: "4",
  dietaryLifestyle: "None",
  allergies: [] as string[],
  excludedIngredients: [] as string[],
  setAsActive: true,
});

const allergyInput = ref("");
const excludedIngredientInput = ref("");

const noAllergies = ref(false);
const noExcludedIngredients = ref(false);

// Clear allergies when "No allergies" is checked.
watch(
  noAllergies,
  (checked) => {
    if (!checked) return;

    form.allergies = [];
    allergyInput.value = "";
  },
  { flush: "sync" },
);

// Clear excluded ingredients when "No exclusions" is checked.
watch(
  noExcludedIngredients,
  (checked) => {
    if (!checked) return;

    form.excludedIngredients = [];
    excludedIngredientInput.value = "";
  },
  { flush: "sync" },
);

function addItem(value: string, items: string[]) {
  const trimmedValue = value.trim();

  if (
    !trimmedValue ||
    items.some((item) => item.toLowerCase() === trimmedValue.toLowerCase())
  ) {
    return;
  }

  items.push(trimmedValue);
}

function addAllergy() {
  if (noAllergies.value) return;

  addItem(allergyInput.value, form.allergies);
  allergyInput.value = "";
}

function addExcludedIngredient() {
  if (noExcludedIngredients.value) return;

  addItem(excludedIngredientInput.value, form.excludedIngredients);
  excludedIngredientInput.value = "";
}

function removeItem(items: string[], index: number) {
  items.splice(index, 1);
}

function saveProfile() {
  errorMessage.value = "";

  const name = form.name.trim();

  if (!name) {
    errorMessage.value = "Profile name is required.";
    return;
  }

  try {
    const created = profileStore.createProfile({
      name,
      servingCount: Number(form.servingCount),
      dietaryLifestyle: form.dietaryLifestyle,
      allergies: noAllergies.value ? [] : [...form.allergies],
      excludedIngredients: noExcludedIngredients.value
        ? []
        : [...form.excludedIngredients],
      isDefault: false,
    });

    if (form.setAsActive) {
      profileStore.setActiveProfile(created.id);
    }
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to create profile.";
    return;
  }

  void router.push("/profiles");
}
</script>

<template>
  <main class="container mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
    <!-- Page header -->
    <div class="mb-6 sm:mb-8">
      <div class="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
        <RouterLink
          to="/profiles"
          class="transition-colors hover:text-foreground"
        >
          Household profiles
        </RouterLink>
        <span>/</span>
        <span class="text-foreground">New profile</span>
      </div>

      <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
        Create household profile
      </h1>

      <p class="mt-1 text-sm text-muted-foreground sm:text-base">
        Configure your household size and dietary preferences.
      </p>
    </div>

    <form class="space-y-6" @submit.prevent="saveProfile">
      <!-- General information -->
      <Card>
        <CardHeader>
          <div class="flex items-center gap-3">
            <div
              class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
            >
              <Users class="size-5" />
            </div>

            <div>
              <CardTitle class="text-lg">General information</CardTitle>
              <CardDescription>
                Basic details about your household.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent class="space-y-5">
          <div class="space-y-2">
            <Label for="name">Profile name</Label>
            <Input
              id="name"
              v-model="form.name"
              placeholder="e.g. My Household"
              autocomplete="off"
              required
            />
          </div>

          <div class="grid gap-5 sm:grid-cols-2">
            <div class="space-y-2">
              <Label for="servingCount">Serving count</Label>

              <Select v-model="form.servingCount">
                <SelectTrigger id="servingCount" class="w-full">
                  <SelectValue placeholder="Select serving count" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="1">1 person</SelectItem>
                  <SelectItem value="2">2 people</SelectItem>
                  <SelectItem value="4">4 people</SelectItem>
                  <SelectItem value="6">6 people</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="space-y-2">
              <Label for="dietaryLifestyle">Dietary lifestyle</Label>

              <Select v-model="form.dietaryLifestyle">
                <SelectTrigger id="dietaryLifestyle" class="w-full">
                  <SelectValue placeholder="Select dietary lifestyle" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="None">None</SelectItem>
                  <SelectItem value="Vegetarian">Vegetarian</SelectItem>
                  <SelectItem value="Vegan">Vegan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Dietary preferences -->
      <Card>
        <CardHeader>
          <div class="flex items-center gap-3">
            <div
              class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
            >
              <Utensils class="size-5" />
            </div>

            <div>
              <CardTitle class="text-lg">Dietary preferences</CardTitle>
              <CardDescription>
                Manage allergies and ingredients your household avoids.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent class="space-y-6">
          <!-- Allergies -->
          <section class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <Label class="flex items-center gap-2 text-sm font-semibold">
                <Heart class="size-4 text-muted-foreground" />
                Allergies
              </Label>

              <div class="flex items-center gap-2">
                <Checkbox id="noAllergies" v-model="noAllergies" />
                <Label
                  for="noAllergies"
                  class="cursor-pointer text-sm font-normal text-muted-foreground"
                >
                  No allergies
                </Label>
              </div>
            </div>

            <div class="space-y-3">
              <div class="flex gap-2">
                <Input
                  v-model="allergyInput"
                  placeholder="Add an allergy..."
                  class="min-w-0"
                  :disabled="noAllergies"
                  @keydown.enter.prevent="addAllergy"
                />

                <Button
                  type="button"
                  size="icon"
                  aria-label="Add allergy"
                  :disabled="noAllergies || !allergyInput.trim()"
                  @click="addAllergy"
                >
                  <Plus class="size-4" />
                </Button>
              </div>

              <div v-if="form.allergies.length" class="flex flex-wrap gap-2">
                <Badge
                  v-for="(allergy, index) in form.allergies"
                  :key="allergy"
                  variant="destructive"
                  class="gap-2 py-1.5 pl-3 pr-1"
                >
                  {{ allergy }}

                  <button
                    type="button"
                    :aria-label="`Remove ${allergy}`"
                    class="rounded-full p-0.5 transition-colors hover:bg-black/10"
                    @click="removeItem(form.allergies, index)"
                  >
                    <X class="size-3" />
                  </button>
                </Badge>
              </div>

              <p v-else-if="noAllergies" class="text-sm text-muted-foreground">
                No allergies will be associated with this household.
              </p>

              <p v-else class="text-xs text-muted-foreground">
                No allergies added yet.
              </p>
            </div>
          </section>

          <Separator />

          <!-- Excluded ingredients -->
          <section class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <Label class="flex items-center gap-2 text-sm font-semibold">
                <Ban class="size-4 text-muted-foreground" />
                Excluded ingredients
              </Label>

              <div class="flex items-center gap-2">
                <Checkbox
                  id="noExcludedIngredients"
                  v-model="noExcludedIngredients"
                />
                <Label
                  for="noExcludedIngredients"
                  class="cursor-pointer text-sm font-normal text-muted-foreground"
                >
                  No exclusions
                </Label>
              </div>
            </div>

            <div class="space-y-3">
              <div class="flex gap-2">
                <Input
                  v-model="excludedIngredientInput"
                  placeholder="Add an ingredient..."
                  class="min-w-0"
                  :disabled="noExcludedIngredients"
                  @keydown.enter.prevent="addExcludedIngredient"
                />

                <Button
                  type="button"
                  size="icon"
                  aria-label="Add excluded ingredient"
                  :disabled="
                    noExcludedIngredients || !excludedIngredientInput.trim()
                  "
                  @click="addExcludedIngredient"
                >
                  <Plus class="size-4" />
                </Button>
              </div>

              <div
                v-if="form.excludedIngredients.length"
                class="flex flex-wrap gap-2"
              >
                <Badge
                  v-for="(ingredient, index) in form.excludedIngredients"
                  :key="ingredient"
                  variant="secondary"
                  class="gap-2 py-1.5 pl-3 pr-1"
                >
                  {{ ingredient }}

                  <button
                    type="button"
                    :aria-label="`Remove ${ingredient}`"
                    class="rounded-full p-0.5 transition-colors hover:bg-foreground/10"
                    @click="removeItem(form.excludedIngredients, index)"
                  >
                    <X class="size-3" />
                  </button>
                </Badge>
              </div>

              <p
                v-else-if="noExcludedIngredients"
                class="text-sm text-muted-foreground"
              >
                No ingredients will be excluded from this household.
              </p>

              <p v-else class="text-xs text-muted-foreground">
                No ingredients added yet.
              </p>
            </div>
          </section>
        </CardContent>
      </Card>

      <!-- Profile settings -->
      <Card>
        <CardHeader>
          <CardTitle class="text-lg">Profile settings</CardTitle>
          <CardDescription>
            Choose how this profile should be used.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <label
            for="setAsActive"
            class="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50"
          >
            <Checkbox id="setAsActive" v-model="form.setAsActive" />

            <div class="space-y-1">
              <p class="text-sm font-medium">Set as active household</p>
              <p class="text-sm text-muted-foreground">
                Use this profile as the default household when managing your
                pantry.
              </p>
            </div>
          </label>
        </CardContent>
      </Card>

      <!-- Error message -->
      <Alert v-if="errorMessage" variant="destructive">
        <AlertCircle class="size-4" />
        <AlertDescription>
          {{ errorMessage }}
        </AlertDescription>
      </Alert>

      <!-- Form actions -->
      <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          class="w-full sm:w-auto"
          @click="router.push('/profiles')"
        >
          <ArrowLeft class="mr-2 size-4" />
          Cancel
        </Button>

        <Button type="submit" class="w-full sm:w-auto">
          <Plus class="mr-2 size-4" />
          Create profile
        </Button>
      </div>
    </form>
  </main>
</template>
