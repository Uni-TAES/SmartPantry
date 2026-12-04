<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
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

import { Check, CheckCircle2, Pencil, Plus, ShoppingCart, Trash2 } from "lucide-vue-next";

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

const itemsLeft = computed(() => store.items.length - store.checkedItems.length);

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
  <main class="container mx-auto w-full max-w-5xl px-4 pt-6 pb-10 sm:px-6 sm:pt-10" data-testid="shopping-list-page">
    <div class="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
      <div>
        <p class="eyebrow">Next shop</p>

        <h1 class="display-title mt-2" data-testid="shopping-list-title">
          Shopping list
        </h1>

        <p class="mt-2 text-sm text-muted-foreground sm:text-base">
          <template v-if="store.items.length">
            {{ itemsLeft }} {{ itemsLeft === 1 ? "item" : "items" }} left to pick up.
          </template>
          <template v-else>
            Groceries your household still needs to buy.
          </template>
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
          <Plus class="size-4" />
          Add item
        </Button>
      </div>
    </div>

    <Alert v-if="showSuccess" class="mb-6 border-primary/30 bg-accent text-accent-foreground" data-testid="shopping-list-success">
      <CheckCircle2 class="size-4" />
      <AlertDescription class="text-accent-foreground">{{ successMessage }}</AlertDescription>
    </Alert>
    <Alert v-if="transferredCount" class="mb-6 border-primary/30 bg-accent text-accent-foreground" data-testid="shopping-list-transfer-success">
      <CheckCircle2 class="size-4" />
      <AlertDescription class="text-accent-foreground">
        {{ transferredCount }} {{ transferredCount === 1 ? "item" : "items" }} moved to your pantry.
      </AlertDescription>
    </Alert>

    <ul v-if="store.items.length" class="grid gap-3 sm:grid-cols-2" data-testid="shopping-list-items">
      <li v-for="item in store.items" :key="item.id"
        class="flex min-h-18 items-center justify-between gap-2 rounded-2xl border bg-card py-2 pr-2 pl-3 shadow-[0_1px_2px_oklch(0.3_0.03_85/0.06)] transition-colors"
        :class="{ 'bg-card/60': item.checked }" data-testid="shopping-list-item"
        :data-purchased="String(item.checked)">
        <div class="flex min-w-0 items-center gap-2">
          <label class="relative flex size-11 shrink-0 cursor-pointer items-center justify-center">
            <input type="checkbox"
              class="peer size-6 cursor-pointer appearance-none rounded-full border-2 border-input bg-card transition-colors checked:border-primary checked:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              :checked="item.checked" :aria-label="`Mark ${item.name} as purchased`"
              data-testid="shopping-list-item-checkbox" @change="store.toggleChecked(item.id)" />

            <Check
              class="pointer-events-none absolute size-4 text-primary-foreground opacity-0 transition-opacity peer-checked:opacity-100"
              aria-hidden="true" />
          </label>

          <div class="min-w-0">
            <p class="truncate font-heading text-base font-bold" :class="{ 'text-muted-foreground line-through': item.checked }"
              data-testid="shopping-list-item-name">{{ item.name }}</p>

            <div class="mt-0.5 flex items-center gap-2">
              <p v-if="quantityLabel(item)" class="truncate text-sm text-muted-foreground"
                data-testid="shopping-list-item-quantity">{{ quantityLabel(item) }}</p>

              <Badge :variant="item.checked ? 'success' : 'outline'" class="font-semibold"
                data-testid="shopping-list-item-status">
                {{ item.checked ? "Purchased" : "To buy" }}
              </Badge>
            </div>
          </div>
        </div>

        <div class="flex shrink-0 items-center">
          <Button type="button" variant="ghost" size="icon" class="text-muted-foreground hover:text-foreground"
            :aria-label="`Edit ${item.name}`" data-testid="shopping-list-item-edit" @click="openEditDialog(item)">
            <Pencil class="size-4.5" aria-hidden="true" />
          </Button>

          <Button type="button" variant="ghost" size="icon" class="text-destructive hover:bg-destructive/10 hover:text-destructive"
            :aria-label="`Remove ${item.name}`" data-testid="shopping-list-item-remove" @click="itemToRemove = item">
            <Trash2 class="size-4.5" aria-hidden="true" />
          </Button>
        </div>
      </li>
    </ul>

    <Card v-else data-testid="shopping-list-empty" class="border-dashed bg-card/60">
      <CardContent class="flex flex-col items-center px-6 py-12 text-center">
        <div class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ShoppingCart class="size-7" />
        </div>

        <h2 class="text-lg font-bold">Your shopping list is empty</h2>

        <p class="mt-1 max-w-sm text-sm text-muted-foreground">
          Add the groceries you need to buy and they will show up here.
        </p>

        <Button class="mt-5" data-testid="shopping-list-add-first" @click="openAddDialog">
          <Plus class="size-4" />
          Add your first item
        </Button>
      </CardContent>
    </Card>

    <ShoppingItemFormDialog v-model:open="isDialogOpen" :item="selectedItem" @success="handleSuccess" />
    <TransferPurchasedDialog v-model:open="isTransferOpen" @success="handleTransferred" />

    <Dialog :open="!!itemToRemove" @update:open="(open) => { if (!open) itemToRemove = null }">
      <DialogContent class="sm:max-w-md" data-testid="shopping-list-remove-dialog">
        <DialogHeader>
          <DialogTitle>Remove item</DialogTitle>

          <DialogDescription>
            Are you sure you want to remove
            <strong>{{ itemToRemove?.name }}</strong> from your shopping list?
          </DialogDescription>
        </DialogHeader>

        <DialogFooter class="gap-2">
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