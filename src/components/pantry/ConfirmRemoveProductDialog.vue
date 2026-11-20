<script
  setup
  lang="ts"
>
import { nextTick } from "vue";
import { usePantryStore } from "@/stores/pantry";
import type { Product } from "@/schemas/product.ts";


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
    <AlertDialogContent data-testid="remove-confirm-dialog">
      <AlertDialogHeader>
        <AlertDialogTitle>Remove product</AlertDialogTitle>

        <AlertDialogDescription>
          Are you sure you want to remove
          <strong data-testid="remove-confirm-product">{{ product.name }}</strong> from your pantry?
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <AlertDialogCancel data-testid="remove-confirm-cancel">Cancel</AlertDialogCancel>
        <AlertDialogAction data-testid="remove-confirm-confirm" @click="confirmRemove">Confirm</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>