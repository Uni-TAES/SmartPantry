<script
  setup
  lang="ts"
>
import { computed, ref } from "vue";
import { usePantryStore, type Product } from "@/stores/pantry";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import { Package, CalendarDays } from "lucide-vue-next";
import ProductDetailsDialog from "./ProductDetailsDialog.vue";

const props = defineProps<{
  product: Product;
}>();

const pantryStore = usePantryStore();
const categoryName = computed(() =>
  pantryStore.categories.find((category) => category.id === props.product.categoryId)?.name
    ?? props.product.storage,
);

const isDialogOpen = ref(false);

function formatDate(date: Date | null) {
  if (!date) return "No expiration date";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function isExpired(date: Date | null) {
  if (!date) return false;

  const expirationDate = new Date(date);
  expirationDate.setHours(23, 59, 59, 999);

  return expirationDate < new Date();
}
</script>

<template>
  <Card role="button" tabindex="0"
    class="cursor-pointer transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    :aria-label="`View details for ${product.name}`" @click="isDialogOpen = true" @keydown.enter="isDialogOpen = true"
    @keydown.space.prevent="isDialogOpen = true">
    <CardContent class="p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="flex min-w-0 items-start gap-3">
          <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Package class="size-5 text-muted-foreground" />
          </div>

          <div class="min-w-0">
            <h3 class="truncate font-semibold">
              {{ product.name }}
            </h3>

            <p class="mt-1 text-sm text-muted-foreground">
              {{ product.quantity }} {{ product.measurementUnit }}
            </p>
          </div>
        </div>

        <Badge variant="secondary" class="shrink-0 capitalize" data-testid="product-category">
          {{ categoryName }}
        </Badge>
      </div>

      <Separator class="my-4" />

      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays class="size-4 shrink-0" />
          <span>{{ formatDate(product.expirationDate) }}</span>
        </div>

        <Badge v-if="isExpired(product.expirationDate)" variant="destructive">
          Expired
        </Badge>
      </div>
    </CardContent>
  </Card>

  <ProductDetailsDialog v-model:open="isDialogOpen" :product="product" />
</template>
