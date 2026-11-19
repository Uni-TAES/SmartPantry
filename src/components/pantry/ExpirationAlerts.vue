<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { usePantryStore } from "@/stores/pantry";
import { getExpirationAlerts } from "@/utils/expiration";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const pantryStore = usePantryStore();

const now = ref(new Date());
let timer: ReturnType<typeof setInterval> | undefined;

function refreshNow() {
  now.value = new Date();
}

onMounted(() => {
  refreshNow();
  document.addEventListener("visibilitychange", refreshNow);
  window.addEventListener("focus", refreshNow);
  timer = setInterval(refreshNow, 60_000);
});

onUnmounted(() => {
  document.removeEventListener("visibilitychange", refreshNow);
  window.removeEventListener("focus", refreshNow);

  if (timer !== undefined) clearInterval(timer);
});

const alerts = computed(() =>
  getExpirationAlerts(pantryStore.products, now.value),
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
        Products that expire within the next 48 hours.
      </CardDescription>
    </CardHeader>

    <CardContent class="space-y-6">
      <div data-testid="expiration-alerts-soon">
        <p
          v-if="alerts.expiringSoon.length === 0"
          class="text-sm text-muted-foreground"
          data-testid="expiration-alerts-empty"
        >
          No products are close to their expiration date.
        </p>

        <ul v-else class="space-y-2">
          <li
            v-for="product in alerts.expiringSoon"
            :key="product.id"
            class="flex items-center justify-between gap-3 rounded-lg border p-3"
            data-testid="expiration-alert-item"
          >
            <span class="min-w-0 truncate font-medium" data-testid="expiration-alert-name">
              {{ product.name }}
            </span>

            <Badge variant="secondary" data-testid="expiration-alert-date">
              {{ formatDate(product.expirationDate) }}
            </Badge>
          </li>
        </ul>
      </div>

      <div v-if="alerts.expired.length > 0" data-testid="expiration-alerts-expired">
        <h3 class="mb-2 text-sm font-semibold">Expired</h3>

        <ul class="space-y-2">
          <li
            v-for="product in alerts.expired"
            :key="product.id"
            class="flex items-center justify-between gap-3 rounded-lg border p-3"
            data-testid="expiration-expired-item"
          >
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