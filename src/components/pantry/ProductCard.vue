
<script setup lang="ts">
import { computed, ref } from "vue";
import { usePantryStore } from "@/stores/pantry";
import type { Product } from "@/schemas/product";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import {
  Package,
  CalendarDays,
  MapPin,
  TriangleAlert,
  Clock,
  ChevronRight,
} from "lucide-vue-next";

import ProductDetailsDialog from "./ProductDetailsDialog.vue";
import { getExpirationStatus } from "@/lib/expiration";
import { expirationNow } from "@/composables/useExpirationClock";

const props = defineProps<{
  product: Product;
}>();

const pantryStore = usePantryStore();
const categoryName = computed(
  () =>
    pantryStore.categories.find(
      (category) => category.id === props.product.categoryId,
    )?.name ?? props.product.storage,
);

const expirationStatus = computed(() =>
  getExpirationStatus(
    props.product.expirationDate,
    expirationNow.value ?? new Date(),
  ),
);

const isDialogOpen = ref(false);
const imageFailed = ref(false);

function formatDate(date: Date | null) {
  if (!date) return "No expiration date";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function openDialog() {
  isDialogOpen.value = true;
}
</script>

<template>
  <Card
    role="button"
    tabindex="0"
    data-testid="pantry-product"
    :aria-label="`View details for ${product.name}`"
    :data-expiration-status="expirationStatus"
    class="group cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    :class="{
      'border-destructive/60 bg-destructive/5 hover:border-destructive':
        expirationStatus === 'expired',
    }"
    @click="openDialog"
    @keydown.enter="openDialog"
    @keydown.space.prevent="openDialog"
  >
    <CardContent class="p-4 sm:p-5">
      <!-- Product information -->
      <div class="flex items-start gap-3">
        <div
          class="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted"
        >
          <img
            v-if="product.imageUrl && !imageFailed"
            :src="product.imageUrl"
            :alt="product.name"
            class="size-full object-contain"
            @error="imageFailed = true"
          />

          <Package v-else class="size-8 text-muted-foreground" />
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <h3
              data-testid="pantry-product-name"
              class="truncate font-semibold leading-5"
            >
              {{ product.name }}
            </h3>

            <ChevronRight
              class="size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
            />
          </div>

          <p class="mt-1 text-sm text-muted-foreground">
            {{ product.quantity }} {{ product.measurementUnit }}
          </p>
        </div>
      </div>

      <!-- Storage location -->
      <div class="mt-4 flex items-center gap-2">
        <MapPin class="size-3.5 text-muted-foreground" />

        <Badge
          variant="secondary"
          class="font-normal capitalize"
          data-testid="product-category"
        >
          {{ categoryName }}
        </Badge>
      </div>

      <!-- Expiration information -->
      <div class="mt-4 flex items-center justify-between gap-2 border-t pt-3">
        <div
          class="flex min-w-0 items-center gap-2 text-sm"
          :class="{
            'font-medium text-destructive': expirationStatus === 'expired',
            'font-medium text-amber-800 dark:text-amber-300':
              expirationStatus === 'expiring-soon',
            'text-muted-foreground':
              expirationStatus === 'ok' || expirationStatus === 'none',
          }"
        >
          <CalendarDays class="size-4 shrink-0 text-muted-foreground" />

          <span
            class="truncate"
            data-testid="product-expiration-date"
          >
            {{ formatDate(product.expirationDate) }}
          </span>
        </div>

        <Badge
          v-if="expirationStatus === 'expired'"
          variant="destructive"
          class="shrink-0 gap-1"
          data-testid="product-expired"
        >
          <TriangleAlert class="size-3.5" aria-hidden="true" />
          Expired
        </Badge>

        <Badge
          v-else-if="expirationStatus === 'expiring-soon'"
          variant="outline"
          class="shrink-0 gap-1 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
          data-testid="product-expiring-soon"
        >
          <Clock class="size-3.5" aria-hidden="true" />
          Expiring soon
        </Badge>
      </div>
    </CardContent>
  </Card>

  <ProductDetailsDialog
    v-model:open="isDialogOpen"
    :product="product"
  />
</template>
