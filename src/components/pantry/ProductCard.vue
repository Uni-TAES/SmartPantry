<script
  setup
  lang="ts"
>
import { ref } from "vue";
import type { Product } from "@/schemas/product.ts";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import {
  Package,
  CalendarDays,
  MapPin,
  AlertTriangle,
  Clock3,
  ChevronRight,
} from "lucide-vue-next";

import ProductDetailsDialog from "./ProductDetailsDialog.vue";

defineProps<{
  product: Product;
}>();

const isDialogOpen = ref(false);

function formatDate(date: Date | null) {
  if (!date) return "No expiration date";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

const imageFailed = ref(false);

function getExpirationStatus(date: Date | null) {
  if (!date) return "none";

  const expirationDate = new Date(date);
  expirationDate.setHours(23, 59, 59, 999);

  const now = new Date();

  if (expirationDate < now) return "expired";

  const daysUntilExpiration = Math.ceil(
    (expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (daysUntilExpiration <= 7) return "soon";

  return "normal";
}

function openDialog() {
  isDialogOpen.value = true;
}
</script>

<template>
  <Card role="button" tabindex="0" data-testid="pantry-product" :aria-label="`View details for ${product.name}`"
    class="group cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    @click="openDialog" @keydown.enter="openDialog" @keydown.space.prevent="openDialog">
    <CardContent class="p-4 sm:p-5">
      <!-- Product information -->
      <div class="flex items-start gap-3">
        <div class="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
          <img v-if="product.imageUrl && !imageFailed" :src="product.imageUrl" :alt="product.name"
            class="size-full object-contain" @error="imageFailed = true" />

          <Package v-else class="size-8 text-muted-foreground" />
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-2">
            <h3 data-testid="pantry-product-name" class="truncate font-semibold leading-5">
              {{ product.name }}
            </h3>

            <ChevronRight
              class="size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
          </div>

          <p class="mt-1 text-sm text-muted-foreground">
            {{ product.quantity }} {{ product.measurementUnit }}
          </p>
        </div>
      </div>

      <!-- Storage location -->
      <div class="mt-4 flex items-center gap-2">
        <MapPin class="size-3.5 text-muted-foreground" />

        <Badge variant="secondary" class="font-normal capitalize">
          {{ product.storage }}
        </Badge>
      </div>

      <!-- Expiration information -->
      <div class="mt-4 flex items-center justify-between gap-2 border-t pt-3">
        <div class="flex min-w-0 items-center gap-2 text-sm">
          <CalendarDays class="size-4 shrink-0 text-muted-foreground" />

          <span class="truncate text-muted-foreground">
            {{ formatDate(product.expirationDate) }}
          </span>
        </div>

        <Badge v-if="getExpirationStatus(product.expirationDate) === 'expired'" variant="destructive"
          class="shrink-0 gap-1">
          <AlertTriangle class="size-3" />
          Expired
        </Badge>

        <Badge v-else-if="getExpirationStatus(product.expirationDate) === 'soon'" variant="outline"
          class="shrink-0 gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400">
          <Clock3 class="size-3" />
          Expiring soon
        </Badge>
      </div>
    </CardContent>
  </Card>

  <ProductDetailsDialog v-model:open="isDialogOpen" :product="product" />
</template>
