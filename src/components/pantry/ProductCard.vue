<script setup lang="ts">
import { computed, ref } from "vue";
import { usePantryStore, type Product } from "@/stores/pantry";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import {
  Package, CalendarDays, TriangleAlert, Clock,
} from "lucide-vue-next";
import ProductDetailsDialog from "./ProductDetailsDialog.vue";
import { getExpirationStatus } from "@/lib/expiration";
import { expirationNow } from "@/composables/useExpirationClock";

const props = defineProps<{
  product: Product;
}>();

const pantryStore = usePantryStore();
const categoryName = computed(() =>
  pantryStore.categories.find((category) => category.id === props.product.categoryId)?.name
    ?? props.product.storage,
);

const expirationStatus = computed(() =>
  getExpirationStatus(
    props.product.expirationDate,
    expirationNow.value ?? new Date(),
  ),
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

</script>

<template>
  <Card role="button" tabindex="0"
    class="cursor-pointer transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    :class="{
      'border-destructive/60 bg-destructive/5 hover:border-destructive':
        expirationStatus === 'expired',
    }" :data-expiration-status="expirationStatus" :aria-label="`View details for ${product.name}`"
    @click="isDialogOpen = true" @keydown.enter="isDialogOpen = true" @keydown.space.prevent="isDialogOpen = true">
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
        <div class="flex items-center gap-2 text-sm" :class="{
          'font-medium text-destructive': expirationStatus === 'expired',
          'font-medium text-amber-800 dark:text-amber-300':
            expirationStatus === 'expiring-soon',
          'text-muted-foreground':
            expirationStatus === 'ok' || expirationStatus === 'none',
        }">
          <CalendarDays class="size-4 shrink-0" />
          <span data-testid="product-expiration-date">
            {{ formatDate(product.expirationDate) }}
          </span>
        </div>

        <Badge v-if="expirationStatus === 'expired'" variant="destructive" class="shrink-0 gap-1"
          data-testid="product-expired">
          <TriangleAlert class="size-3.5" aria-hidden="true" />
          Expired
        </Badge>

        <Badge v-else-if="expirationStatus === 'expiring-soon'" variant="outline"
          class="shrink-0 gap-1 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
          data-testid="product-expiring-soon">
          <Clock class="size-3.5" aria-hidden="true" />
          Expiring soon
        </Badge>
      </div>
    </CardContent>
  </Card>

  <ProductDetailsDialog v-model:open="isDialogOpen" :product="product" />
</template>
