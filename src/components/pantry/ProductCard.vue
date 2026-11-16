<script setup lang="ts">
import { ref } from "vue";
import type { Product } from "@/stores/pantry";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import { Package, CalendarDays } from "lucide-vue-next";
import ProductDetailsDialog from "./ProductDetailsDialog.vue";
import { getExpirationStatus } from "@/lib/expiration";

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

        <Badge variant="secondary" class="shrink-0 capitalize">
          {{ product.storage }}
        </Badge>
      </div>

      <Separator class="my-4" />

      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays class="size-4 shrink-0" />
          <span data-testid="product-expiration-date">
            {{ formatDate(product.expirationDate) }}
          </span>
        </div>

        <Badge v-if="getExpirationStatus(product.expirationDate) === 'expired'" variant="destructive"
          data-testid="product-expired">
          Expired
        </Badge>

        <Badge v-else-if="getExpirationStatus(product.expirationDate) === 'expiring-soon'" variant="secondary"
          data-testid="product-expiring-soon">
          Expiring soon
        </Badge>
      </div>
    </CardContent>
  </Card>

  <ProductDetailsDialog v-model:open="isDialogOpen" :product="product" />
</template>
