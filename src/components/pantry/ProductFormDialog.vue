<script setup lang="ts">
import { watch } from "vue";
import { useProductForm } from "@/composables/useProductForm";
import { usePantryStore } from "@/stores/pantry";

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
  MapPin,
  Scale,
  Package,
  Tag,
  Plus,
} from "lucide-vue-next";

const props = defineProps<{
  open: boolean;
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
  newCategoryName,
  categoryError,
  createCategory,
  reset,
  submit,
} = useProductForm();

const pantryStore = usePantryStore();

watch(
  () => props.open,
  (open) => {
    if (!open) reset();
  },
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
    <DialogContent
      class="w-[calc(100%-2rem)] max-w-lg gap-0 overflow-y-auto p-0 sm:max-w-lg"
    >
      <DialogHeader class="border-b px-6 py-5">
        <div class="flex items-center gap-3">
          <div
            class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
          >
            <PackagePlus class="size-5" />
          </div>

          <div class="min-w-0">
            <DialogTitle class="text-lg"> Add Product </DialogTitle>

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

          <Input
            id="product-name"
            v-model="form.name"
            placeholder="e.g. Milk"
            :aria-invalid="!!errors.name"
            required
          />

          <p v-if="errors.name" class="text-xs text-destructive">
            {{ errors.name }}
          </p>
        </div>

        <!-- Storage -->
        <div class="space-y-2">
          <Label for="product-storage">Storage location</Label>

          <div class="relative">
            <MapPin
              class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="product-storage"
              v-model="form.storage"
              class="pl-9"
              placeholder="e.g. Fridge, Freezer, Pantry"
              :aria-invalid="!!errors.storage"
              required
            />
          </div>

          <p v-if="errors.storage" class="text-xs text-destructive">
            {{ errors.storage }}
          </p>
        </div>

        <!-- Category (US19) -->
        <div class="space-y-2">
          <Label for="product-category">
            Category
            <span class="font-normal text-muted-foreground">(Optional)</span>
          </Label>

          <div class="relative">
            <Tag
              class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />

            <select
              id="product-category"
              data-testid="product-category-select"
              v-model="form.categoryId"
              class="h-9 w-full rounded-md border border-input bg-transparent pl-9 pr-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="">No category</option>
              <option
                v-for="category in pantryStore.categories"
                :key="category.id"
                :value="category.id"
              >
                {{ category.name }}
              </option>
            </select>
          </div>

          <div class="flex gap-2">
            <Input
              id="new-category-name"
              data-testid="new-category-input"
              v-model="newCategoryName"
              placeholder="New category, e.g. Snacks"
              :aria-invalid="!!categoryError"
              @keydown.enter.prevent="createCategory"
            />

            <Button
              type="button"
              variant="outline"
              data-testid="add-category-button"
              @click="createCategory"
            >
              <Plus class="mr-1 size-4" />
              Create
            </Button>
          </div>

          <p
            v-if="categoryError"
            role="alert"
            data-testid="category-error"
            class="text-xs text-destructive"
          >
            {{ categoryError }}
          </p>
        </div>

        <!-- Quantity and unit -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="space-y-2">
            <Label for="product-quantity">Quantity</Label>

            <div class="relative">
              <Package
                class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />

              <Input
                id="product-quantity"
                v-model="form.quantity"
                class="pl-9"
                placeholder="e.g. 2"
                :aria-invalid="!!errors.quantity"
                required
              />
            </div>

            <p v-if="errors.quantity" class="text-xs text-destructive">
              {{ errors.quantity }}
            </p>
          </div>

          <div class="space-y-2">
            <Label for="product-unit">Measurement unit</Label>

            <div class="relative">
              <Scale
                class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />

              <Input
                id="product-unit"
                v-model="form.measurementUnit"
                class="pl-9"
                placeholder="e.g. liters"
                :aria-invalid="!!errors.measurementUnit"
                required
              />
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
            <CalendarDays
              class="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="product-expiration"
              v-model="form.expirationDate"
              type="date"
              class="pl-9"
            />
          </div>
        </div>

        <DialogFooter class="flex-col-reverse gap-2 sm:flex-row sm:gap-2">
          <Button
            type="button"
            variant="outline"
            class="w-full sm:w-auto"
            @click="close"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            class="w-full sm:w-auto"
            :disabled="!isValid || isSubmitting"
          >
            <PackagePlus class="mr-2 size-4" />
            Add Product
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>