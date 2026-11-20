<script
  setup
  lang="ts"
>
import { computed, ref, watch } from "vue";
import type { Product } from "@/schemas/product.ts";

import { usePantryStore } from "@/stores/pantry";
import { fromDateInput, toDateInput, getExpirationStatus, } from "@/lib/expiration";
import { expirationNow } from "@/composables/useExpirationClock";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import ConfirmRemoveProductDialog from "@/components/pantry/ConfirmRemoveProductDialog.vue";
import ProductCategoryField from "./ProductCategoryField.vue";

const props = defineProps<{
  product: Product;
  open: boolean;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
}>();

const isEditing = ref(false);

const isRemoveOpen = ref(false);


type Form = {
  name: string,
  storage: string,
  quantity: string,
  measurementUnit: string,
  expirationDate: string | undefined,
  categoryId: string
  imageUrl: string | null
}

const form = ref<Form>({
  name: "",
  storage: "",
  quantity: "1",
  measurementUnit: "",
  expirationDate: "",
  categoryId: "",
  imageUrl: ""
});

const expirationDate = computed(() => {
  if (!props.product.expirationDate) return null;

  return new Date(props.product.expirationDate);
});

const expirationStatus = computed(() =>
  getExpirationStatus(
    expirationDate.value,
    expirationNow.value ?? new Date(),
  ),
);

function formatDate(date: Date | null) {
  if (!date) return "No expiration date";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

const pantryStore = usePantryStore();
const categoryName = computed(() =>
  pantryStore.categories.find((category) => category.id === props.product.categoryId)?.name
  ?? props.product.storage,
);
const errorMessage = ref("");

// US19
const newCategoryName = ref("");
const categoryError = ref("");

// US19
function createCategory() {
  categoryError.value = "";

  try {
    const category = pantryStore.addCategory(newCategoryName.value);
    form.value.categoryId = category.id;
    form.value.storage = category.name;
    newCategoryName.value = "";
  } catch (error) {
    categoryError.value =
      error instanceof Error ? error.message : "Unable to create category.";
  }
}

function selectCategory(id: string) {
  form.value.categoryId = id;
  const category = pantryStore.categories.find((category) => category.id === id);
  if (category) form.value.storage = category.name;
}

function startEditing() {
  errorMessage.value = "";
  categoryError.value = ""; // US19
  newCategoryName.value = ""; // US19

  form.value = {
    name: props.product.name,
    storage: categoryName.value,
    quantity: props.product.quantity,
    measurementUnit: props.product.measurementUnit,
    expirationDate: toDateInput(props.product.expirationDate),
    categoryId: pantryStore.categories.find((category) => category.id === props.product.categoryId)?.id
      ?? pantryStore.categories.find((category) =>
        category.name.trim().toLowerCase() === props.product.storage.trim().toLowerCase(),
      )?.id ?? "",
    imageUrl: props.product.imageUrl
  };

  isEditing.value = true;
}

function saveChanges() {
  errorMessage.value = "";

  try {
    pantryStore.updateProduct(props.product.id, {
      name: form.value.name,
      storage: form.value.storage,
      quantity: form.value.quantity,
      measurementUnit: form.value.measurementUnit,
      expirationDate: fromDateInput(form.value.expirationDate ?? ""),
      categoryId: form.value.categoryId || undefined,
      imageUrl: form.value.imageUrl || null,
    });

    isEditing.value = false;
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Unable to save product.";
  }
}

function cancelEditing() {
  errorMessage.value = "";
  isEditing.value = false;
}

function closeDialog() {
  isEditing.value = false;
  emit("update:open", false);
}

function requestRemove() {
  emit("update:open", false);
  isRemoveOpen.value = true;
}

watch(
  () => props.open,
  (open) => {
    if (!open) isEditing.value = false;
  },
);
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent data-testid="product-details-dialog"
      class="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
      <template v-if="!isEditing">
        <DialogHeader>
          <div class="flex items-center justify-between gap-3">
            <DialogTitle class="text-xl" data-testid="product-details-name">
              {{ product.name }}
            </DialogTitle>

            <Badge variant="secondary" class="capitalize">
              {{ categoryName }}
            </Badge>
          </div>

          <DialogDescription>
            Product details and expiration information.
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-2">
          <div>
            <p class="text-sm text-muted-foreground">Quantity</p>
            <p class="mt-1 font-medium">
              {{ product.quantity }} {{ product.measurementUnit }}
            </p>
          </div>

          <Separator />

          <div>
            <p class="text-sm text-muted-foreground">Storage category</p>
            <p class="mt-1 font-medium capitalize">
              {{ categoryName }}
            </p>
          </div>

          <Separator />

          <div>
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm text-muted-foreground">Expiration date</p>

              <Badge v-if="expirationStatus === 'expired'" variant="destructive" data-testid="product-details-expired">
                Expired
              </Badge>

              <Badge v-else-if="expirationStatus === 'expiring-soon'" variant="secondary"
                data-testid="product-details-expiring-soon">
                Expiring soon
              </Badge>
            </div>

            <p class="mt-1 font-medium" data-testid="product-details-expiration-date">
              {{ formatDate(expirationDate) }}
            </p>
          </div>
        </div>

        <DialogFooter class="flex-row justify-end gap-2">
          <Button variant="outline" @click="closeDialog">
            Close
          </Button>

          <Button variant="destructive" data-testid="remove-product" @click="requestRemove">
            Remove
          </Button>

          <Button data-testid="edit-product-button" @click="startEditing">
            Edit product
          </Button>
        </DialogFooter>
      </template>

      <template v-else>
        <DialogHeader>
          <DialogTitle>Edit product</DialogTitle>
          <DialogDescription>
            Update the information for {{ product.name }}.
          </DialogDescription>
        </DialogHeader>

        <form data-testid="edit-product-form" class="space-y-4 py-2" @submit.prevent="saveChanges">
          <div class="space-y-2">
            <Label for="product-name">Product name</Label>
            <Input id="product-name" data-testid="product-name-input" v-model="form.name" placeholder="Product name" />
          </div>

          <ProductCategoryField :model-value="form.categoryId" v-model:new-category-name="newCategoryName"
            :error="categoryError" :legacy-storage="!form.categoryId ? form.storage : undefined"
            @update:model-value="selectCategory" @create="createCategory" />

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-2">
              <Label for="product-quantity">Quantity</Label>
              <Input id="product-quantity" data-testid="product-quantity-input" v-model="form.quantity" type="text"
                inputmode="decimal" placeholder="e.g. 0.5" />
            </div>

            <div class="space-y-2">
              <Label for="product-unit">Measurement unit</Label>
              <Input id="product-unit" data-testid="product-unit-input" v-model="form.measurementUnit"
                placeholder="e.g. kg, units" />
            </div>
          </div>

          <div class="space-y-2">
            <Label for="product-expiration">Expiration date</Label>
            <Input id="product-expiration" v-model="form.expirationDate" type="date" />
          </div>

          <p v-if="errorMessage" role="alert" data-testid="product-form-error" class="text-sm text-destructive">
            {{ errorMessage }}
          </p>

          <Separator />

          <DialogFooter class="flex-row justify-end gap-2">
            <Button data-testid="cancel-edit-button" type="button" variant="outline" @click="cancelEditing">
              Cancel
            </Button>

            <Button data-testid="save-product-button" type="submit">
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </template>
    </DialogContent>
  </Dialog>
  <ConfirmRemoveProductDialog v-model:open="isRemoveOpen" :product="product" />
</template>
