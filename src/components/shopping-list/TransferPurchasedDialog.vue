<script setup lang="ts">
import { ref, watch } from "vue";
import { useShoppingListStore } from "@/stores/shoppingList";
import type { TransferDraft, TransferErrors } from "@/stores/shoppingList";
import { usePantryStore } from "@/stores/pantry";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";


const props = defineProps<{ open: boolean }>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  success: [count: number];
}>();

const shoppingList = useShoppingListStore();
const pantry = usePantryStore();

const drafts = ref<TransferDraft[]>([]);
const names = ref<Record<string, string>>({});
const errors = ref<TransferErrors>({});
const message = ref("");

function reset() {
  const items = shoppingList.checkedItems;

  drafts.value = items.map((item) => ({
    itemId: item.id,
    categoryId: "",
    quantity: item.quantity === null ? "" : String(item.quantity),
    unit: item.unit,
    expirationDate: "",
  }));
  names.value = Object.fromEntries(items.map((item) => [item.id, item.name]));
  errors.value = {};
  message.value = "";
}

watch(
  () => props.open,
  (open) => {
    if (open) reset();
  },
  { immediate: true },
);

function cancel() {
  emit("update:open", false);
}

function confirm() {
  const result = shoppingList.transferChecked(drafts.value);

  if (!result.ok) {
    errors.value = result.errors;
    message.value = result.message ?? "Fix the highlighted items before confirming.";
    return;
  }

  emit("success", result.transferred);
  emit("update:open", false);
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent
      class="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto"
      data-testid="transfer-dialog"
    >
      <DialogHeader>
        <DialogTitle>Transfer to pantry</DialogTitle>
        <DialogDescription>
          Review the purchased items and choose where to store them.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4 py-2" novalidate @submit.prevent="confirm">
        <ul class="space-y-4" data-testid="transfer-items">
          <li
            v-for="draft in drafts"
            :key="draft.itemId"
            class="space-y-3 rounded-lg border p-4"
            :class="{ 'border-destructive': errors[draft.itemId] }"
            data-testid="transfer-row"
          >
            <p class="font-medium" data-testid="transfer-item-name">{{ names[draft.itemId] }}</p>

            <div class="grid gap-3 sm:grid-cols-2">
              <div class="space-y-1 sm:col-span-2">
                <Label :for="`transfer-category-${draft.itemId}`">Category</Label>
                <select
                  :id="`transfer-category-${draft.itemId}`"
                  v-model="draft.categoryId"
                  :aria-invalid="!!errors[draft.itemId]?.categoryId"
                  class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20"
                  data-testid="transfer-item-category"
                >
                  <option value="">Select a category</option>
                  <option
                    v-for="category in pantry.categories"
                    :key="category.id"
                    :value="category.id"
                  >
                    {{ category.name }}
                  </option>
                </select>
              </div>

              <div class="space-y-1">
                <Label :for="`transfer-quantity-${draft.itemId}`">Quantity</Label>
                <Input
                  :id="`transfer-quantity-${draft.itemId}`"
                  v-model="draft.quantity"
                  :aria-invalid="!!errors[draft.itemId]?.quantity"
                  inputmode="decimal"
                  placeholder="e.g. 2"
                  data-testid="transfer-item-quantity"
                />
              </div>

              <div class="space-y-1">
                <Label :for="`transfer-unit-${draft.itemId}`">Unit</Label>
                <Input
                  :id="`transfer-unit-${draft.itemId}`"
                  v-model="draft.unit"
                  :aria-invalid="!!errors[draft.itemId]?.unit"
                  placeholder="e.g. liters"
                  data-testid="transfer-item-unit"
                />
              </div>

              <div class="space-y-1 sm:col-span-2">
                <Label :for="`transfer-expiration-${draft.itemId}`">Expiration date (optional)</Label>
                <Input
                  :id="`transfer-expiration-${draft.itemId}`"
                  v-model="draft.expirationDate"
                  type="date"
                  data-testid="transfer-item-expiration"
                />
              </div>
            </div>

            <ul v-if="errors[draft.itemId]" class="space-y-1" data-testid="transfer-item-errors">
              <li
                v-for="(text, field) in errors[draft.itemId]"
                :key="field"
                role="alert"
                class="text-xs text-destructive"
                data-testid="transfer-item-error"
              >
                {{ text }}
              </li>
            </ul>
          </li>
        </ul>

        <p v-if="message" role="alert" class="text-sm text-destructive" data-testid="transfer-error">
          {{ message }}
        </p>

        <DialogFooter class="flex-row justify-end gap-2">
          <Button type="button" variant="outline" data-testid="transfer-cancel" @click="cancel">
            Cancel
          </Button>

          <Button type="submit" data-testid="transfer-confirm">Confirm transfer</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>