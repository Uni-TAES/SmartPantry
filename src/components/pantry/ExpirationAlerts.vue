<script setup lang="ts">
import { computed } from "vue";
import { usePantryStore } from "@/stores/pantry";
import { getExpirationAlerts } from "@/utils/expiration";
import { expirationNow } from "@/composables/useExpirationClock";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import { Clock, TriangleAlert } from "lucide-vue-next";

const pantryStore = usePantryStore();

const alerts = computed(() =>
  getExpirationAlerts(
    pantryStore.products,
    expirationNow.value ?? new Date(),
  ),
);

const attentionCount = computed(
  () => alerts.value.expiringSoon.length + alerts.value.expired.length,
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
  <Card role="region" aria-label="Expiration alerts" data-testid="expiration-alerts"
    class="gap-0 border-warning/30 bg-warning-soft py-0 shadow-none">
    <div class="flex items-start gap-3 p-4 sm:p-5">
      <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-warning text-white shadow-sm">
        <TriangleAlert class="size-5" aria-hidden="true" />
      </div>

      <div class="min-w-0">
        <h2 class="text-lg font-extrabold leading-tight">Use these soon</h2>
        <p class="mt-0.5 text-sm text-warning-foreground">
          <template v-if="attentionCount">
            {{ attentionCount }} {{ attentionCount === 1 ? "item needs" : "items need" }} your attention: expiring within
            the next 48 hours or already expired.
          </template>
          <template v-else>
            Products expiring within the next 48 hours or already expired.
          </template>
        </p>
      </div>
    </div>

    <CardContent class="space-y-5 px-4 pb-4 sm:px-5 sm:pb-5">
      <div data-testid="expiration-alerts-soon">
        <h3 class="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-warning-foreground">
          <Clock class="size-4" aria-hidden="true" />
          Expiring soon
        </h3>
        <p v-if="alerts.expiringSoon.length === 0" class="rounded-xl bg-card/70 p-3 text-sm text-muted-foreground"
          data-testid="expiration-alerts-empty">
          No products are close to their expiration date.
        </p>

        <ul v-else class="space-y-2">
          <li v-for="product in alerts.expiringSoon" :key="product.id" data-testid="expiration-alert-item"
            class="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-warning/20 bg-card px-4 py-3 shadow-[0_1px_2px_oklch(0.3_0.03_85/0.06)]">
            <span class="min-w-0 truncate font-semibold" data-testid="expiration-alert-name">
              {{ product.name }}
            </span>

            <Badge variant="outline"
              class="shrink-0 border-transparent bg-warning-soft px-2.5 py-1 font-semibold text-warning-foreground"
              data-testid="expiration-alert-date">
              {{ formatDate(product.expirationDate) }}
            </Badge>
          </li>
        </ul>
      </div>

      <div v-if="alerts.expired.length > 0" data-testid="expiration-alerts-expired">
        <h3 class="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-destructive">
          <TriangleAlert class="size-4" aria-hidden="true" />
          Expired
        </h3>

        <ul class="space-y-2">
          <li v-for="product in alerts.expired" :key="product.id" data-testid="expiration-expired-item"
            class="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-card px-4 py-3 shadow-[0_1px_2px_oklch(0.3_0.03_85/0.06)]">
            <span class="min-w-0 truncate font-semibold" data-testid="expiration-expired-name">
              {{ product.name }}
            </span>

            <Badge variant="outline"
              class="shrink-0 border-transparent bg-destructive/10 px-2.5 py-1 font-semibold text-destructive"
              data-testid="expiration-expired-date">
              {{ formatDate(product.expirationDate) }}
            </Badge>
          </li>
        </ul>
      </div>
    </CardContent>
  </Card>
</template>
