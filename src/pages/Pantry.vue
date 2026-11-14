<script
  setup
  lang="ts"
>
import { ref } from "vue";
import { usePantryStore } from "@/stores/pantry";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

import ProductCard from "@/components/pantry/ProductCard.vue";
import ProductFormDialog from "@/components/pantry/ProductFormDialog.vue";

import { Package, PackagePlus, Plus, CheckCircle2 } from "lucide-vue-next";

const pantryStore = usePantryStore();

const isDialogOpen = ref(false);
const showSuccess = ref(false);

let successTimeout: ReturnType<typeof setTimeout> | undefined;

function handleSuccess() {
  showSuccess.value = true;

  if (successTimeout !== undefined) {
    clearTimeout(successTimeout);
  }

  successTimeout = setTimeout(() => {
    showSuccess.value = false;
  }, 3000);
}

import { onUnmounted } from "vue";

onUnmounted(() => {
  if (successTimeout !== undefined) {
    clearTimeout(successTimeout);
  }
});
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
    <!-- Page header -->
    <div class="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
      <div>
        <!-- <div class="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <span>Dashboard</span>
          <span>/</span>
          <span class="text-foreground">Pantry</span>
        </div> -->

        <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Pantry</h1>

        <p class="mt-1 text-sm text-muted-foreground sm:text-base">
          Keep track of your household food inventory.
        </p>
      </div>

      <Button class="w-full sm:w-auto" @click="isDialogOpen = true">
        <Plus class="mr-2 size-4" />
        Add Product
      </Button>
    </div>

    <!-- Success notification -->
    <Alert v-if="showSuccess" class="mb-6 border-green-500/50 text-green-700 dark:text-green-400">
      <CheckCircle2 class="size-4" />
      <AlertDescription>
        Product added to your pantry successfully.
      </AlertDescription>
    </Alert>

    <!-- Pantry overview -->
    <Card class="mb-6">
      <CardContent class="flex items-center gap-4 p-5">
        <div class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Package class="size-6" />
        </div>

        <div class="min-w-0">
          <p class="text-2xl font-bold tracking-tight">
            {{ pantryStore.products.length }}
          </p>

          <p class="text-sm text-muted-foreground">
            {{ pantryStore.products.length === 1 ? "Product" : "Products" }}
            in your pantry
          </p>
        </div>
      </CardContent>
    </Card>

    <!-- Product list -->
    <section>
      <div class="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-semibold tracking-tight">Your Products</h2>

          <p class="text-sm text-muted-foreground">
            Products currently stored in your household.
          </p>
        </div>
      </div>

      <!-- Products -->
      <div v-if="pantryStore.products.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ProductCard v-for="product in pantryStore.products" :key="product.id" :product="product" />
      </div>

      <!-- Empty state -->
      <Card v-else>
        <CardContent class="flex flex-col items-center px-6 py-12 text-center">
          <div class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
            <Package class="size-7 text-muted-foreground" />
          </div>

          <h3 class="text-lg font-semibold">Your pantry is empty</h3>

          <p class="mt-1 max-w-sm text-sm text-muted-foreground">
            Start tracking your household inventory by adding your first
            product.
          </p>

          <Button class="mt-5" @click="isDialogOpen = true">
            <PackagePlus class="mr-2 size-4" />
            Add your first product
          </Button>
        </CardContent>
      </Card>
    </section>

    <!-- Product dialog -->
    <ProductFormDialog v-model:open="isDialogOpen" @success="handleSuccess" />
  </main>
</template>
