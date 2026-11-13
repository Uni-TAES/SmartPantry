<script setup lang="ts">
import { nextTick } from "vue";
import { usePantryStore } from "@/stores/pantry";
import type { Product } from "@/stores/pantry";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const props = defineProps<{
  product: Product;
  open: boolean;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const pantryStore = usePantryStore();

async function confirmRemove() {
  // Close first: removing the product unmounts this component
  emit("update:open", false);
  await nextTick();

  pantryStore.deleteProduct(props.product.id);
}
</script>

<template>
  <AlertDialog :open="open" @update:open="emit('update:open', $event)">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Remove product</AlertDialogTitle>

        <AlertDialogDescription>
          Are you sure you want to remove
          <strong>{{ product.name }}</strong> from your pantry?
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction @click="confirmRemove">Confirm</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>