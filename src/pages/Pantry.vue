<script
  setup
  lang="ts"
>
import { ref } from 'vue'
import { BrowserMultiFormatReader } from '@zxing/browser'

import AppFab, {
  type FabAction,
} from '@/components/AppFab.vue'

import { usePantryStore } from '@/stores/pantry'
import {
  getProductByBarcode,
  type OpenFoodFactsProduct,
} from '@/services/open-food-facts.service'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

import {
  CheckCircle2,
  Package,
  PackagePlus,
  Pencil,
  Image as ImageIcon,
  ScanBarcode,
} from 'lucide-vue-next'

import ProductFormDialog from '@/components/pantry/ProductFormDialog.vue'
import BarcodeScanner from '@/components/barcode-scanner/BarcodeScanner.vue'
import ProductConfirmation from '@/components/product-confirmation/ProductConfirmation.vue'

const pantryStore = usePantryStore()

// Dialogs
const isDialogOpen = ref(false)
const scannerOpen = ref(false)
const isConfirmationOpen = ref(false)

// Notifications
const showSuccess = ref(false)
let successTimeout: ReturnType<typeof setTimeout> | undefined

function handleSuccess() {
  showSuccess.value = true

  if (successTimeout) {
    clearTimeout(successTimeout)
  }

  successTimeout = setTimeout(() => {
    showSuccess.value = false
    successTimeout = undefined
  }, 3000)
}

// Barcode lookup
const isLoading = ref(false)
const product = ref<OpenFoodFactsProduct | null>(null)
const lookupError = ref<string | null>(null)
const productNotFound = ref(false)
const isProductConfirmed = ref(false)

// Barcode product details
const storage = ref('')
const quantity = ref('1')
const measurementUnit = ref('unit')
const addProductError = ref<string | null>(null)

// Photo barcode scanning
const photoInput = ref<HTMLInputElement | null>(null)
const barcodeReader = new BrowserMultiFormatReader()

// Open Food Facts and product flow
function openManualDialog() {
  isDialogOpen.value = true
}

function openScanner() {
  resetBarcodeFlow()
  scannerOpen.value = true
}

function openPhotoPicker() {
  photoInput.value?.click()
}

async function handleBarcodeDetected(barcode: string) {
  isLoading.value = true
  lookupError.value = null
  productNotFound.value = false
  product.value = null
  isProductConfirmed.value = false
  isConfirmationOpen.value = false

  try {
    const result = await getProductByBarcode(barcode)

    if (!result.found || !result.product) {
      productNotFound.value = true
      return
    }

    product.value = result.product

    // Extract quantity and measurement unit from Open Food Facts.
    const quantityMatch = result.product.quantity?.match(
      /^\s*(\d+(?:[.,]\d+)?)\s*(.*?)\s*$/,
    )

    quantity.value = quantityMatch?.[1]?.replace(',', '.') ?? '1'
    measurementUnit.value = quantityMatch?.[2] || 'unit'

    // Open the product confirmation modal.
    isConfirmationOpen.value = true
  } catch (error) {
    console.error('Product lookup failed:', error)

    lookupError.value = error instanceof Error
      ? error.message
      : 'Unable to retrieve product information.'
  } finally {
    isLoading.value = false
  }
}

// Decode barcode from an image selected from the gallery.
async function handleBarcodePhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  if (!file) return

  const imageUrl = URL.createObjectURL(file)

  try {
    lookupError.value = null
    productNotFound.value = false

    const image = document.createElement('img')
    image.src = imageUrl

    // Wait until the image is loaded before decoding.
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(
        new Error('Unable to load the selected image.'),
      )
    })

    const result = await barcodeReader.decodeFromImageElement(image)

    // Reuse the existing barcode lookup flow.
    await handleBarcodeDetected(result.getText())
  } catch (error) {
    console.error('Barcode photo processing failed:', error)

    lookupError.value = error instanceof Error
      && error.message === 'Unable to load the selected image.'
      ? error.message
      : 'No barcode could be detected in this image. Try another photo or scan the barcode with your camera.'
  } finally {
    URL.revokeObjectURL(imageUrl)

    // Allow the same image to be selected again.
    input.value = ''
  }
}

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
  {
    id: 'photo',
    label: 'Choose a photo',
    icon: ImageIcon,
    testId: 'add-product-photo',
  },
]

function handleFabAction(action: string) {
  switch (action) {
    case 'manual':
      openManualDialog()
      break

    case 'barcode':
      openScanner()
      break

    case 'photo':
      openPhotoPicker()
      break
  }
}

// Product confirmation
function handleProductConfirmed() {
  isProductConfirmed.value = true
  isConfirmationOpen.value = false
  addProductError.value = null
}

function handleProductRejected() {
  resetBarcodeFlow()
  scannerOpen.value = true
}

// Add barcode product to pantry
function addBarcodeProduct() {
  if (!product.value) return

  try {
    pantryStore.addProduct({
      name: product.value.product_name || 'Unknown product',
      storage: storage.value.trim(),
      quantity: quantity.value,
      measurementUnit: measurementUnit.value.trim(),
      expirationDate: null,
    })

    resetBarcodeFlow()
    handleSuccess()
  } catch (error) {
    console.error('Failed to add barcode product:', error)

    addProductError.value = error instanceof Error
      ? error.message
      : 'Unable to add the product to your pantry.'
  }
}

// Reset barcode workflow
function resetBarcodeFlow() {
  product.value = null
  lookupError.value = null
  productNotFound.value = false
  isProductConfirmed.value = false
  isLoading.value = false
  isConfirmationOpen.value = false

  storage.value = ''
  quantity.value = '1'
  measurementUnit.value = 'unit'

  addProductError.value = null
}

function handleBarcodeCancel() {
  resetBarcodeFlow()
}

function handleManualProductSuccess() {
  isDialogOpen.value = false
  handleSuccess()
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
    <Alert v-if="showSuccess" class="mb-6 border-green-500/50 text-green-700 dark:text-green-400">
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
        <Card v-for="item in pantryStore.products" :key="item.id">
          <CardContent class="p-4">
            <h3 class="font-semibold">
              {{ item.name }}
            </h3>

            <p class="text-sm text-muted-foreground">
              {{ item.quantity }} {{ item.measurementUnit }}
            </p>

            <p class="text-sm text-muted-foreground">
              {{ item.storage }}
            </p>
          </CardContent>
        </Card>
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

          <Button class="mt-5" @click="openManualDialog">
            <PackagePlus class="mr-2 size-4" />
            Add your first product
          </Button>
        </CardContent>
      </Card>
    </section>

    <!-- Hidden photo input -->
    <input ref="photoInput" type="file" accept="image/*" class="hidden" data-testid="barcode-photo-input"
      @change="handleBarcodePhoto" />

    <!-- Add product FAB -->
    <AppFab :actions="fabActions" position="bottom-right" label="Add a product"
      trigger-test-id="toggle-add-product-menu" menu-test-id="add-product-menu" @action="handleFabAction" />

    <!-- Manual product dialog -->
    <ProductFormDialog v-model:open="isDialogOpen" @success="handleManualProductSuccess" />

    <!-- Barcode scanner -->
    <BarcodeScanner v-model:open="scannerOpen" @detected="handleBarcodeDetected" />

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
    <Card v-if="productNotFound" class="mt-6" data-testid="product-not-found">
      <CardContent class="space-y-4 py-6">
        <h3 class="font-semibold">
          Product not found
        </h3>

        <p class="text-sm text-muted-foreground">
          We couldn't find this barcode in Open Food Facts.
          You can try another barcode or add the product manually.
        </p>

        <div class="flex flex-col gap-2 sm:flex-row">
          <Button class="flex-1" @click="openScanner">
            Scan again
          </Button>

          <Button class="flex-1" variant="outline" @click="openManualDialog">
            Add manually
          </Button>
        </div>
      </CardContent>
    </Card>

    <!-- Product confirmation modal -->
    <ProductConfirmation v-if="product" v-model:open="isConfirmationOpen" :product="product"
      @confirm="handleProductConfirmed" @reject="handleProductRejected" />

    <!-- Additional barcode product details -->
    <Card v-if="product && isProductConfirmed" class="mt-6" data-testid="barcode-product-details">
      <CardContent class="space-y-5 py-6">
        <div>
          <h3 class="text-lg font-semibold">
            Add to your pantry
          </h3>

          <p class="text-sm text-muted-foreground">
            Confirm the storage location and quantity before adding this product.
          </p>
        </div>

        <form class="space-y-4" @submit.prevent="addBarcodeProduct">
          <div class="space-y-2">
            <label for="barcode-storage" class="text-sm font-medium">
              Storage location
            </label>

            <input id="barcode-storage" v-model="storage" required placeholder="e.g. Pantry, Fridge, Freezer"
              class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="barcode-storage" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-2">
              <label for="barcode-quantity" class="text-sm font-medium">
                Quantity
              </label>

              <input id="barcode-quantity" v-model="quantity" required min="0" step="any" type="number"
                class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="barcode-quantity" />
            </div>

            <div class="space-y-2">
              <label for="barcode-unit" class="text-sm font-medium">
                Measurement unit
              </label>

              <input id="barcode-unit" v-model="measurementUnit" required placeholder="e.g. g, ml, units"
                class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="barcode-unit" />
            </div>
          </div>

          <Alert v-if="addProductError" variant="destructive">
            <AlertDescription>
              {{ addProductError }}
            </AlertDescription>
          </Alert>

          <div class="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" class="flex-1" data-testid="confirm-add-barcode-product">
              Add to pantry
            </Button>

            <Button type="button" variant="outline" class="flex-1" @click="handleBarcodeCancel">
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  </main>
</template>
