<script
  setup
  lang="ts"
>
import { computed, ref } from 'vue'

import AppFab, {
  type FabAction,
} from '@/components/AppFab.vue'

import ProductFormDialog from '@/components/pantry/ProductFormDialog.vue'
import PantryOverview from '@/components/pantry/PantryOverview.vue'
import PantryProductList from '@/components/pantry/PantryProductList.vue'
import BarcodeProductDetails from '@/components/pantry/BarcodeProductDetails.vue'
import BarcodeProductNotFound from '@/components/barcode-scanner/BarcodeProductNotFound.vue'
import BarcodeWorkflowError from '@/components/barcode-scanner/BarcodeWorkflowError.vue'
import BarcodeLookupLoading from '@/components/barcode-scanner/BarcodeLookupLoading.vue'

import BarcodeScanner from '@/components/barcode-scanner/BarcodeScanner.vue'
import ProductConfirmation from '@/components/product-confirmation/ProductConfirmation.vue'

import { usePantryStore } from '@/stores/pantry'
import { useBarcodeProductFlow } from '@/composables/useBarcodeProductFlow'
import { useBarcodePhoto } from '@/composables/useBarcodePhoto'
import { useTimedNotification } from '@/composables/useTimedNotifications'

import { Alert, AlertDescription } from '@/components/ui/alert'

import {
  CheckCircle2,
  Pencil,
  ScanBarcode,
} from 'lucide-vue-next'

const pantryStore = usePantryStore()

// Dialog state
const isManualDialogOpen = ref(false)
const scannerOpen = ref(false)
const isBarcodeDetailsOpen = ref(false)

// Composables
const notification = useTimedNotification()
const barcodePhoto = useBarcodePhoto()
const barcodeFlow = useBarcodeProductFlow()

// Image input
const photoInput = ref<HTMLInputElement | null>(null)

// Workflow dialog visibility
const productNotFoundOpen = computed({
  get: () => barcodeFlow.productNotFound.value,
  set: (value) => {
    if (!value) barcodeFlow.reset()
  },
})

const workflowErrorOpen = computed({
  get: () => !!barcodeFlow.lookupError.value,
  set: (value) => {
    if (!value) barcodeFlow.reset()
  },
})

// FAB actions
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
]

// Dialog handlers
function openManualDialog() {
  isManualDialogOpen.value = true
}

function openScanner() {
  barcodeFlow.reset()
  scannerOpen.value = true
}

function handleFabAction(action: string) {
  switch (action) {
    case 'manual':
      openManualDialog()
      break

    case 'barcode':
      openScanner()
      break
  }
}

// Barcode lookup
function handleBarcodeDetected(barcode: string) {
  void barcodeFlow.lookupProduct(barcode)
}

// Barcode image upload
function openPhotoPicker() {
  photoInput.value?.click()
}

async function handleBarcodePhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  if (!file) return

  try {
    const barcode = await barcodePhoto.decodeBarcode(file)
    await barcodeFlow.lookupProduct(barcode)
  } catch (error) {
    console.error('Barcode photo processing failed:', error)

    barcodeFlow.setLookupError(
      error instanceof Error
        ? error.message
        : 'Unable to process the selected image.',
    )
  } finally {
    input.value = ''
  }
}

// Not-found recovery
function handleNotFoundScanAgain() {
  barcodeFlow.reset()
  openScanner()
}

function handleNotFoundUpload() {
  barcodeFlow.reset()
  openPhotoPicker()
}

function handleNotFoundManual() {
  barcodeFlow.reset()
  openManualDialog()
}

// Lookup error recovery
function handleWorkflowRetry() {
  void barcodeFlow.retryLookup()
}

function handleWorkflowScanAgain() {
  barcodeFlow.reset()
  openScanner()
}

function handleWorkflowUpload() {
  barcodeFlow.reset()
  openPhotoPicker()
}

function handleWorkflowManual() {
  barcodeFlow.reset()
  openManualDialog()
}

// Product confirmation
function handleProductConfirmed() {
  barcodeFlow.confirmProduct()
  isBarcodeDetailsOpen.value = true
}

function handleProductRejected() {
  barcodeFlow.rejectProduct()
  openScanner()
}

// Add barcode product
function handleAddBarcodeProduct() {
  if (barcodeFlow.addProduct()) {
    isBarcodeDetailsOpen.value = false
    notification.show()
  }
}

function handleBarcodeCancel() {
  isBarcodeDetailsOpen.value = false
  barcodeFlow.reset()
}

// Manual product creation
function handleManualProductSuccess() {
  isManualDialogOpen.value = false
  notification.show()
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
    <Alert v-if="notification.isVisible.value" class="mb-6 border-green-500/50 text-green-700 dark:text-green-400">
      <CheckCircle2 class="size-4" />
      <AlertDescription>
        Product added to your pantry successfully.
      </AlertDescription>
    </Alert>

    <!-- Pantry overview -->
    <PantryOverview :product-count="pantryStore.products.length" />

    <!-- Pantry products -->
    <PantryProductList :products="pantryStore.products" @add="openManualDialog" />

    <!-- Hidden image input -->
    <input ref="photoInput" type="file" accept="image/*" class="hidden" data-testid="barcode-photo-input"
      @change="handleBarcodePhoto" />

    <!-- Add product FAB -->
    <AppFab :actions="fabActions" position="bottom-right" label="Add a product"
      trigger-test-id="toggle-add-product-menu" menu-test-id="add-product-menu" @action="handleFabAction" />

    <!-- Manual product dialog -->
    <ProductFormDialog v-model:open="isManualDialogOpen" @success="handleManualProductSuccess" />

    <!-- Barcode scanner -->
    <BarcodeScanner v-model:open="scannerOpen" @detected="handleBarcodeDetected" @upload="openPhotoPicker"
      @manual-product="openManualDialog" />

    <!-- Barcode lookup loading -->
    <BarcodeLookupLoading :open="barcodeFlow.isLoading.value" />

    <!-- Product not found -->
    <BarcodeProductNotFound v-if="barcodeFlow.productNotFound.value" v-model:open="productNotFoundOpen"
      @scan-again="handleNotFoundScanAgain" @upload="handleNotFoundUpload" @add-manually="handleNotFoundManual" />

    <!-- Lookup / image processing error -->
    <BarcodeWorkflowError v-if="barcodeFlow.lookupError.value" v-model:open="workflowErrorOpen"
      :message="barcodeFlow.lookupError.value" :can-retry="barcodeFlow.canRetryLookup.value"
      @retry="handleWorkflowRetry" @scan-again="handleWorkflowScanAgain" @upload="handleWorkflowUpload"
      @add-manually="handleWorkflowManual" />

    <!-- Product confirmation -->
    <ProductConfirmation v-if="barcodeFlow.product.value" v-model:open="barcodeFlow.isConfirmationOpen.value"
      :product="barcodeFlow.product.value" @confirm="handleProductConfirmed" @reject="handleProductRejected" />

    <!-- Additional product details -->
    <BarcodeProductDetails v-if="barcodeFlow.product.value && barcodeFlow.isProductConfirmed.value"
      v-model:open="isBarcodeDetailsOpen" v-model:storage="barcodeFlow.storage.value"
      v-model:quantity="barcodeFlow.quantity.value" v-model:measurement-unit="barcodeFlow.measurementUnit.value"
      :error="barcodeFlow.addProductError.value" @submit="handleAddBarcodeProduct" @cancel="handleBarcodeCancel" />
  </main>
</template>
