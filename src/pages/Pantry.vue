<script
  setup
  lang="ts"
>
import { computed, nextTick, ref } from 'vue'

import AppFab, { type FabAction } from '@/components/AppFab.vue'
import ProductFormDialog from '@/components/pantry/ProductFormDialog.vue'
import ProductCard from '@/components/pantry/ProductCard.vue'
import BarcodeScanner from '@/components/barcode-scanner/BarcodeScanner.vue'
import ManualBarcodeInput from '@/components/barcode-scanner/ManualBarcodeInput.vue'
import ProductConfirmation from '@/components/product-confirmation/ProductConfirmation.vue'
import ProductNotFoundDialog from '@/components/product-confirmation/ProductNotFoundDialog.vue'

import { usePantryStore } from '@/stores/pantry'
import { useBarcodeProduct } from '@/composables/useBarcodeProduct'
import { useBarcodePhoto } from '@/composables/useBarcodePhoto'
import { useTimedNotification } from '@/composables/useTimedNotification'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

import {
  CheckCircle2,
  Image as ImageIcon,
  Package,
  PackagePlus,
  Pencil,
  ScanBarcode,
} from 'lucide-vue-next'

const pantryStore = usePantryStore()

// Dialog state
const isManualProductDialogOpen = ref(false)
const isBarcodeProductDialogOpen = ref(false)
const isScannerOpen = ref(false)

// Barcode flow
const {
  isLoading,
  product,
  lookupError,
  isProductNotFoundOpen,
  isConfirmationOpen,
  lookupBarcode,
  confirmProduct,
  reset: resetBarcodeFlow,
} = useBarcodeProduct()

const { decodeBarcodeFromImage } = useBarcodePhoto()

// Notifications
const {
  isVisible: showSuccess,
  show: showSuccessNotification,
} = useTimedNotification()

// Photo input
const photoInput = ref<HTMLInputElement | null>(null)

// Barcode product initial values
const barcodeProductInitialValues = computed(() => {
  if (!product.value) return undefined

  const quantityMatch = product.value.quantity?.match(
    /^\s*(\d+(?:[.,]\d+)?)\s*(.*?)\s*$/,
  )

  return {
    name: product.value.product_name?.trim() ?? '',
    storage: '',
    quantity: quantityMatch?.[1]?.replace(',', '.') ?? '1',
    measurementUnit: quantityMatch?.[2] || 'unit',
    expirationDate: '',
  }
})

// Add product actions
const fabActions: FabAction[] = [
  {
    id: 'manual',
    label: 'Add manually',
    icon: Pencil,
    testId: 'add-product-manually',
  },
  {
    id: 'barcode',
    label: 'Scan barcode',
    icon: ScanBarcode,
    testId: 'add-product-barcode',
  },
  {
    id: 'photo',
    label: 'Choose a photo',
    icon: ImageIcon,
    testId: 'add-product-photo',
  },
]

// Dialog actions
function openManualProductDialog() {
  isManualProductDialogOpen.value = true
}

function openScanner() {
  resetBarcodeFlow()
  isBarcodeProductDialogOpen.value = false
  isScannerOpen.value = true
}

function handleFabAction(action: string) {
  switch (action) {
    case 'manual':
      openManualProductDialog()
      break

    case 'barcode':
      openScanner()
      break

    case 'photo':
      photoInput.value?.click()
      break
  }
}

// Barcode lookup
async function handleBarcodeDetected(barcode: string) {
  isScannerOpen.value = false
  isBarcodeProductDialogOpen.value = false

  await lookupBarcode(barcode)
}

async function handleBarcodePhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  if (!file) return

  try {
    const barcode = await decodeBarcodeFromImage(file)
    await lookupBarcode(barcode)
  } catch (error) {
    console.error('Barcode photo processing failed:', error)

    lookupError.value = error instanceof Error
      ? error.message
      : 'Unable to process the selected image.'
  } finally {
    input.value = ''
  }
}

// Product confirmation
async function handleProductConfirmed() {
  confirmProduct()

  await nextTick()

  isBarcodeProductDialogOpen.value = true
}

function handleProductRejected() {
  openScanner()
}

// Product not found
async function handleScanAgain() {
  isProductNotFoundOpen.value = false

  await nextTick()

  openScanner()
}

async function handleAddManually() {
  isProductNotFoundOpen.value = false

  await nextTick()

  openManualProductDialog()
}

// Product creation
function handleBarcodeProductSuccess() {
  isBarcodeProductDialogOpen.value = false
  resetBarcodeFlow()
  showSuccessNotification()
}

function handleManualProductSuccess() {
  isManualProductDialogOpen.value = false
  showSuccessNotification()
}
</script>

<template>
  <main class="container mx-auto w-full max-w-5xl px-4 py-6 pb-28 sm:px-6 sm:py-10">
    <!-- Page header -->
    <header class="mb-6 sm:mb-8">
      <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
        Pantry
      </h1>

      <p class="mt-1 text-sm text-muted-foreground sm:text-base">
        Keep track of your household food inventory.
      </p>
    </header>

    <!-- Success notification -->
    <Alert v-if="showSuccess" class="mb-6 border-green-500/50 text-green-700 dark:text-green-400"
      data-testid="pantry-success">
      <CheckCircle2 class="size-4" />

      <AlertDescription>
        Product added to your pantry successfully.
      </AlertDescription>
    </Alert>

    <!-- Pantry overview -->
    <Card class="mb-6">
      <CardContent class="flex items-center gap-4 p-5">
        <div class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Package class="size-6" />
        </div>

        <div>
          <p class="text-2xl font-bold tracking-tight">
            {{ pantryStore.products.length }}
          </p>

          <p class="text-sm text-muted-foreground">
            {{ pantryStore.products.length === 1 ? 'Product' : 'Products' }}
            in your pantry
          </p>
        </div>
      </CardContent>
    </Card>

    <!-- Product list -->
    <section>
      <div class="mb-4">
        <h2 class="text-lg font-semibold tracking-tight">
          Your Products
        </h2>

        <p class="text-sm text-muted-foreground">
          Products currently stored in your household.
        </p>
      </div>

      <div v-if="pantryStore.products.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ProductCard v-for="item in pantryStore.products" :key="item.id" :product="item" />
      </div>

      <Card v-else>
        <CardContent class="flex flex-col items-center px-6 py-12 text-center">
          <div class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
            <Package class="size-7 text-muted-foreground" />
          </div>

          <h3 class="text-lg font-semibold">
            Your pantry is empty
          </h3>

          <p class="mt-1 max-w-sm text-sm text-muted-foreground">
            Start tracking your household inventory by adding your first product.
          </p>

          <Button class="mt-5" @click="openManualProductDialog">
            <PackagePlus class="mr-2 size-4" />
            Add your first product
          </Button>
        </CardContent>
      </Card>
    </section>

    <!-- Photo input -->
    <input ref="photoInput" type="file" accept="image/*" class="hidden" data-testid="barcode-photo-input"
      @change="handleBarcodePhoto" />

    <!-- Add product menu -->
    <AppFab :actions="fabActions" position="bottom-right" label="Add a product"
      trigger-test-id="toggle-add-product-menu" menu-test-id="add-product-menu" @action="handleFabAction" />

    <!-- Manual product dialog -->
    <ProductFormDialog v-model:open="isManualProductDialogOpen" :show-trigger="false"
      @success="handleManualProductSuccess" />

    <!-- Barcode scanner -->
    <BarcodeScanner v-model:open="isScannerOpen" @detected="handleBarcodeDetected">
      <template #manual-entry>
        <ManualBarcodeInput @submit="handleBarcodeDetected" />
      </template>
    </BarcodeScanner>

    <!-- Product lookup loading -->
    <Card v-if="isLoading" class="mt-6" data-testid="product-loading">
      <CardContent class="flex items-center justify-center gap-3 py-8">
        <span class="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />

        <p class="text-sm text-muted-foreground">
          Looking up product information...
        </p>
      </CardContent>
    </Card>

    <!-- Product lookup error -->
    <Alert v-if="lookupError" class="mt-6" variant="destructive" data-testid="product-lookup-error">
      <AlertDescription>
        {{ lookupError }}
      </AlertDescription>
    </Alert>

    <!-- Product not found -->
    <ProductNotFoundDialog v-model:open="isProductNotFoundOpen" @scan-again="handleScanAgain"
      @add-manually="handleAddManually" />

    <!-- Product confirmation -->
    <ProductConfirmation v-if="product" v-model:open="isConfirmationOpen" :product="product"
      @confirm="handleProductConfirmed" @reject="handleProductRejected" />

    <!-- Barcode product dialog -->
    <ProductFormDialog v-if="product" v-model:open="isBarcodeProductDialogOpen" :show-trigger="false"
      :initial-values="barcodeProductInitialValues" @success="handleBarcodeProductSuccess" />
  </main>
</template>
