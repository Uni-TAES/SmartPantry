<script
  setup
  lang="ts"
>
import { ref, watch } from 'vue'

import type { OpenFoodFactsProduct } from '@/services/open-food-facts.service'
import type { BarcodeProductDetails as ProductDetails } from '@/composables/useBarcodeProduct'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const props = defineProps<{
  product: OpenFoodFactsProduct
  error: string | null
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  submit: [details: ProductDetails]
  cancel: []
}>()

const storage = ref('')
const quantity = ref('1')
const measurementUnit = ref('unit')

watch(
  () => props.product,
  (product) => {
    const quantityMatch = product.quantity?.match(
      /^\s*(\d+(?:[.,]\d+)?)\s*(.*?)\s*$/,
    )

    storage.value = ''
    quantity.value = quantityMatch?.[1]?.replace(',', '.') ?? '1'
    measurementUnit.value = quantityMatch?.[2] || 'unit'
  },
  { immediate: true },
)

function handleSubmit() {
  emit('submit', {
    storage: storage.value,
    quantity: quantity.value,
    measurementUnit: measurementUnit.value,
  })
}

function handleCancel() {
  open.value = false
  emit('cancel')
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="w-[calc(100%-2rem)] max-w-md rounded-2xl" data-testid="barcode-product-details">
      <DialogHeader>
        <DialogTitle>
          Add to your pantry
        </DialogTitle>

        <DialogDescription>
          Confirm the storage location and quantity before adding this product.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <div class="space-y-2">
          <Label for="barcode-storage">
            Storage location
          </Label>

          <Input id="barcode-storage" v-model="storage" required placeholder="e.g. Pantry, Fridge, Freezer"
            data-testid="barcode-storage" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-2">
            <Label for="barcode-quantity">
              Quantity
            </Label>

            <Input id="barcode-quantity" v-model="quantity" required min="0" step="any" type="number"
              data-testid="barcode-quantity" />
          </div>

          <div class="space-y-2">
            <Label for="barcode-unit">
              Measurement unit
            </Label>

            <Input id="barcode-unit" v-model="measurementUnit" required placeholder="e.g. g, ml, units"
              data-testid="barcode-unit" />
          </div>
        </div>

        <Alert v-if="error" variant="destructive">
          <AlertDescription>
            {{ error }}
          </AlertDescription>
        </Alert>

        <DialogFooter class="flex-col gap-2 sm:flex-row">
          <Button type="submit" class="w-full sm:flex-1" data-testid="confirm-add-barcode-product">
            Add to pantry
          </Button>

          <Button type="button" variant="outline" class="w-full sm:flex-1" @click="handleCancel">
            Cancel
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
