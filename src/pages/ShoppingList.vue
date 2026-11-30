<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { useShoppingListStore } from "@/stores/shoppingList";
import type { ShoppingItem } from "@/stores/shoppingList";
import TransferPurchasedDialog from "@/components/shopping-list/TransferPurchasedDialog.vue";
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

import { CheckCircle2, Pencil, Plus, ShoppingCart, Trash2 } from "lucide-vue-next";

const store = useShoppingListStore();

const isDialogOpen = ref(false);
const showSuccess = ref(false);
const isTransferOpen = ref(false);
const transferredCount = ref(0);

const selectedItem = ref<ShoppingItem | null>(null);
const successMessage = ref("");
const itemToRemove = ref<ShoppingItem | null>(null);

function openAddDialog() {
  selectedItem.value = null;
  isDialogOpen.value = true;
}

function openEditDialog(item: ShoppingItem) {
  selectedItem.value = item;
  isDialogOpen.value = true;
}

let successTimeout: ReturnType<typeof setTimeout> | undefined;
let transferTimeout: ReturnType<typeof setTimeout> | undefined;

function handleSuccess() {
  successMessage.value = selectedItem.value
    ? "Shopping list item updated."
    : "Item added to your shopping list.";

  showSuccess.value = true;

  if (successTimeout !== undefined) clearTimeout(successTimeout);

  successTimeout = setTimeout(() => {
    showSuccess.value = false;
  }, 3000);
}

function handleTransferred(count: number) {
  transferredCount.value = count;

  if (transferTimeout !== undefined) clearTimeout(transferTimeout);

  transferTimeout = setTimeout(() => {
    transferredCount.value = 0;
  }, 3000);
}

onUnmounted(() => {
  if (successTimeout !== undefined) clearTimeout(successTimeout);
  if (transferTimeout !== undefined) clearTimeout(transferTimeout);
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

      <div v-if="store.items.length" class="flex flex-col gap-2 sm:flex-row">
        <Button
          v-if="store.checkedItems.length"
          variant="outline"
          class="w-full sm:w-auto"
          data-testid="shopping-list-transfer"
          @click="isTransferOpen = true"
        >
          Transfer to pantry
        </Button>

        <Button class="w-full sm:w-auto" data-testid="shopping-list-add" @click="openAddDialog">
          <Plus class="mr-2 size-4" />
          Add item
        </Button>
      </div>
    </div>

    <Alert v-if="showSuccess" class="mb-6 border-green-500/50 text-green-700" data-testid="shopping-list-success">
      <CheckCircle2 class="size-4" />
      <AlertDescription>{{ successMessage }}</AlertDescription>
    </Alert>
    <Alert v-if="transferredCount" class="mb-6 border-green-500/50 text-green-700" data-testid="shopping-list-transfer-success">
      <CheckCircle2 class="size-4" />
      <AlertDescription>
        {{ transferredCount }} {{ transferredCount === 1 ? "item" : "items" }} moved to your pantry.
      </AlertDescription>
    </Alert>

    <ul v-if="store.items.length" class="space-y-3" data-testid="shopping-list-items">
      <li v-for="item in store.items" :key="item.id"
        class="flex items-center justify-between gap-3 rounded-lg border p-4" data-testid="shopping-list-item"
        :data-purchased="String(item.checked)">
        <div class="flex min-w-0 items-center gap-3">
          <input type="checkbox" class="size-4 shrink-0 cursor-pointer accent-primary" :checked="item.checked"
            :aria-label="`Mark ${item.name} as purchased`" data-testid="shopping-list-item-checkbox"
            @change="store.toggleChecked(item.id)" />

          <div class="min-w-0">
            <p class="truncate font-medium" :class="{ 'text-muted-foreground line-through': item.checked }"
              data-testid="shopping-list-item-name">{{ item.name }}</p>

            <p v-if="quantityLabel(item)" class="mt-1 text-sm text-muted-foreground"
              data-testid="shopping-list-item-quantity">{{ quantityLabel(item) }}</p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <Badge :variant="item.checked ? 'secondary' : 'outline'" data-testid="shopping-list-item-status">
            {{ item.checked ? "Purchased" : "To buy" }}
          </Badge>

          <Button type="button" variant="outline" size="icon" :aria-label="`Edit ${item.name}`"
            data-testid="shopping-list-item-edit" @click="openEditDialog(item)">
            <Pencil class="size-4" aria-hidden="true" />
          </Button>

          <Button type="button" variant="ghost" size="icon" :aria-label="`Remove ${item.name}`"
            data-testid="shopping-list-item-remove" @click="itemToRemove = item">
            <Trash2 class="size-4" aria-hidden="true" />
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

        <Button class="mt-5" data-testid="shopping-list-add-first" @click="openAddDialog">
          <Plus class="mr-2 size-4" />
          Add your first item
        </Button>
      </CardContent>
    </Card>

    <ShoppingItemFormDialog v-model:open="isDialogOpen" :item="selectedItem" @success="handleSuccess" />
    <TransferPurchasedDialog v-model:open="isTransferOpen" @success="handleTransferred" />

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