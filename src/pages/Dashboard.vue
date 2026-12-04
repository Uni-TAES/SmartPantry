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

import { ArrowRight, CheckCircle2, Package, Plus } from "lucide-vue-next";

const pantryStore = usePantryStore();
const profileStore = useProfileStore();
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
    <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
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

      <div class="flex w-full flex-col gap-2 sm:w-auto sm:shrink-0">
        <Button variant="outline"
          class="w-full border-primary/30 bg-accent text-accent-foreground hover:bg-accent/70 dark:bg-accent dark:hover:bg-accent/70"
          as-child>
          <RouterLink :to="{ name: 'sous-chef' }" data-testid="dashboard-open-sous-chef">
            AI Sous-Chef
          </RouterLink>
        </Button>

        <Button class="w-full" data-testid="dashboard-add-product" @click="openProductForm">
          <Plus class="size-4" aria-hidden="true" />
          Add Product
        </Button>
      </div>
    </div>

    <Alert v-if="showSuccess" class="mt-6 border-primary/30 bg-accent text-accent-foreground"
      data-testid="dashboard-product-success">
      <CheckCircle2 class="size-4" />
      <AlertDescription class="text-accent-foreground">
        Product added to your pantry successfully.
      </AlertDescription>
    </Alert>

    <ExpirationAlerts class="mt-6" />

    <section class="mt-10" aria-labelledby="dashboard-products-heading">
      <div class="mb-4 flex items-end justify-between gap-4">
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

        <Button variant="ghost" class="text-primary" as-child>
          <RouterLink to="/pantry" data-testid="dashboard-manage-pantry">
            Open Pantry
            <ArrowRight class="size-4" aria-hidden="true" />
          </RouterLink>
        </Button>
      </div>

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
