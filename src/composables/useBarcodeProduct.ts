
import { ref } from 'vue'

import {
  getProductByBarcode,
  type OpenFoodFactsProduct,
} from '@/services/open-food-facts.service'
import { usePantryStore } from '@/stores/pantry'

export interface BarcodeProductDetails {
  storage: string
  quantity: string
  measurementUnit: string
}

export function useBarcodeProduct() {
  const pantryStore = usePantryStore()

  const isLoading = ref(false)
  const product = ref<OpenFoodFactsProduct | null>(null)
  const lookupError = ref<string | null>(null)
  const isProductNotFoundOpen = ref(false)
  const isConfirmationOpen = ref(false)
  const isProductConfirmed = ref(false)
  const addProductError = ref<string | null>(null)

  async function lookupBarcode(barcode: string) {
    isLoading.value = true
    lookupError.value = null
    product.value = null
    isProductNotFoundOpen.value = false
    isConfirmationOpen.value = false
    isProductConfirmed.value = false
    addProductError.value = null

    try {
      const result = await getProductByBarcode(barcode)

      if (!result.found || !result.product) {
        isProductNotFoundOpen.value = true
        return
      }

      product.value = result.product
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

  function confirmProduct() {
    isProductConfirmed.value = true
    isConfirmationOpen.value = false
    addProductError.value = null
  }

  async function addProduct(details: BarcodeProductDetails): Promise<boolean> {
    if (!product.value) return false

    addProductError.value = null

    try {
      pantryStore.addProduct({
        name: product.value.product_name || 'Unknown product',
        storage: details.storage.trim(),
        imageUrl: product.value.image_url || null,
        quantity: details.quantity,
        measurementUnit: details.measurementUnit.trim(),
        expirationDate: null,
      })

      reset()
      return true
    } catch (error) {
      console.error('Failed to add barcode product:', error)

      addProductError.value = error instanceof Error
        ? error.message
        : 'Unable to add the product to your pantry.'

      return false
    }
  }

  function reset() {
    isLoading.value = false
    product.value = null
    lookupError.value = null
    isProductNotFoundOpen.value = false
    isConfirmationOpen.value = false
    isProductConfirmed.value = false
    addProductError.value = null
  }

  return {
    isLoading,
    product,
    lookupError,
    isProductNotFoundOpen,
    isConfirmationOpen,
    isProductConfirmed,
    addProductError,
    lookupBarcode,
    confirmProduct,
    addProduct,
    reset,
  }
}
