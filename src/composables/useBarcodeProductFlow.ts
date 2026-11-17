
import { ref } from 'vue'

import { usePantryStore } from '@/stores/pantry'
import {
  getProductByBarcode,
  type OpenFoodFactsProduct,
} from '@/services/open-food-facts.service'

export function useBarcodeProductFlow() {
  const pantryStore = usePantryStore()

  // Lookup state
  const isLoading = ref(false)
  const product = ref<OpenFoodFactsProduct | null>(null)
  const lookupError = ref<string | null>(null)
  const productNotFound = ref(false)

  // Confirmation state
  const isConfirmationOpen = ref(false)
  const isProductConfirmed = ref(false)

  // Product details
  const storage = ref('')
  const quantity = ref('1')
  const measurementUnit = ref('unit')
  const addProductError = ref<string | null>(null)

  const canRetryLookup = ref(false)

  let lastBarcode: string | null = null
  let requestId = 0

  async function lookupProduct(barcode: string) {
    const normalizedBarcode = barcode.trim()

    if (!normalizedBarcode) return


    reset()
    lastBarcode = normalizedBarcode
    canRetryLookup.value = true

    const currentRequestId = ++requestId

    isLoading.value = true

    try {
      const result = await getProductByBarcode(normalizedBarcode)

      if (currentRequestId !== requestId) return

      if (!result.found || !result.product) {
        productNotFound.value = true
        return
      }

      product.value = result.product

      const quantityMatch = result.product.quantity?.match(
        /^\s*(\d+(?:[.,]\d+)?)\s*(.*?)\s*$/,
      )

      quantity.value = quantityMatch?.[1]?.replace(',', '.') ?? '1'
      measurementUnit.value = quantityMatch?.[2] || 'unit'

      isConfirmationOpen.value = true
    } catch (error) {
      if (currentRequestId !== requestId) return

      console.error('Product lookup failed:', error)

      lookupError.value =
        error instanceof Error
          ? error.message
          : 'Unable to retrieve product information. Please try again.'
    } finally {
      if (currentRequestId === requestId) {
        isLoading.value = false
      }
    }
  }

  async function retryLookup() {
    if (!lastBarcode) return

    await lookupProduct(lastBarcode)
  }

  function setLookupError(message: string) {
    reset()
    lookupError.value = message
  }

  function confirmProduct() {
    isProductConfirmed.value = true
    isConfirmationOpen.value = false
    addProductError.value = null
  }

  function rejectProduct() {
    reset()
  }

  function addProduct() {
    if (!product.value) return false

    try {
      pantryStore.addProduct({
        name: product.value.product_name || 'Unknown product',
        storage: storage.value.trim(),
        imageUrl: product.value.image_url || null,
        quantity: quantity.value,
        measurementUnit: measurementUnit.value.trim(),
        expirationDate: null,
      })

      reset()
      return true
    } catch (error) {
      console.error('Failed to add barcode product:', error)

      addProductError.value =
        error instanceof Error
          ? error.message
          : 'Unable to add the product to your pantry.'

      return false
    }
  }

  function reset() {
    // Invalidate any pending request.
    requestId++
    lastBarcode = null

    isLoading.value = false
    product.value = null
    lookupError.value = null
    productNotFound.value = false

    isConfirmationOpen.value = false
    isProductConfirmed.value = false

    storage.value = ''
    quantity.value = '1'
    measurementUnit.value = 'unit'

    addProductError.value = null
    canRetryLookup.value = false
  }

  return {
    isLoading,
    product,
    lookupError,
    productNotFound,
    canRetryLookup,
    isConfirmationOpen,
    isProductConfirmed,

    storage,
    quantity,
    measurementUnit,
    addProductError,

    lookupProduct,
    retryLookup,
    setLookupError,
    confirmProduct,
    rejectProduct,
    addProduct,
    reset,
  }
}
