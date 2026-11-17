
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useBarcodeProductFlow } from '../useBarcodeProductFlow'

const mocks = vi.hoisted(() => ({
  getProductByBarcode: vi.fn(),
  addProduct: vi.fn(),
}))

vi.mock('@/services/open-food-facts.service', () => ({
  getProductByBarcode: mocks.getProductByBarcode,
}))

vi.mock('@/stores/pantry', () => ({
  usePantryStore: () => ({
    addProduct: mocks.addProduct,
  }),
}))

function createProduct(overrides = {}) {
  return {
    product_name: 'Milk',
    image_url: 'https://example.com/milk.jpg',
    quantity: '500 g',
    ...overrides,
  }
}

function createLookupResult(product = createProduct()) {
  return {
    found: true,
    product,
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void

  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

describe('useBarcodeProductFlow', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    vi.spyOn(console, 'error').mockImplementation(() => { })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('initial state', () => {
    it('initializes with the correct default values', () => {
      const flow = useBarcodeProductFlow()

      expect(flow.isLoading.value).toBe(false)
      expect(flow.product.value).toBeNull()
      expect(flow.lookupError.value).toBeNull()
      expect(flow.productNotFound.value).toBe(false)
      expect(flow.canRetryLookup.value).toBe(false)

      expect(flow.isConfirmationOpen.value).toBe(false)
      expect(flow.isProductConfirmed.value).toBe(false)

      expect(flow.storage.value).toBe('')
      expect(flow.quantity.value).toBe('1')
      expect(flow.measurementUnit.value).toBe('unit')
      expect(flow.addProductError.value).toBeNull()
    })
  })

  describe('lookupProduct', () => {
    it('looks up a product using a trimmed barcode', async () => {
      const product = createProduct()

      mocks.getProductByBarcode.mockResolvedValue(
        createLookupResult(product),
      )

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('  12345678  ')

      expect(mocks.getProductByBarcode).toHaveBeenCalledWith('12345678')
      expect(flow.product.value).toEqual(product)
    })

    it('opens the product confirmation after a successful lookup', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.isConfirmationOpen.value).toBe(true)
      expect(flow.isProductConfirmed.value).toBe(false)
      expect(flow.isLoading.value).toBe(false)
      expect(flow.lookupError.value).toBeNull()
    })

    it('sets the quantity and measurement unit from the product quantity', async () => {
      mocks.getProductByBarcode.mockResolvedValue(
        createLookupResult(createProduct({ quantity: '500 g' })),
      )

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.quantity.value).toBe('500')
      expect(flow.measurementUnit.value).toBe('g')
    })

    it('converts decimal commas in the product quantity to decimal points', async () => {
      mocks.getProductByBarcode.mockResolvedValue(
        createLookupResult(createProduct({ quantity: '1,5 L' })),
      )

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.quantity.value).toBe('1.5')
      expect(flow.measurementUnit.value).toBe('L')
    })

    it('uses the default quantity when the product quantity is missing', async () => {
      mocks.getProductByBarcode.mockResolvedValue(
        createLookupResult(createProduct({ quantity: undefined })),
      )

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.quantity.value).toBe('1')
      expect(flow.measurementUnit.value).toBe('unit')
    })

    it('uses the default measurement unit when no unit is provided', async () => {
      mocks.getProductByBarcode.mockResolvedValue(
        createLookupResult(createProduct({ quantity: '500' })),
      )

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.quantity.value).toBe('500')
      expect(flow.measurementUnit.value).toBe('unit')
    })

    it('marks the product as not found when the lookup returns no product', async () => {
      mocks.getProductByBarcode.mockResolvedValue({
        found: false,
        product: null,
      })

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.productNotFound.value).toBe(true)
      expect(flow.product.value).toBeNull()
      expect(flow.isConfirmationOpen.value).toBe(false)
      expect(flow.isLoading.value).toBe(false)
    })

    it('marks the product as not found when the result has no product', async () => {
      mocks.getProductByBarcode.mockResolvedValue({
        found: true,
        product: null,
      })

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.productNotFound.value).toBe(true)
      expect(flow.product.value).toBeNull()
    })

    it('sets the lookup error when the request fails', async () => {
      mocks.getProductByBarcode.mockRejectedValue(
        new Error('Network error'),
      )

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.lookupError.value).toBe('Network error')
      expect(flow.isLoading.value).toBe(false)
      expect(flow.isConfirmationOpen.value).toBe(false)
      expect(console.error).toHaveBeenCalled()
    })

    it('uses a fallback error message when the request fails with a non-Error value', async () => {
      mocks.getProductByBarcode.mockRejectedValue('Unexpected failure')

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.lookupError.value).toBe(
        'Unable to retrieve product information. Please try again.',
      )
    })

    it('does nothing when the barcode is empty', async () => {
      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('')

      expect(mocks.getProductByBarcode).not.toHaveBeenCalled()
      expect(flow.isLoading.value).toBe(false)
      expect(flow.canRetryLookup.value).toBe(false)
    })

    it('does nothing when the barcode contains only whitespace', async () => {
      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('   ')

      expect(mocks.getProductByBarcode).not.toHaveBeenCalled()
    })

    it('allows retrying a previous lookup', async () => {
      mocks.getProductByBarcode
        .mockResolvedValueOnce({ found: false, product: null })
        .mockResolvedValueOnce(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.canRetryLookup.value).toBe(true)
      expect(flow.productNotFound.value).toBe(true)

      await flow.retryLookup()

      expect(mocks.getProductByBarcode).toHaveBeenNthCalledWith(
        1,
        '12345678',
      )
      expect(mocks.getProductByBarcode).toHaveBeenNthCalledWith(
        2,
        '12345678',
      )
      expect(flow.product.value).toEqual(createProduct())
      expect(flow.isConfirmationOpen.value).toBe(true)
    })

    it('does nothing when retrying without a previous barcode', async () => {
      const flow = useBarcodeProductFlow()

      await flow.retryLookup()

      expect(mocks.getProductByBarcode).not.toHaveBeenCalled()
    })

    it('ignores results from outdated lookup requests', async () => {
      const firstRequest = deferred<ReturnType<typeof createLookupResult>>()
      const secondRequest = deferred<ReturnType<typeof createLookupResult>>()

      mocks.getProductByBarcode
        .mockReturnValueOnce(firstRequest.promise)
        .mockReturnValueOnce(secondRequest.promise)

      const flow = useBarcodeProductFlow()

      const firstLookup = flow.lookupProduct('11111111')
      const secondLookup = flow.lookupProduct('22222222')

      firstRequest.resolve(
        createLookupResult(createProduct({ product_name: 'Old product' })),
      )

      await firstLookup

      expect(flow.product.value).toBeNull()
      expect(flow.isLoading.value).toBe(true)

      secondRequest.resolve(
        createLookupResult(createProduct({ product_name: 'New product' })),
      )

      await secondLookup

      expect(flow.product.value?.product_name).toBe('New product')
      expect(flow.isLoading.value).toBe(false)
    })
  })

  describe('setLookupError', () => {
    it('sets a custom lookup error', () => {
      const flow = useBarcodeProductFlow()

      flow.setLookupError('Camera scanning failed.')

      expect(flow.lookupError.value).toBe('Camera scanning failed.')
    })

    it('resets the existing flow state before setting the error', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')
      flow.storage.value = 'Fridge'

      flow.setLookupError('Camera scanning failed.')

      expect(flow.product.value).toBeNull()
      expect(flow.isConfirmationOpen.value).toBe(false)
      expect(flow.storage.value).toBe('')
      expect(flow.lookupError.value).toBe('Camera scanning failed.')
      expect(flow.canRetryLookup.value).toBe(false)
    })
  })

  describe('confirmProduct', () => {
    it('confirms the product and closes the confirmation dialog', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')
      flow.confirmProduct()

      expect(flow.isProductConfirmed.value).toBe(true)
      expect(flow.isConfirmationOpen.value).toBe(false)
      expect(flow.addProductError.value).toBeNull()
    })

    it('clears any previous add product error', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())
      mocks.addProduct.mockImplementationOnce(() => {
        throw new Error('Unable to add product')
      })

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')
      flow.addProduct()

      expect(flow.addProductError.value).toBe('Unable to add product')

      flow.confirmProduct()

      expect(flow.addProductError.value).toBeNull()
    })
  })

  describe('rejectProduct', () => {
    it('resets the product flow', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')
      flow.storage.value = 'Fridge'
      flow.confirmProduct()
      flow.rejectProduct()

      expect(flow.product.value).toBeNull()
      expect(flow.isConfirmationOpen.value).toBe(false)
      expect(flow.isProductConfirmed.value).toBe(false)
      expect(flow.storage.value).toBe('')
      expect(flow.quantity.value).toBe('1')
      expect(flow.measurementUnit.value).toBe('unit')
      expect(flow.canRetryLookup.value).toBe(false)
    })
  })

  describe('addProduct', () => {
    it('adds the confirmed product to the pantry', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      flow.storage.value = '  Fridge  '
      flow.quantity.value = '2'
      flow.measurementUnit.value = '  bottles  '

      expect(flow.addProduct()).toBe(true)

      expect(mocks.addProduct).toHaveBeenCalledWith({
        name: 'Milk',
        storage: 'Fridge',
        imageUrl: 'https://example.com/milk.jpg',
        quantity: '2',
        measurementUnit: 'bottles',
        expirationDate: null,
      })
    })

    it('uses fallback values when product details are missing', async () => {
      mocks.getProductByBarcode.mockResolvedValue(
        createLookupResult(
          createProduct({
            product_name: '',
            image_url: '',
          }),
        ),
      )

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.addProduct()).toBe(true)

      expect(mocks.addProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Unknown product',
          imageUrl: null,
        }),
      )
    })

    it('resets the flow after successfully adding the product', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')
      flow.storage.value = 'Fridge'

      expect(flow.addProduct()).toBe(true)

      expect(flow.product.value).toBeNull()
      expect(flow.storage.value).toBe('')
      expect(flow.quantity.value).toBe('1')
      expect(flow.measurementUnit.value).toBe('unit')
      expect(flow.isProductConfirmed.value).toBe(false)
      expect(flow.canRetryLookup.value).toBe(false)
    })

    it('returns false when there is no product to add', () => {
      const flow = useBarcodeProductFlow()

      expect(flow.addProduct()).toBe(false)
      expect(mocks.addProduct).not.toHaveBeenCalled()
    })

    it('sets an error when adding the product fails', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())
      mocks.addProduct.mockImplementationOnce(() => {
        throw new Error('Pantry is unavailable')
      })

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.addProduct()).toBe(false)
      expect(flow.addProductError.value).toBe('Pantry is unavailable')
      expect(flow.product.value).toEqual(createProduct())
      expect(console.error).toHaveBeenCalled()
    })

    it('uses a fallback error message when adding fails with a non-Error value', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())
      mocks.addProduct.mockImplementationOnce(() => {
        throw 'Unexpected failure'
      })

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')

      expect(flow.addProduct()).toBe(false)
      expect(flow.addProductError.value).toBe(
        'Unable to add the product to your pantry.',
      )
    })
  })

  describe('reset', () => {
    it('resets all flow state to its initial values', async () => {
      mocks.getProductByBarcode.mockResolvedValue(createLookupResult())

      const flow = useBarcodeProductFlow()

      await flow.lookupProduct('12345678')
      flow.storage.value = 'Fridge'
      flow.confirmProduct()

      flow.reset()

      expect(flow.isLoading.value).toBe(false)
      expect(flow.product.value).toBeNull()
      expect(flow.lookupError.value).toBeNull()
      expect(flow.productNotFound.value).toBe(false)
      expect(flow.canRetryLookup.value).toBe(false)

      expect(flow.isConfirmationOpen.value).toBe(false)
      expect(flow.isProductConfirmed.value).toBe(false)

      expect(flow.storage.value).toBe('')
      expect(flow.quantity.value).toBe('1')
      expect(flow.measurementUnit.value).toBe('unit')
      expect(flow.addProductError.value).toBeNull()
    })

    it('ignores a pending lookup after the flow is reset', async () => {
      const request = deferred<ReturnType<typeof createLookupResult>>()
      mocks.getProductByBarcode.mockReturnValueOnce(request.promise)

      const flow = useBarcodeProductFlow()

      const lookup = flow.lookupProduct('12345678')

      flow.reset()

      request.resolve(
        createLookupResult(createProduct({ product_name: 'Late product' })),
      )

      await lookup

      expect(flow.product.value).toBeNull()
      expect(flow.isLoading.value).toBe(false)
      expect(flow.isConfirmationOpen.value).toBe(false)
    })
  })
})
