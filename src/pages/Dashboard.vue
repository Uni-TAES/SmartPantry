<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { usePantryStore } from "@/stores/pantry";

import ProductCard from "@/components/pantry/ProductCard.vue";
import ProductFormDialog from "@/components/pantry/ProductFormDialog.vue";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ExpirationAlerts from "@/components/pantry/ExpirationAlerts.vue";

const pantryStore = usePantryStore();
const isDialogOpen = ref(false);
const showSuccess = ref(false);

function openProductForm() {
  showSuccess.value = false;
  isDialogOpen.value = true;
}
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-3xl font-bold tracking-tight sm:text-4xl" data-testid="smart_pantry_dashboard">
          SmartPantry
        </h1>

        <p class="mt-2 text-muted-foreground sm:text-lg">
          Make cooking effortless. Keep your pantry organized and your meals simple.
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'sous-chef' }" data-testid="dashboard-open-sous-chef">
            AI Sous-Chef
          </RouterLink>
        </Button>

        <Button data-testid="dashboard-add-product" @click="openProductForm">
          Add Product
        </Button>
      </div>
    </div>

    <Alert v-if="showSuccess" class="mt-6" data-testid="dashboard-product-success">
      <AlertDescription>
        Product added to your pantry successfully.
      </AlertDescription>
    </Alert>
    <ExpirationAlerts class="mt-6" />
    <section class="mt-8" aria-labelledby="dashboard-products-heading">
      <div class="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 id="dashboard-products-heading" class="text-xl font-semibold">
            Your pantry
          </h2>

          <p class="text-sm text-muted-foreground" data-testid="dashboard-product-count">
            {{ pantryStore.products.length }}
            {{ pantryStore.products.length === 1 ? "product" : "products" }}
          </p>
        </div>

        <Button variant="outline" as-child>
          <RouterLink to="/pantry" data-testid="dashboard-manage-pantry">
            Open Pantry
          </RouterLink>
        </Button>
      </div>

      <div v-if="pantryStore.products.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2"
        data-testid="dashboard-products">
        <div v-for="product in pantryStore.products" :key="product.id" :data-testid="`dashboard-product-${product.id}`">
          <ProductCard :product="product" />
        </div>
      </div>

      <Card v-else data-testid="dashboard-empty-pantry">
        <CardContent class="px-6 py-10 text-center">
          <h3 class="text-lg font-semibold">
            Your pantry is empty
          </h3>

          <p class="mt-2 text-sm text-muted-foreground">
            Add your first product to start tracking your inventory.
          </p>

          <Button class="mt-4" data-testid="dashboard-add-first-product" @click="openProductForm">
            Add your first product
          </Button>
        </CardContent>
      </Card>
    </section>

    <ProductFormDialog v-model:open="isDialogOpen" @success="showSuccess = true" />
  </main>
</template>