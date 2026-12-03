
<script setup lang="ts">
import { computed, ref } from "vue";
import { usePantryStore } from "@/stores/pantry";
import type { Product } from "@/schemas/product";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import {
  Package,
  CalendarDays,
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
    class="group cursor-pointer gap-0 overflow-hidden py-0 transition-all duration-200 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99]"
    :class="{
      'border-destructive/40 bg-destructive/[0.04] hover:border-destructive':
        expirationStatus === 'expired',
      'border-warning/50': expirationStatus === 'expiring-soon',
    }"
    @click="openDialog"
    @keydown.enter="openDialog"
    @keydown.space.prevent="openDialog"
  >
    <CardContent class="flex items-center gap-3 p-3 sm:p-4">
      <div
        class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted"
      >
        <img
          v-if="product.imageUrl && !imageFailed"
          :src="product.imageUrl"
          :alt="product.name"
          class="size-full object-contain"
          @error="imageFailed = true"
        />

        <Package v-else class="size-6 text-muted-foreground" />
      </div>

      <div class="min-w-0 flex-1">
        <h3
          data-testid="pantry-product-name"
          class="truncate text-base font-bold leading-5"
        >
          {{ product.name }}
        </h3>

        <div class="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <Badge
            variant="secondary"
            class="font-medium capitalize"
            data-testid="product-category"
          >
            {{ categoryName }}
          </Badge>

          <span aria-hidden="true">·</span>

          <span class="truncate">{{ product.quantity }} {{ product.measurementUnit }}</span>
        </div>

        <div
          class="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs"
          :class="{
            'font-semibold text-destructive': expirationStatus === 'expired',
            'font-semibold text-warning-foreground':
              expirationStatus === 'expiring-soon',
            'text-muted-foreground':
              expirationStatus === 'ok' || expirationStatus === 'none',
          }"
        >
          <CalendarDays class="size-3.5 shrink-0" aria-hidden="true" />

          <span
            class="truncate"
            data-testid="product-expiration-date"
          >
            {{ formatDate(product.expirationDate) }}
          </span>
        </div>
      </div>

      <div class="flex shrink-0 flex-col items-end gap-2">
        <Badge
          v-if="expirationStatus === 'expired'"
          variant="outline"
          class="gap-1 border-transparent bg-destructive/10 font-semibold text-destructive"
          data-testid="product-expired"
        >
          <TriangleAlert class="size-3.5" aria-hidden="true" />
          Expired
        </Badge>

        <Badge
          v-else-if="expirationStatus === 'expiring-soon'"
          variant="outline"
          class="gap-1 border-transparent bg-warning-soft font-semibold text-warning-foreground"
          data-testid="product-expiring-soon"
        >
          <Clock class="size-3.5" aria-hidden="true" />
          Expiring soon
        </Badge>

        <ChevronRight
          class="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </CardContent>
  </Card>

  <ProductDetailsDialog
    v-model:open="isDialogOpen"
    :product="product"
  />
</template>
