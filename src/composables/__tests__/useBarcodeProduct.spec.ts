
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getProductByBarcode, type OpenFoodFactsProduct } from '@/services/open-food-facts.service'
import { useBarcodeProduct, type BarcodeProductDetails } from '../useBarcodeProduct'

const { mockAddProduct } = vi.hoisted(() => ({
  mockAddProduct: vi.fn<() => void>(),
}))

vi.mock('@/services/open-food-facts.service', () => ({
  getProductByBarcode: vi.fn<() => void>(),
}))

vi.mock('@/stores/pantry', () => ({
  usePantryStore: vi.fn<() => { addProduct: typeof mockAddProduct }>(() => ({
    addProduct: mockAddProduct,
  })),
}))

const createProduct = (
  overrides: Partial<OpenFoodFactsProduct> = {},
): OpenFoodFactsProduct => ({
  product_name: 'Test Product',
  image_url: 'https://example.com/product.png',
  ...overrides,
} as OpenFoodFactsProduct)

const createDetails = (
  overrides: Partial<BarcodeProductDetails> = {},
): BarcodeProductDetails => ({
  storage: 'Fridge',
  quantity: '2',
  measurementUnit: 'kg',
  ...overrides,
})

describe('useBarcodeProduct', () => {
  beforeEach(() => {
    vi.mocked(getProductByBarcode).mockReset()
    mockAddProduct.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => { })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('initializes with the default state', () => {
    const composable = useBarcodeProduct()

    expect(composable.isLoading.value).toBe(false)
    expect(composable.product.value).toBeNull()
    expect(composable.lookupError.value).toBeNull()
    expect(composable.isProductNotFoundOpen.value).toBe(false)
    expect(composable.isConfirmationOpen.value).toBe(false)
    expect(composable.isProductConfirmed.value).toBe(false)
    expect(composable.addProductError.value).toBeNull()
  })

  it('looks up a barcode and opens the confirmation dialog when a product is found', async () => {
    const product = createProduct()

    vi.mocked(getProductByBarcode).mockResolvedValue({
      found: true,
      product,
    })

    const composable = useBarcodeProduct()

    await composable.lookupBarcode('5601234567890')

    expect(getProductByBarcode).toHaveBeenCalledWith('5601234567890')
    expect(composable.product.value).toEqual(product)
    expect(composable.isConfirmationOpen.value).toBe(true)
    expect(composable.isProductNotFoundOpen.value).toBe(false)
    expect(composable.isLoading.value).toBe(false)
    expect(composable.lookupError.value).toBeNull()
  })

  it('opens the product not found dialog when no product is found', async () => {
    vi.mocked(getProductByBarcode).mockResolvedValue({
      found: false,
      product: null,
    })

    const composable = useBarcodeProduct()

    await composable.lookupBarcode('0000000000000')

    expect(composable.product.value).toBeNull()
    expect(composable.isProductNotFoundOpen.value).toBe(true)
    expect(composable.isConfirmationOpen.value).toBe(false)
    expect(composable.isLoading.value).toBe(false)
  })

  it('sets the lookup error when the request fails with an Error', async () => {
    vi.mocked(getProductByBarcode).mockRejectedValue(
      new Error('Network error'),
    )

    const composable = useBarcodeProduct()

    await composable.lookupBarcode('5601234567890')

    expect(composable.lookupError.value).toBe('Network error')
    expect(composable.isLoading.value).toBe(false)
    expect(composable.isProductNotFoundOpen.value).toBe(false)
    expect(composable.isConfirmationOpen.value).toBe(false)
  })

  it('sets a fallback lookup error when the request fails with an unknown error', async () => {
    vi.mocked(getProductByBarcode).mockRejectedValue('Unexpected error')

    const composable = useBarcodeProduct()

    await composable.lookupBarcode('5601234567890')

    expect(composable.lookupError.value).toBe(
      'Unable to retrieve product information.',
    )
    expect(composable.isLoading.value).toBe(false)
  })

  it('resets the previous state before performing a new lookup', async () => {
    const composable = useBarcodeProduct()

    composable.product.value = createProduct()
    composable.lookupError.value = 'Previous error'
    composable.isProductNotFoundOpen.value = true
    composable.isConfirmationOpen.value = true
    composable.isProductConfirmed.value = true
    composable.addProductError.value = 'Previous add error'

    vi.mocked(getProductByBarcode).mockResolvedValue({
      found: true,
      product: createProduct(),
    })

    await composable.lookupBarcode('5601234567890')

    expect(composable.lookupError.value).toBeNull()
    expect(composable.isProductNotFoundOpen.value).toBe(false)
    expect(composable.isProductConfirmed.value).toBe(false)
    expect(composable.addProductError.value).toBeNull()
    expect(composable.isConfirmationOpen.value).toBe(true)
  })

  it('confirms the product and closes the confirmation dialog', () => {
    const composable = useBarcodeProduct()

    composable.isConfirmationOpen.value = true
    composable.addProductError.value = 'Previous error'

    composable.confirmProduct()

    expect(composable.isProductConfirmed.value).toBe(true)
    expect(composable.isConfirmationOpen.value).toBe(false)
    expect(composable.addProductError.value).toBeNull()
  })

  it('returns false when attempting to add a product without a product selected', async () => {
    const composable = useBarcodeProduct()

    const result = await composable.addProduct(createDetails())

    expect(result).toBe(false)
    expect(mockAddProduct).not.toHaveBeenCalled()
  })

  it('adds the product to the pantry and resets the state', async () => {
    const composable = useBarcodeProduct()
    const product = createProduct()

    composable.product.value = product
    composable.isProductConfirmed.value = true
    composable.isConfirmationOpen.value = true

    const result = await composable.addProduct(
      createDetails({
        storage: '  Fridge  ',
        measurementUnit: '  kg  ',
      }),
    )

    expect(mockAddProduct).toHaveBeenCalledWith({
      name: 'Test Product',
      storage: 'Fridge',
      imageUrl: 'https://example.com/product.png',
      quantity: '2',
      measurementUnit: 'kg',
      expirationDate: null,
    })

    expect(result).toBe(true)
    expect(composable.product.value).toBeNull()
    expect(composable.isProductConfirmed.value).toBe(false)
    expect(composable.isConfirmationOpen.value).toBe(false)
    expect(composable.addProductError.value).toBeNull()
  })

  it('uses fallback values when the product name or image is missing', async () => {
    const composable = useBarcodeProduct()

    composable.product.value = createProduct({
      product_name: '',
      image_url: '',
    })

    const result = await composable.addProduct(createDetails())

    expect(result).toBe(true)
    expect(mockAddProduct).toHaveBeenCalledWith({
      name: 'Unknown product',
      storage: 'Fridge',
      imageUrl: null,
      quantity: '2',
      measurementUnit: 'kg',
      expirationDate: null,
    })
  })

  it('sets the add product error when adding to the pantry fails', async () => {
    const composable = useBarcodeProduct()

    composable.product.value = createProduct()
    mockAddProduct.mockImplementation(() => {
      throw new Error('Failed to save product')
    })

    const result = await composable.addProduct(createDetails())

    expect(result).toBe(false)
    expect(composable.addProductError.value).toBe('Failed to save product')
    expect(composable.product.value).not.toBeNull()
  })

  it('sets a fallback add product error when an unknown error occurs', async () => {
    const composable = useBarcodeProduct()

    composable.product.value = createProduct()
    mockAddProduct.mockImplementation(() => {
      throw 'Unexpected error'
    })

    const result = await composable.addProduct(createDetails())

    expect(result).toBe(false)
    expect(composable.addProductError.value).toBe(
      'Unable to add the product to your pantry.',
    )
  })

  it('resets all state', () => {
    const composable = useBarcodeProduct()

    composable.isLoading.value = true
    composable.product.value = createProduct()
    composable.lookupError.value = 'Lookup error'
    composable.isProductNotFoundOpen.value = true
    composable.isConfirmationOpen.value = true
    composable.isProductConfirmed.value = true
    composable.addProductError.value = 'Add error'

    composable.reset()

    expect(composable.isLoading.value).toBe(false)
    expect(composable.product.value).toBeNull()
    expect(composable.lookupError.value).toBeNull()
    expect(composable.isProductNotFoundOpen.value).toBe(false)
    expect(composable.isConfirmationOpen.value).toBe(false)
    expect(composable.isProductConfirmed.value).toBe(false)
    expect(composable.addProductError.value).toBeNull()
  })
})
