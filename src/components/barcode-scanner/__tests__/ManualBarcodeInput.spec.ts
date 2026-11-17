
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import ManualBarcodeInput from '../ManualBarcodeInput.vue'

const stubs = {
  Input: {
    props: ['modelValue', 'type', 'inputmode', 'autocomplete', 'placeholder', 'maxlength', 'autofocus'],
    emits: ['update:modelValue'],
    template: `
      <input
        id="manual-barcode"
        data-testid="manual-barcode-input"
        :value="modelValue"
        :type="type"
        :inputmode="inputmode"
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :maxlength="maxlength"
        :autofocus="autofocus"
        @input="$emit('update:modelValue', $event.target.value)"
      />
    `,
  },
  Button: {
    props: ['type', 'variant'],
    template: '<button :type="type" :data-variant="variant"><slot /></button>',
  },
  Alert: {
    template: '<div data-testid="manual-barcode-error"><slot /></div>',
  },
  AlertDescription: {
    template: '<div><slot /></div>',
  },
}

function mountComponent(
  props: {
    modelValue?: string
    error?: string | null
  } = {},
) {
  return mount(ManualBarcodeInput, {
    props: {
      modelValue: props.modelValue ?? '',
      error: props.error ?? null,
    },
    global: {
      stubs,
    },
  })
}

describe('ManualBarcodeInput', () => {
  describe('rendering', () => {
    it('renders the barcode input and its label', () => {
      const wrapper = mountComponent()

      expect(wrapper.text()).toContain('Barcode number')
      expect(wrapper.find('[data-testid="manual-barcode-input"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Enter the numbers printed underneath the barcode.')
    })

    it('renders the expected input attributes', () => {
      const wrapper = mountComponent()
      const input = wrapper.find('[data-testid="manual-barcode-input"]')

      expect(input.attributes('type')).toBe('text')
      expect(input.attributes('inputmode')).toBe('numeric')
      expect(input.attributes('autocomplete')).toBe('off')
      expect(input.attributes('placeholder')).toBe('e.g. 5601234567890')
      expect(input.attributes('maxlength')).toBe('14')
      expect(input.attributes('autofocus')).toBeDefined()
    })

    it('renders the back and submit actions', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('[data-testid="manual-barcode-back"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="manual-barcode-submit"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Back to scanner')
      expect(wrapper.text()).toContain('Search product')
    })

    it('does not display an error when none is provided', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('[data-testid="manual-barcode-error"]').exists()).toBe(false)
    })

    it('displays the supplied validation error', () => {
      const wrapper = mountComponent({
        error: 'Please enter a valid barcode.',
      })

      expect(wrapper.find('[data-testid="manual-barcode-error"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Please enter a valid barcode.')
    })
  })

  describe('barcode model', () => {
    it('renders the supplied barcode value', () => {
      const wrapper = mountComponent({
        modelValue: '5601234567890',
      })

      expect(
        (wrapper.find('[data-testid="manual-barcode-input"]').element as HTMLInputElement).value,
      ).toBe('5601234567890')
    })

    it('emits update:modelValue when the barcode changes', async () => {
      const wrapper = mountComponent()

      await wrapper.find('[data-testid="manual-barcode-input"]').setValue('5601234567890')

      expect(wrapper.emitted('update:modelValue')).toEqual([['5601234567890']])
    })

    it('updates the input when the model value changes', async () => {
      const wrapper = mountComponent()

      await wrapper.setProps({
        modelValue: '5601234567890',
      })

      expect(
        (wrapper.find('[data-testid="manual-barcode-input"]').element as HTMLInputElement).value,
      ).toBe('5601234567890')
    })
  })

  describe('actions', () => {
    it('emits submit when the form is submitted', async () => {
      const wrapper = mountComponent()

      await wrapper.find('form').trigger('submit')

      expect(wrapper.emitted('submit')).toHaveLength(1)
    })

    it('emits back when the back action is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.find('[data-testid="manual-barcode-back"]').trigger('click')

      expect(wrapper.emitted('back')).toHaveLength(1)
    })

    it('does not submit the form when the back action is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.find('[data-testid="manual-barcode-back"]').trigger('click')

      expect(wrapper.emitted('submit')).toBeUndefined()
    })
  })
})
