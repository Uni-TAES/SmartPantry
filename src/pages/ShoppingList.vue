<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { useShoppingListStore } from "@/stores/shoppingList";
import type { ShoppingItem } from "@/stores/shoppingList";

import ShoppingItemFormDialog from "@/components/shopping-list/ShoppingItemFormDialog.vue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { CheckCircle2, Plus, ShoppingCart, Trash2 } from "lucide-vue-next";

const store = useShoppingListStore();

const isDialogOpen = ref(false);
const showSuccess = ref(false);
const itemToRemove = ref<ShoppingItem | null>(null);

let successTimeout: ReturnType<typeof setTimeout> | undefined;

function handleSuccess() {
  showSuccess.value = true;

  if (successTimeout !== undefined) clearTimeout(successTimeout);

  successTimeout = setTimeout(() => {
    showSuccess.value = false;
  }, 3000);
}

onUnmounted(() => {
  if (successTimeout !== undefined) clearTimeout(successTimeout);
});

function quantityLabel(item: ShoppingItem) {
  return [item.quantity ?? "", item.unit].join(" ").trim();
}

function confirmRemove() {
  if (!itemToRemove.value) return;

  store.removeItem(itemToRemove.value.id);
  itemToRemove.value = null;
}
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10" data-testid="shopping-list-page">
    <div class="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-2xl font-bold tracking-tight sm:text-3xl" data-testid="shopping-list-title">
          Shopping list
        </h1>

        <p class="mt-1 text-sm text-muted-foreground sm:text-base">
          Groceries your household still needs to buy.
        </p>
      </div>

      <Button v-if="store.items.length" class="w-full sm:w-auto" data-testid="shopping-list-add" @click="isDialogOpen = true">
        <Plus class="mr-2 size-4" />
        Add item
      </Button>
    </div>

    <Alert v-if="showSuccess" class="mb-6 border-green-500/50 text-green-700" data-testid="shopping-list-success">
      <CheckCircle2 class="size-4" />
      <AlertDescription>Item added to your shopping list.</AlertDescription>
    </Alert>

    <ul v-if="store.items.length" class="space-y-3" data-testid="shopping-list-items">
      <li v-for="item in store.items" :key="item.id"
        class="flex items-center justify-between gap-3 rounded-lg border p-4" data-testid="shopping-list-item">
        <div class="min-w-0">
          <p class="truncate font-medium" data-testid="shopping-list-item-name">{{ item.name }}</p>

          <p v-if="quantityLabel(item)" class="mt-1 text-sm text-muted-foreground"
            data-testid="shopping-list-item-quantity">{{ quantityLabel(item) }}</p>
        </div>

        <div class="flex items-center gap-2">
          <Badge :variant="item.checked ? 'secondary' : 'outline'" data-testid="shopping-list-item-status">
            {{ item.checked ? "Purchased" : "To buy" }}
          </Badge>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            :aria-label="`Remove ${item.name}`"
            data-testid="shopping-list-item-remove"
            @click="itemToRemove = item"
          >
            <Trash2 class="size-4" />
          </Button>
        </div>
      </li>
    </ul>

    <Card v-else data-testid="shopping-list-empty">
      <CardContent class="flex flex-col items-center px-6 py-12 text-center">
        <div class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
          <ShoppingCart class="size-7 text-muted-foreground" />
        </div>

        <h2 class="text-lg font-semibold">Your shopping list is empty</h2>

        <p class="mt-1 max-w-sm text-sm text-muted-foreground">
          Add the groceries you need to buy and they will show up here.
        </p>

        <Button class="mt-5" data-testid="shopping-list-add-first" @click="isDialogOpen = true">
          <Plus class="mr-2 size-4" />
          Add your first item
        </Button>
      </CardContent>
    </Card>

    <ShoppingItemFormDialog v-model:open="isDialogOpen" @success="handleSuccess" />

    <Dialog :open="!!itemToRemove" @update:open="(open) => { if (!open) itemToRemove = null }">
      <DialogContent class="w-[calc(100%-2rem)] max-w-md" data-testid="shopping-list-remove-dialog">
        <DialogHeader>
          <DialogTitle>Remove item</DialogTitle>

          <DialogDescription>
            Are you sure you want to remove
            <strong>{{ itemToRemove?.name }}</strong> from your shopping list?
          </DialogDescription>
        </DialogHeader>

        <DialogFooter class="flex-row justify-end gap-2">
          <Button type="button" variant="outline" data-testid="shopping-list-remove-cancel"
            @click="itemToRemove = null">
            Cancel
          </Button>

          <Button type="button" variant="destructive" data-testid="shopping-list-remove-confirm"
            @click="confirmRemove">
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </main>
</template>