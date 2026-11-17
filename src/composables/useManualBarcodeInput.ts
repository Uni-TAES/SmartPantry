
import { computed, ref } from 'vue'

const BARCODE_PATTERN = /^(?:\d{8}|\d{12}|\d{13}|\d{14})$/

export function useManualBarcodeInput() {
  const barcode = ref('')
  const validationError = ref<string | null>(null)

  const isValid = computed(() => BARCODE_PATTERN.test(barcode.value.trim()))

  function validate() {
    const value = barcode.value.trim()

    if (!value) {
      validationError.value = 'Please enter a barcode.'
      return null
    }

    if (!BARCODE_PATTERN.test(value)) {
      validationError.value =
        'Enter a valid barcode containing 8, 12, 13 or 14 digits.'
      return null
    }

    validationError.value = null

    return value
  }

  function reset() {
    barcode.value = ''
    validationError.value = null
  }

  function clearError() {
    validationError.value = null
  }

  return {
    barcode,
    isValid,
    validationError,
    validate,
    reset,
    clearError,
  }
}
