<script setup lang="ts">
import { ref, watch } from "vue";
import { useShoppingListStore } from "@/stores/shoppingList";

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
  success: [];
}>();

const store = useShoppingListStore();

const name = ref("");
const quantity = ref<string | number>("");
const unit = ref("");
const error = ref("");

function reset() {
  name.value = "";
  quantity.value = "";
  unit.value = "";
  error.value = "";
}

watch(
  () => props.open,
  (open) => {
    if (open) reset();
  },
);

function cancel() {
  emit("update:open", false);
}

function submit() {
  error.value = "";

  const quantityText = String(quantity.value ?? "").trim();

  try {
    store.addItem({
      name: name.value,
      quantity: quantityText === "" ? null : Number(quantityText),
      unit: unit.value,
    });
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Unable to add the item.";
    return;
  }

  emit("success");
  emit("update:open", false);
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="w-[calc(100%-2rem)] max-w-md" data-testid="shopping-item-dialog">
      <DialogHeader>
        <DialogTitle>Add item</DialogTitle>
        <DialogDescription>Add a grocery you need to buy.</DialogDescription>
      </DialogHeader>

      <form class="space-y-4 py-2" novalidate @submit.prevent="submit">
        <div class="space-y-2">
          <Label for="shopping-item-name">Name</Label>
          <Input id="shopping-item-name" v-model="name" placeholder="e.g. Milk"
            data-testid="shopping-item-name" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-2">
            <Label for="shopping-item-quantity">Quantity (optional)</Label>
            <Input id="shopping-item-quantity" v-model="quantity" type="number" step="any"
              data-testid="shopping-item-quantity" />
          </div>

          <div class="space-y-2">
            <Label for="shopping-item-unit">Unit (optional)</Label>
            <Input id="shopping-item-unit" v-model="unit" placeholder="e.g. liters"
              data-testid="shopping-item-unit" />
          </div>
        </div>

        <p v-if="error" role="alert" class="text-sm text-destructive" data-testid="shopping-item-error">
          {{ error }}
        </p>

        <DialogFooter class="flex-row justify-end gap-2">
          <Button type="button" variant="outline" data-testid="shopping-item-cancel" @click="cancel">
            Cancel
          </Button>

          <Button type="submit" data-testid="shopping-item-save">
            Add item
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>