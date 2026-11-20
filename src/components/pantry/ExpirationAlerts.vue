<script setup lang="ts">
import { computed } from "vue";
import { usePantryStore } from "@/stores/pantry";
import { getExpirationAlerts } from "@/utils/expiration";
import { expirationNow } from "@/composables/useExpirationClock";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Clock, TriangleAlert } from "lucide-vue-next";

const pantryStore = usePantryStore();



const alerts = computed(() =>
  getExpirationAlerts(
    pantryStore.products,
    expirationNow.value ?? new Date(),
  ),
);

function formatDate(date: Date | null) {
  if (!date) return "";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}
</script>

<template>
  <Card role="region" aria-label="Expiration alerts" data-testid="expiration-alerts">
    <CardHeader>
      <CardTitle>Expiration alerts</CardTitle>
      <CardDescription>
        Products expiring within the next 48 hours or already expired.
      </CardDescription>
    </CardHeader>

    <CardContent class="space-y-6">
      <div data-testid="expiration-alerts-soon">
        <h3 class="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Clock class="size-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
          Expiring soon
        </h3>
        <p v-if="alerts.expiringSoon.length === 0" class="text-sm text-muted-foreground"
          data-testid="expiration-alerts-empty">
          No products are close to their expiration date.
        </p>

        <ul v-else class="space-y-2">
          <li v-for="product in alerts.expiringSoon" :key="product.id" data-testid="expiration-alert-item"
            class="flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50/50 p-3 dark:border-amber-800 dark:bg-amber-950/20">
            <span class="min-w-0 truncate font-medium" data-testid="expiration-alert-name">
              {{ product.name }}
            </span>

            <Badge variant="outline"
              class="shrink-0 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
              data-testid="expiration-alert-date">
              {{ formatDate(product.expirationDate) }}
            </Badge>
          </li>
        </ul>
      </div>

      <div v-if="alerts.expired.length > 0" data-testid="expiration-alerts-expired">
        <h3 class="mb-2 flex items-center gap-2 text-sm font-semibold">
          <TriangleAlert class="size-4 text-destructive" aria-hidden="true" />
          Expired
        </h3>

        <ul class="space-y-2">
          <li v-for="product in alerts.expired" :key="product.id" data-testid="expiration-expired-item"
            class="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
            <span class="min-w-0 truncate font-medium" data-testid="expiration-expired-name">
              {{ product.name }}
            </span>

            <Badge variant="destructive" data-testid="expiration-expired-date">
              {{ formatDate(product.expirationDate) }}
            </Badge>
          </li>
        </ul>
      </div>
    </CardContent>
  </Card>
</template>