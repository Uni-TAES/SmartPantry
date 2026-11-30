
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import BarcodeProductDetails from '../BarcodeProductDetails.vue'

import type { OpenFoodFactsProduct } from '@/services/open-food-facts.service'

const dialogStub = {
  template: '<div><slot /></div>',
}

describe('BarcodeProductDetails', () => {
  const createProduct = (
    quantity: string | undefined = '500 g',
  ) => ({
    quantity,
  }) as OpenFoodFactsProduct

  const mountComponent = (
    product = createProduct(),
    error: string | null = null,
    open = true,
  ) => mount(BarcodeProductDetails, {
    props: {
      product,
      error,
      open,
    },
    global: {
      stubs: {
        Dialog: dialogStub,
        DialogContent: dialogStub,
        DialogHeader: dialogStub,
        DialogTitle: dialogStub,
        DialogDescription: dialogStub,
        DialogFooter: dialogStub,
      },
    },
  })

  it('renders the product details form', () => {
    const wrapper = mountComponent()

    expect(wrapper.text()).toContain('Add to your pantry')
    expect(wrapper.text()).toContain(
      'Confirm the storage location and quantity before adding this product.',
    )
    expect(wrapper.text()).toContain('Storage location')
    expect(wrapper.text()).toContain('Quantity')
    expect(wrapper.text()).toContain('Measurement unit')

    expect(wrapper.find('[data-testid="barcode-product-details"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="barcode-storage"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="barcode-quantity"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="barcode-unit"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="confirm-add-barcode-product"]').exists()).toBe(true)
  })

  it('initializes quantity and measurement unit from the product', () => {
    const wrapper = mountComponent(createProduct('500 g'))

    expect(
      (wrapper.find('[data-testid="barcode-quantity"]').element as HTMLInputElement).value,
    ).toBe('500')

    expect(
      (wrapper.find('[data-testid="barcode-unit"]').element as HTMLInputElement).value,
    ).toBe('g')
  })

  it('normalizes decimal quantities and comma separators', () => {
    const wrapper = mountComponent(createProduct('1,5 kg'))

    expect(
      (wrapper.find('[data-testid="barcode-quantity"]').element as HTMLInputElement).value,
    ).toBe('1.5')

    expect(
      (wrapper.find('[data-testid="barcode-unit"]').element as HTMLInputElement).value,
    ).toBe('kg')
  })

  it('uses default quantity and unit when product quantity is missing or invalid', () => {
    const wrapper = mountComponent(createProduct('invalid'))

    expect(
      (wrapper.find('[data-testid="barcode-quantity"]').element as HTMLInputElement).value,
    ).toBe('1')

    expect(
      (wrapper.find('[data-testid="barcode-unit"]').element as HTMLInputElement).value,
    ).toBe('unit')
  })

  it('updates quantity and unit when the product changes', async () => {
    const wrapper = mountComponent(createProduct('500 g'))

    await wrapper.setProps({
      product: createProduct('2 L'),
    })

    expect(
      (wrapper.find('[data-testid="barcode-quantity"]').element as HTMLInputElement).value,
    ).toBe('2')

    expect(
      (wrapper.find('[data-testid="barcode-unit"]').element as HTMLInputElement).value,
    ).toBe('L')
  })

  it('emits submit with the entered product details', async () => {
    const wrapper = mountComponent()

    await wrapper.find('[data-testid="barcode-storage"]').setValue('Fridge')
    await wrapper.find('[data-testid="barcode-quantity"]').setValue('2')
    await wrapper.find('[data-testid="barcode-unit"]').setValue('kg')

    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toEqual([
      [{
        storage: 'Fridge',
        quantity: 2,
        measurementUnit: 'kg',
      }],
    ])
  })

  it('displays the error message when an error is provided', () => {
    const wrapper = mountComponent(
      createProduct(),
      'Failed to add product.',
    )

    expect(wrapper.text()).toContain('Failed to add product.')
  })

  it('closes the dialog and emits cancel when cancelled', async () => {
    const wrapper = mountComponent()

    const cancelButton = wrapper.find('button[type="button"]')

    expect(cancelButton.exists()).toBe(true)

    await cancelButton.trigger('click')

    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })
})
