
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import ManualBarcodeInput from '../ManualBarcodeInput.vue'

describe('ManualBarcodeInput', () => {
  const mountComponent = () => mount(ManualBarcodeInput)

  it('renders the manual barcode input form', () => {
    const wrapper = mountComponent()

    expect(wrapper.find('[data-testid="manual-barcode-input"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Enter barcode manually')
    expect(wrapper.text()).toContain('Type the barcode printed on the product packaging.')
    expect(wrapper.text()).toContain('Barcode')

    expect(wrapper.find('[data-testid="manual-barcode-input-field"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="manual-barcode-submit"]').exists()).toBe(true)
  })

  it('emits submit with the entered barcode', async () => {
    const wrapper = mountComponent()

    await wrapper.find('[data-testid="manual-barcode-input-field"]').setValue('5601234567890')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toEqual([['5601234567890']])
  })

  it('trims whitespace from the barcode before emitting', async () => {
    const wrapper = mountComponent()

    await wrapper.find('[data-testid="manual-barcode-input-field"]').setValue('  5601234567890  ')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.emitted('submit')).toEqual([['5601234567890']])
  })

  it('displays an error when submitting an empty barcode', async () => {
    const wrapper = mountComponent()

    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[data-testid="manual-barcode-error"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="manual-barcode-error"]').text()).toBe('Please enter a barcode.')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('clears the error when the user starts typing', async () => {
    const wrapper = mountComponent()

    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[data-testid="manual-barcode-error"]').exists()).toBe(true)

    await wrapper.find('[data-testid="manual-barcode-input-field"]').setValue('5601234567890')

    expect(wrapper.find('[data-testid="manual-barcode-error"]').exists()).toBe(false)
  })
})
