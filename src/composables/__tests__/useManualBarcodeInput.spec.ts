
import { describe, expect, it } from 'vitest'
import { useManualBarcodeInput } from '../useManualBarcodeInput'

describe('useManualBarcodeInput', () => {
  describe('initial state', () => {
    it('initializes with the correct default values', () => {
      const input = useManualBarcodeInput()

      expect(input.barcode.value).toBe('')
      expect(input.isValid.value).toBe(false)
      expect(input.validationError.value).toBeNull()
    })
  })

  describe('barcode validation', () => {
    it.each([
      '12345678',
      '123456789012',
      '1234567890123',
      '12345678901234',
    ])('accepts a valid barcode: %s', (barcode) => {
      const input = useManualBarcodeInput()

      input.barcode.value = barcode

      expect(input.isValid.value).toBe(true)
      expect(input.validate()).toBe(barcode)
      expect(input.validationError.value).toBeNull()
    })

    it.each([
      '1234567',
      '123456789',
      '12345678901',
      '123456789012345',
      '1234abcd',
      '1234567a',
      '12 345678',
      '+12345678',
    ])('rejects an invalid barcode: %s', (barcode) => {
      const input = useManualBarcodeInput()

      input.barcode.value = barcode

      expect(input.isValid.value).toBe(false)
      expect(input.validate()).toBeNull()
      expect(input.validationError.value).toBe(
        'Enter a valid barcode containing 8, 12, 13 or 14 digits.',
      )
    })

    it('trims whitespace before validating the barcode', () => {
      const input = useManualBarcodeInput()

      input.barcode.value = '  12345678  '

      expect(input.isValid.value).toBe(true)
      expect(input.validate()).toBe('12345678')
      expect(input.validationError.value).toBeNull()
    })

    it('rejects an empty barcode', () => {
      const input = useManualBarcodeInput()

      expect(input.validate()).toBeNull()
      expect(input.validationError.value).toBe(
        'Please enter a barcode.',
      )
    })

    it('rejects a barcode containing only whitespace', () => {
      const input = useManualBarcodeInput()

      input.barcode.value = '   '

      expect(input.isValid.value).toBe(false)
      expect(input.validate()).toBeNull()
      expect(input.validationError.value).toBe(
        'Please enter a barcode.',
      )
    })

    it('clears the previous validation error after successful validation', () => {
      const input = useManualBarcodeInput()

      input.barcode.value = '123'
      input.validate()

      expect(input.validationError.value).not.toBeNull()

      input.barcode.value = '12345678'
      input.validate()

      expect(input.validationError.value).toBeNull()
    })
  })

  describe('clearError', () => {
    it('clears the validation error', () => {
      const input = useManualBarcodeInput()

      input.validate()

      expect(input.validationError.value).toBe(
        'Please enter a barcode.',
      )

      input.clearError()

      expect(input.validationError.value).toBeNull()
    })

    it('does not change the barcode value', () => {
      const input = useManualBarcodeInput()

      input.barcode.value = '123'
      input.validate()

      input.clearError()

      expect(input.barcode.value).toBe('123')
    })
  })

  describe('reset', () => {
    it('resets the barcode and validation error', () => {
      const input = useManualBarcodeInput()

      input.barcode.value = '123'
      input.validate()

      input.reset()

      expect(input.barcode.value).toBe('')
      expect(input.isValid.value).toBe(false)
      expect(input.validationError.value).toBeNull()
    })

    it('can validate a new barcode after resetting', () => {
      const input = useManualBarcodeInput()

      input.barcode.value = '123'
      input.validate()
      input.reset()

      input.barcode.value = '12345678'

      expect(input.validate()).toBe('12345678')
      expect(input.isValid.value).toBe(true)
    })
  })
})
