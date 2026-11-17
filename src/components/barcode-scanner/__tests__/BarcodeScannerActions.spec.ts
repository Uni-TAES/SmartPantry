
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import BarcodeScannerActions from '../BarcodeScannerActions.vue'

function mountComponent(
  props: {
    isScanning?: boolean
    isStarting?: boolean
    hasError?: boolean
    canRetry?: boolean
  } = {},
) {
  return mount(BarcodeScannerActions, {
    props: {
      isScanning: props.isScanning ?? false,
      isStarting: props.isStarting ?? false,
      hasError: props.hasError ?? false,
      canRetry: props.canRetry ?? false,
    },
  })
}

describe('BarcodeScannerActions', () => {
  describe('rendering', () => {
    it('renders the upload image and manual entry actions', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('[data-testid="barcode-upload-image"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="barcode-manual-entry"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Upload image')
      expect(wrapper.text()).toContain('Enter barcode')
    })

    it('does not render the retry action when retry is unavailable', () => {
      const wrapper = mountComponent({
        canRetry: false,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-retry"]').exists()).toBe(false)
    })

    it('renders the retry action when retry is available', () => {
      const wrapper = mountComponent({
        canRetry: true,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-retry"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Try again')
    })

    it('disables the retry action while the camera is starting', () => {
      const wrapper = mountComponent({
        canRetry: true,
        isStarting: true,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-retry"]').attributes('disabled')).toBeDefined()
    })

    it('enables the retry action when the camera is not starting', () => {
      const wrapper = mountComponent({
        canRetry: true,
        isStarting: false,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-retry"]').attributes('disabled')).toBeUndefined()
    })
  })

  describe('events', () => {
    it('emits upload when the upload image action is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.find('[data-testid="barcode-upload-image"]').trigger('click')

      expect(wrapper.emitted('upload')).toHaveLength(1)
    })

    it('emits manual when the manual entry action is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.find('[data-testid="barcode-manual-entry"]').trigger('click')

      expect(wrapper.emitted('manual')).toHaveLength(1)
    })

    it('emits retry when the retry action is clicked', async () => {
      const wrapper = mountComponent({
        canRetry: true,
      })

      await wrapper.find('[data-testid="barcode-scanner-retry"]').trigger('click')

      expect(wrapper.emitted('retry')).toHaveLength(1)
    })

    it('does not emit retry when the retry action is disabled', async () => {
      const wrapper = mountComponent({
        canRetry: true,
        isStarting: true,
      })

      await wrapper.find('[data-testid="barcode-scanner-retry"]').trigger('click')

      expect(wrapper.emitted('retry')).toBeUndefined()
    })
  })

  describe('prop updates', () => {
    it('updates retry availability when canRetry changes', async () => {
      const wrapper = mountComponent({
        canRetry: false,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-retry"]').exists()).toBe(false)

      await wrapper.setProps({
        canRetry: true,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-retry"]').exists()).toBe(true)
    })

    it('updates the retry disabled state when isStarting changes', async () => {
      const wrapper = mountComponent({
        canRetry: true,
        isStarting: false,
      })

      await wrapper.setProps({
        isStarting: true,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-retry"]').attributes('disabled')).toBeDefined()
    })
  })
})
