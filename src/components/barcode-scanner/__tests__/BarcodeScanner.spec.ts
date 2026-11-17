
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'

import BarcodeScanner from '../BarcodeScanner.vue'
const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  setError: vi.fn(),
}))

vi.mock('@/composables/useBarcodeScanner', async () => {
  const { ref } = await import('vue')

  const isScanning = ref(false)
  const isStarting = ref(false)
  const error = ref<string | null>(null)

  mocks.setError.mockImplementation((value: string | null) => {
    error.value = value
  })

  return {
    useBarcodeScanner: () => ({
      isScanning,
      isStarting,
      error,
      start: mocks.start,
      stop: mocks.stop,
    }),
  }
})
const DialogStub = defineComponent({
  inheritAttrs: false,
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  },
})

const DialogContentStub = defineComponent({
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  },
})

const DialogHeaderStub = defineComponent({
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  },
})

const DialogFooterStub = defineComponent({
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  },
})

const DialogTitleStub = defineComponent({
  setup(_, { slots }) {
    return () => h('h2', slots.default?.())
  },
})

const DialogDescriptionStub = defineComponent({
  setup(_, { slots }) {
    return () => h('p', slots.default?.())
  },
})

const ButtonStub = defineComponent({
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    return () => h('button', attrs, slots.default?.())
  },
})

const ViewportStub = defineComponent({
  props: {
    isStarting: Boolean,
    isScanning: Boolean,
    error: {
      type: String,
      default: null,
    },
  },
  setup(_, { expose }) {
    const videoElement = document.createElement('video')

    expose({ videoElement })

    return () => h('div', { 'data-testid': 'scanner-viewport' })
  },
})

const ActionsStub = defineComponent({
  props: {
    isScanning: Boolean,
    isStarting: Boolean,
    hasError: Boolean,
    canRetry: Boolean,
  },
  emits: ['upload', 'manual', 'retry'],
  setup(_, { emit }) {
    return () =>
      h('div', [
        h(
          'button',
          { 'data-testid': 'upload-action', onClick: () => emit('upload') },
          'Upload',
        ),
        h(
          'button',
          { 'data-testid': 'manual-action', onClick: () => emit('manual') },
          'Manual entry',
        ),
        h(
          'button',
          { 'data-testid': 'retry-action', onClick: () => emit('retry') },
          'Retry',
        ),
      ])
  },
})

const ManualInputStub = defineComponent({
  props: {
    modelValue: {
      type: String,
      default: '',
    },
    error: {
      type: String,
      default: null,
    },
  },
  emits: ['update:modelValue', 'submit', 'back'],
  setup(props, { emit }) {
    return () =>
      h('div', [
        h('input', {
          'data-testid': 'manual-barcode-input',
          value: props.modelValue,
          onInput: (event: Event) =>
            emit(
              'update:modelValue',
              (event.target as HTMLInputElement).value,
            ),
        }),
        h(
          'p',
          { 'data-testid': 'manual-input-error' },
          props.error ?? '',
        ),
        h(
          'button',
          {
            'data-testid': 'manual-submit',
            onClick: () => emit('submit'),
          },
          'Submit',
        ),
        h(
          'button',
          {
            'data-testid': 'manual-back',
            onClick: () => emit('back'),
          },
          'Back',
        ),
      ])
  },
})

function mountScanner(open = true) {
  return mount(BarcodeScanner, {
    props: { open },
    global: {
      stubs: {
        Dialog: DialogStub,
        DialogContent: DialogContentStub,
        DialogHeader: DialogHeaderStub,
        DialogFooter: DialogFooterStub,
        DialogTitle: DialogTitleStub,
        DialogDescription: DialogDescriptionStub,
        Button: ButtonStub,
        BarcodeScannerViewport: ViewportStub,
        BarcodeScannerActions: ActionsStub,
        ManualBarcodeInput: ManualInputStub,
      },
    },
  })
}

describe('BarcodeScanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.setError(null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('rendering', () => {
    it('renders the camera scanner by default', () => {
      const wrapper = mountScanner()

      expect(wrapper.text()).toContain('Scan barcode')
      expect(wrapper.text()).toContain(
        'Position the barcode inside the scanning frame.',
      )
      expect(wrapper.find('[data-testid="scanner-viewport"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="manual-barcode-input"]').exists()).toBe(false)
    })

    it('renders the scanner cancel action', () => {
      const wrapper = mountScanner()

      expect(
        wrapper.find('[data-testid="barcode-scanner-cancel"]').exists(),
      ).toBe(true)
    })

    it('renders the manual product action', () => {
      const wrapper = mountScanner()

      expect(
        wrapper.find('[data-testid="add-product-without-barcode"]').exists(),
      ).toBe(true)
    })

    it('does not start the camera when initially closed', async () => {
      mocks.start.mockClear()

      const wrapper = mountScanner(false)

      await nextTick()

      expect(mocks.start).not.toHaveBeenCalled()

      wrapper.unmount()
    })
  })

  describe('camera lifecycle', () => {
    it('starts the camera when the scanner opens', async () => {
      const wrapper = mountScanner(false)

      mocks.start.mockClear()

      await wrapper.setProps({ open: true })
      await nextTick()

      expect(mocks.start).toHaveBeenCalled()
      expect(mocks.start).toHaveBeenLastCalledWith(
        expect.any(HTMLVideoElement),
        expect.any(Function),
      )

      wrapper.unmount()
    })

    it('stops the camera when the scanner closes', async () => {
      const wrapper = mountScanner()

      await wrapper.setProps({ open: false })

      expect(mocks.stop).toHaveBeenCalled()
    })

    it('stops the camera when the component is unmounted', () => {
      const wrapper = mountScanner()

      wrapper.unmount()

      expect(mocks.stop).toHaveBeenCalled()
    })

    it('restarts the camera when returning to a visible browser tab', async () => {
      const wrapper = mountScanner()

      Object.defineProperty(document, 'hidden', {
        configurable: true,
        value: false,
      })

      document.dispatchEvent(new Event('visibilitychange'))
      await nextTick()

      expect(mocks.start).toHaveBeenCalled()
      wrapper.unmount()
    })

    it('stops the camera when the browser tab becomes hidden', () => {
      mountScanner()

      Object.defineProperty(document, 'hidden', {
        configurable: true,
        value: true,
      })

      document.dispatchEvent(new Event('visibilitychange'))

      expect(mocks.stop).toHaveBeenCalled()
    })
  })

  describe('barcode detection', () => {
    it('emits the detected barcode and closes the scanner', async () => {
      const wrapper = mountScanner(true)

      await nextTick()

      expect(mocks.start).toHaveBeenCalled()

      const [, onDetected] = mocks.start.mock.calls.at(-1)!

      expect(onDetected).toBeTypeOf('function')

      onDetected('12345678')

      expect(wrapper.emitted('detected')).toEqual([['12345678']])
      expect(wrapper.emitted('update:open')).toContainEqual([false])

      wrapper.unmount()
    })
  })

  describe('manual barcode entry', () => {
    it('switches to manual entry mode', async () => {
      const wrapper = mountScanner()

      await wrapper.find('[data-testid="manual-action"]').trigger('click')
      await nextTick()

      expect(wrapper.text()).toContain('Enter barcode manually')
      expect(wrapper.text()).toContain(
        'Enter the numbers printed underneath the product barcode.',
      )
      expect(wrapper.find('[data-testid="manual-barcode-input"]').exists()).toBe(true)
      expect(mocks.stop).toHaveBeenCalled()
    })

    it('submits a valid manual barcode', async () => {
      const wrapper = mountScanner()

      await wrapper.find('[data-testid="manual-action"]').trigger('click')
      await nextTick()

      await wrapper
        .find('[data-testid="manual-barcode-input"]')
        .setValue('12345678')

      await wrapper.find('[data-testid="manual-submit"]').trigger('click')

      expect(wrapper.emitted('detected')).toEqual([['12345678']])
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    })

    it('does not submit an invalid manual barcode', async () => {
      const wrapper = mountScanner()

      await wrapper.find('[data-testid="manual-action"]').trigger('click')
      await nextTick()

      await wrapper
        .find('[data-testid="manual-barcode-input"]')
        .setValue('123')

      await wrapper.find('[data-testid="manual-submit"]').trigger('click')

      expect(wrapper.emitted('detected')).toBeUndefined()
      expect(wrapper.emitted('update:open')).toBeUndefined()
      expect(wrapper.find('[data-testid="manual-input-error"]').text()).toBe(
        'Enter a valid barcode containing 8, 12, 13 or 14 digits.',
      )
    })

    it('returns to camera mode from manual entry', async () => {
      const wrapper = mountScanner()

      await wrapper.find('[data-testid="manual-action"]').trigger('click')
      await nextTick()

      await wrapper.find('[data-testid="manual-back"]').trigger('click')
      await nextTick()

      expect(wrapper.text()).toContain('Scan barcode')
      expect(wrapper.find('[data-testid="scanner-viewport"]').exists()).toBe(true)
    })
  })

  describe('upload action', () => {
    it('emits upload and closes the scanner', async () => {
      const wrapper = mountScanner()

      await wrapper.find('[data-testid="upload-action"]').trigger('click')

      expect(wrapper.emitted('upload')).toHaveLength(1)
      expect(wrapper.emitted('update:open')).toEqual([[false]])
      expect(mocks.stop).toHaveBeenCalled()
    })
  })

  describe('manual product action', () => {
    it('emits manual-product and closes the scanner', async () => {
      const wrapper = mountScanner()

      await wrapper
        .find('[data-testid="add-product-without-barcode"]')
        .trigger('click')

      expect(wrapper.emitted('manual-product')).toHaveLength(1)
      expect(wrapper.emitted('update:open')).toEqual([[false]])
      expect(mocks.stop).toHaveBeenCalled()
    })
  })

  describe('camera errors', () => {
    it('displays camera errors', async () => {
      const wrapper = mountScanner()

      mocks.setError('No camera was found on this device.')
      await nextTick()

      expect(wrapper.text()).toContain('Camera unavailable')
      expect(wrapper.text()).toContain('No camera was found on this device.')
      expect(wrapper.find('[data-testid="scanner-viewport"]').exists()).toBe(true)
    })

    it('allows retrying when the camera error is recoverable', async () => {
      const wrapper = mountScanner()

      mocks.setError('No camera was found on this device.')
      await nextTick()

      mocks.start.mockClear()

      await wrapper.find('[data-testid="retry-action"]').trigger('click')
      await nextTick()

      expect(mocks.start).toHaveBeenCalled()
      wrapper.unmount()
    })

    it('does not retry when camera permission was denied', async () => {
      const wrapper = mountScanner()

      mocks.setError(
        'Camera permission was denied. Allow camera access in your browser settings.',
      )
      await nextTick()

      mocks.start.mockClear()

      await wrapper.find('[data-testid="retry-action"]').trigger('click')
      await nextTick()

      expect(mocks.start).not.toHaveBeenCalled()
      wrapper.unmount()
    })
  })

  describe('closing the scanner', () => {
    it('closes the scanner when cancel is clicked', async () => {
      const wrapper = mountScanner()

      await wrapper
        .find('[data-testid="barcode-scanner-cancel"]')
        .trigger('click')

      expect(wrapper.emitted('update:open')).toEqual([[false]])
      expect(mocks.stop).toHaveBeenCalled()
    })
  })
})
