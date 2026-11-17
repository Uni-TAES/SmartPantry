
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import BarcodeScannerViewport from '../BarcodeScannerViewport.vue'

describe('BarcodeScannerViewport', () => {
  describe('rendering', () => {
    it('renders the scanner viewport', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: null,
        },
      })

      expect(wrapper.find('[data-testid="barcode-scanner-viewport"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="barcode-scanner-video"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="barcode-scanner-target"]').exists()).toBe(true)
    })

    it('renders the video element with the required attributes', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: null,
        },
      })

      const video = wrapper.find('video').element as HTMLVideoElement

      expect(video.autoplay).toBe(true)
      expect(video.muted).toBe(true)
      expect(video.playsInline).toBe(true)
    })

    it('exposes the video element to the parent component', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: null,
        },
      })

      expect(wrapper.vm.videoElement).toBeInstanceOf(HTMLVideoElement)
    })
  })

  describe('camera states', () => {
    it('displays the loading state when camera access is starting', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: true,
          isScanning: false,
          error: null,
        },
      })

      expect(wrapper.find('[data-testid="barcode-scanner-loading"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Requesting camera access...')
      expect(wrapper.find('[data-testid="barcode-scanner-status"]').exists()).toBe(false)
    })

    it('displays the scanning state when the camera is active', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: true,
          error: null,
        },
      })

      expect(wrapper.find('[data-testid="barcode-scanner-status"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Looking for a barcode...')
      expect(wrapper.find('[data-testid="barcode-scanner-loading"]').exists()).toBe(false)
    })

    it('displays the inactive state when the camera is not active', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: null,
        },
      })

      expect(wrapper.text()).toContain('Camera is not active.')
    })

    it('prioritises loading over scanning when both states are active', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: true,
          isScanning: true,
          error: null,
        },
      })

      expect(wrapper.find('[data-testid="barcode-scanner-loading"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="barcode-scanner-status"]').exists()).toBe(false)
    })
  })

  describe('error handling', () => {
    it('displays the camera error', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: 'Camera unavailable',
        },
      })

      expect(wrapper.find('[data-testid="barcode-scanner-error"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Camera unavailable')
    })

    it('does not display the inactive state when an error is present', () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: 'Camera unavailable',
        },
      })

      expect(wrapper.text()).not.toContain('Camera is not active.')
    })

    it('updates the displayed error when the error prop changes', async () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: 'Camera unavailable',
        },
      })

      await wrapper.setProps({
        error: 'Camera permission was denied.',
      })

      expect(wrapper.text()).toContain('Camera permission was denied.')
      expect(wrapper.text()).not.toContain('Camera unavailable')
    })

    it('hides the error alert when the error is cleared', async () => {
      const wrapper = mount(BarcodeScannerViewport, {
        props: {
          isStarting: false,
          isScanning: false,
          error: 'Camera unavailable',
        },
      })

      await wrapper.setProps({
        error: null,
      })

      expect(wrapper.find('[data-testid="barcode-scanner-error"]').exists()).toBe(false)
      expect(wrapper.text()).toContain('Camera is not active.')
    })
  })
})
