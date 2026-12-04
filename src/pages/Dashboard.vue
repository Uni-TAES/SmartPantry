<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { usePantryStore } from "@/stores/pantry";
import { useProfileStore } from "@/stores/profile";

import ProductCard from "@/components/pantry/ProductCard.vue";
import ProductFormDialog from "@/components/pantry/ProductFormDialog.vue";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ExpirationAlerts from "@/components/pantry/ExpirationAlerts.vue";

import { useRecipeSuggestions } from "@/composables/useRecipeSuggestions";

import { ArrowRight, CheckCircle2, Leaf, Package, Plus, Sparkles } from "lucide-vue-next";

const pantryStore = usePantryStore();
const profileStore = useProfileStore();
const { cards: suggestions, dietaryLifestyle, hasAllergies } = useRecipeSuggestions();
const isDialogOpen = ref(false);
const showSuccess = ref(false);

const activeProfile = computed(() =>
  profileStore.profiles.find(
    (profile) => profile.id === profileStore.activeProfileId,
  ),
);

const today = new Date();

const todayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(today);

const greeting = computed(() => {
  const hour = today.getHours();
  const period = hour < 12 ? "morning" : hour < 19 ? "afternoon" : "evening";
  const name = activeProfile.value?.name;

  return name ? `Good ${period}, ${name}` : `Good ${period}`;
});

function openProductForm() {
  showSuccess.value = false;
  isDialogOpen.value = true;
}
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 pt-6 pb-10 sm:px-6 sm:pt-10">
    <div class="min-w-0">
      <!-- The Katalon suites locate the dashboard by an h1 whose text is exactly "SmartPantry". -->
      <div class="eyebrow flex flex-wrap items-center gap-x-2">
        <h1 class="eyebrow" data-testid="smart_pantry_dashboard">SmartPantry</h1>
        <span aria-hidden="true">·</span>
        <span>{{ todayLabel }}</span>
      </div>

      <p class="display-title mt-2 break-words">
        {{ greeting }}
      </p>

      <p class="mt-2 text-muted-foreground sm:text-lg">
        Make cooking effortless. Keep your pantry organized and your meals simple.
      </p>

      <span v-if="activeProfile?.dietaryLifestyle && activeProfile.dietaryLifestyle !== 'None'"
        class="mt-3 inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
        {{ activeProfile.dietaryLifestyle }}
      </span>
    </div>

    <ExpirationAlerts class="mt-6" />

    <RouterLink :to="{ name: 'sous-chef' }" data-testid="dashboard-open-sous-chef"
      class="mt-4 inline-flex h-13 items-center gap-2.5 rounded-full bg-primary py-1.5 pr-5 pl-1.5 font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-sun text-sun-foreground">
        <Sparkles class="size-5" aria-hidden="true" />
      </span>

      Ask the AI Sous-Chef

      <ArrowRight class="size-4 shrink-0" aria-hidden="true" />
    </RouterLink>

    <section class="mt-10" aria-labelledby="dashboard-suggestions-heading" data-testid="dashboard-suggestions">
      <div class="mb-4 flex items-end justify-between gap-4">
        <div>
          <p class="eyebrow">Made for you</p>

          <h2 id="dashboard-suggestions-heading" class="mt-1 text-2xl font-extrabold">
            What sounds good today?
          </h2>
        </div>

        <Button variant="ghost" class="shrink-0 text-primary" as-child>
          <RouterLink to="/recipes">
            See all
            <ArrowRight class="size-4" aria-hidden="true" />
          </RouterLink>
        </Button>
      </div>

      <div v-if="suggestions.length" class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card v-for="{ recipe, pantryMatch } in suggestions" :key="recipe.id" class="gap-0 overflow-hidden py-0"
          data-testid="dashboard-suggestion">
          <div class="relative h-36 bg-muted">
            <img :src="recipe.image" :alt="recipe.title" class="size-full object-cover" loading="lazy" />

            <span
              class="absolute top-2 left-2 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
              {{ pantryMatch }}% pantry match
            </span>
          </div>

          <CardContent class="flex flex-1 flex-col gap-2 p-4">
            <h3 class="line-clamp-2 font-bold">
              {{ recipe.title }}
            </h3>

            <p v-if="dietaryLifestyle" class="flex items-center gap-1 text-sm text-muted-foreground">
              <Leaf class="size-4" aria-hidden="true" />
              {{ dietaryLifestyle }}
            </p>

            <Button class="mt-auto w-full" as-child>
              <RouterLink :to="`/recipes/${recipe.id}`">
                View recipe
              </RouterLink>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card v-else class="border-dashed bg-card/60">
        <CardContent class="flex flex-col items-center gap-3 px-6 py-8 text-center">
          <p class="text-sm text-muted-foreground">
            {{ hasAllergies
              ? "Search for recipes that take your profile's allergies into account."
              : "Find recipes that use what's in your pantry." }}
          </p>

          <Button variant="outline" as-child>
            <RouterLink to="/recipes">Find recipes</RouterLink>
          </Button>
        </CardContent>
      </Card>
    </section>

    <section class="mt-12" aria-labelledby="dashboard-products-heading">
      <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="eyebrow">Shared household pantry</p>

          <h2 id="dashboard-products-heading" class="mt-1 text-2xl font-extrabold">
            Your pantry
          </h2>

          <p class="text-sm text-muted-foreground" data-testid="dashboard-product-count">
            {{ pantryStore.products.length }}
            {{ pantryStore.products.length === 1 ? "product" : "products" }}
          </p>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:flex">
          <Button variant="outline" as-child>
            <RouterLink to="/pantry" data-testid="dashboard-manage-pantry">
              Open Pantry
              <ArrowRight class="size-4" aria-hidden="true" />
            </RouterLink>
          </Button>

          <Button data-testid="dashboard-add-product" @click="openProductForm">
            <Plus class="size-4" aria-hidden="true" />
            Add Product
          </Button>
        </div>
      </div>

      <Alert v-if="showSuccess" class="mb-4 border-primary/30 bg-accent text-accent-foreground"
        data-testid="dashboard-product-success">
        <CheckCircle2 class="size-4" />
        <AlertDescription class="text-accent-foreground">
          Product added to your pantry successfully.
        </AlertDescription>
      </Alert>

      <div v-if="pantryStore.products.length" class="grid grid-cols-1 gap-3 sm:grid-cols-2"
        data-testid="dashboard-products">
        <div v-for="product in pantryStore.products" :key="product.id" :data-testid="`dashboard-product-${product.id}`">
          <ProductCard :product="product" />
        </div>
      </div>

      <Card v-else data-testid="dashboard-empty-pantry" class="border-dashed bg-card/60">
        <CardContent class="flex flex-col items-center px-6 py-10 text-center">
          <div class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Package class="size-7" aria-hidden="true" />
          </div>

          <h3 class="text-lg font-bold">
            Your pantry is empty
          </h3>

          <p class="mt-2 text-sm text-muted-foreground">
            Add your first product to start tracking your inventory.
          </p>

          <Button class="mt-5" data-testid="dashboard-add-first-product" @click="openProductForm">
            Add your first product
          </Button>
        </CardContent>
      </Card>
    </section>

    <ProductFormDialog v-model:open="isDialogOpen" @success="showSuccess = true" />
  </main>
</template>
