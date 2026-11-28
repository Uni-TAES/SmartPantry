<script
  setup
  lang="ts"
>
import { watch } from "vue";

import {
  useProductForm,
  type ProductFormValues,
} from "@/composables/useProductForm";

import ProductCategoryField from "./ProductCategoryField.vue";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  PackagePlus,
  CalendarDays,
  Scale,
  Package,
} from "lucide-vue-next";

const props = defineProps<{
  open: boolean;
  initialValues?: Partial<ProductFormValues>;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  success: [];
}>();

const {
  form,
  errors,
  isValid,
  isSubmitting,
  reset,
  submit,
  newCategoryName,
  categoryError,
  createCategory,
  selectCategory,
} = useProductForm();

function applyInitialValues() {
  if (!props.initialValues) return;

  Object.assign(form, props.initialValues);
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      reset();
      return;
    }

    reset();
    applyInitialValues();
  },
  { immediate: true },
);

watch(
  () => props.initialValues,
  () => {
    if (props.open) {
      applyInitialValues();
    }
  },
  { deep: true },
);

function close() {
  emit("update:open", false);
}

function handleSubmit() {
  if (!submit()) return;

  emit("success");
  close();
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg gap-0 overflow-y-auto p-0 sm:max-w-lg">
      <DialogHeader class="border-b px-6 py-5">
        <div class="flex items-center gap-3">
          <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <PackagePlus class="size-5" />
          </div>

          <div class="min-w-0">
            <DialogTitle class="text-lg">
              Add Product
            </DialogTitle>

            <DialogDescription class="mt-1">
              Add a new product to your household pantry.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form @submit.prevent="handleSubmit" class="space-y-5 p-6">
        <!-- Product name -->
        <div class="space-y-2">
          <Label for="product-name">Product name</Label>

          <Input id="product-name" v-model="form.name" placeholder="e.g. Milk" :aria-invalid="!!errors.name" required
            data-testid="product-name" />

          <p v-if="errors.name" class="text-xs text-destructive">
            {{ errors.name }}
          </p>
        </div>

        <ProductCategoryField :model-value="form.categoryId" v-model:new-category-name="newCategoryName"
          :error="categoryError" @update:model-value="selectCategory" @create="createCategory" />

        <!-- Quantity and unit -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="space-y-2">
            <Label for="product-quantity">Quantity</Label>

            <div class="relative">
              <Package class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input id="product-quantity" v-model="form.quantity" data-testid="add-product-quantity" type="text"
                inputmode="decimal" class="pl-9" placeholder="e.g. 0.5" :aria-invalid="!!errors.quantity"
                :aria-describedby="errors.quantity ? 'product-quantity-error' : undefined
                  " required />
            </div>

            <p v-if="errors.quantity" id="product-quantity-error" data-testid="add-product-quantity-error" role="alert"
              class="text-xs text-destructive">
              {{ errors.quantity }}
            </p>
          </div>

          <div class="space-y-2">
            <Label for="product-unit">Measurement unit</Label>

            <div class="relative">
              <Scale class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input id="product-unit" v-model="form.measurementUnit" class="pl-9" placeholder="e.g. liters"
                :aria-invalid="!!errors.measurementUnit" required />
            </div>

            <p v-if="errors.measurementUnit" class="text-xs text-destructive">
              {{ errors.measurementUnit }}
            </p>
          </div>
        </div>

        <!-- Expiration date -->
        <div class="space-y-2">
          <Label for="product-expiration">
            Expiration date
            <span class="font-normal text-muted-foreground">(Optional)</span>
          </Label>

          <div class="relative">
            <CalendarDays class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input id="product-expiration" v-model="form.expirationDate" type="date" class="pl-9" />
          </div>
        </div>

        <DialogFooter class="flex-col-reverse gap-2 sm:flex-row sm:gap-2">
          <Button type="button" variant="outline" class="w-full sm:w-auto" @click="close">
            Cancel
          </Button>

          <Button type="submit" class="w-full sm:w-auto" data-testid="add-product-save"
            :disabled="!isValid || isSubmitting">
            <PackagePlus class="mr-2 size-4" />
            Add Product
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
