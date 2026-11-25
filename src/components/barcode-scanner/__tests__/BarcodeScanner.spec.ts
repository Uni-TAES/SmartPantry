
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import BarcodeScannerDialog from '../BarcodeScanner.vue' // adjust path

const mockStart = vi.fn<() => Promise<void>>();
const mockStop = vi.fn<() => void>();
const isScanning = ref(false)
const isStarting = ref(false)
const error = ref<string | null>(null)

vi.mock('@/composables/useBarcodeScanner', () => ({
  useBarcodeScanner: () => ({
    isScanning,
    isStarting,
    error,
    start: mockStart,
    stop: mockStop,
  }),
}))

function mountScanner(open = true) {
  return mount(BarcodeScannerDialog, {
    props: {
      open,
      'onUpdate:open': () => { },
    },
    global: {
      stubs: {
        Dialog: {
          template: '<div><slot /></div>',
          props: ['open'],
        },
        DialogContent: { template: '<div data-testid="barcode-scanner-dialog"><slot /></div>' },
        DialogHeader: { template: '<div><slot /></div>' },
        DialogTitle: { template: '<h2><slot /></h2>' },
        DialogDescription: { template: '<p><slot /></p>' },
        DialogFooter: { template: '<div><slot /></div>' },
        Alert: { template: '<div><slot /></div>' },
        AlertDescription: { template: '<div><slot /></div>' },
        Button: {
          template: '<button @click="$attrs.onClick"><slot /></button>',
        },
      },
    },
    attachTo: document.body, // needed for visibilitychange + video ref
  })
}

describe('BarcodeScannerDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isScanning.value = false
    isStarting.value = false
    error.value = null
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('renders title and viewport when open', () => {
    const wrapper = mountScanner(true)

    expect(wrapper.get('[data-testid="barcode-scanner-title"]').text())
      .toBe('Scan barcode')
    expect(wrapper.get('[data-testid="barcode-scanner-viewport"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="barcode-scanner-video"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="barcode-scanner-target"]').exists()).toBe(true)
  })

  it('calls start() when the dialog opens', async () => {
    mockStart.mockResolvedValue(undefined)
    mountScanner(true)

    await flushPromises()
    await nextTick()

    expect(mockStart).toHaveBeenCalled()
    // first argument should be the video element
    expect(mockStart.mock.calls[0][0]).toBeInstanceOf(HTMLVideoElement)
  })

  it('calls stop() when the dialog closes', async () => {
    const wrapper = mountScanner(true)
    await flushPromises()

    await wrapper.setProps({ open: false })
    await nextTick()

    expect(mockStop).toHaveBeenCalled()
  })

  it('shows loading state while isStarting is true', async () => {
    isStarting.value = true
    const wrapper = mountScanner()

    expect(wrapper.get('[data-testid="barcode-scanner-loading"]').text())
      .toContain('Requesting camera access')
    expect(wrapper.find('[data-testid="barcode-scanner-status"]').exists()).toBe(false)
  })

  it('shows scanning status when isScanning is true', async () => {
    isScanning.value = true
    const wrapper = mountScanner()

    expect(wrapper.get('[data-testid="barcode-scanner-status"]').text())
      .toContain('Looking for a barcode')
  })

  it('shows error alert when error is set', async () => {
    error.value = 'Camera permission denied'
    const wrapper = mountScanner()

    expect(wrapper.get('[data-testid="barcode-scanner-error"]').text())
      .toContain('Camera permission denied')
  })

  it('shows "Try again" button when there is an error', async () => {
    error.value = 'Something went wrong'
    const wrapper = mountScanner()

    expect(wrapper.get('[data-testid="barcode-scanner-retry"]').exists()).toBe(true)
  })

  it('shows "Try again" when not scanning and not starting', async () => {
    isScanning.value = false
    isStarting.value = false
    error.value = null
    const wrapper = mountScanner()

    expect(wrapper.get('[data-testid="barcode-scanner-retry"]').exists()).toBe(true)
  })

  it('does not show "Try again" while actively scanning', async () => {
    isScanning.value = true
    isStarting.value = false
    error.value = null
    const wrapper = mountScanner()

    expect(wrapper.find('[data-testid="barcode-scanner-retry"]').exists()).toBe(false)
  })

  it('emits detected + closes when barcode is found', async () => {
    let onDetected: ((barcode: string) => void) | undefined

    mockStart.mockImplementation(async (_video, callback) => {
      onDetected = callback
    })

    const wrapper = mountScanner(true)
    await flushPromises()
    await nextTick()

    // Simulate the scanner detecting a barcode
    onDetected?.('3017620422003')
    await nextTick()

    expect(wrapper.emitted('detected')).toEqual([['3017620422003']])
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(mockStop).toHaveBeenCalled()
  })

  it('emits update:open=false and stops when Cancel is clicked', async () => {
    const wrapper = mountScanner(true)
    await flushPromises()

    await wrapper.get('[data-testid="barcode-scanner-cancel"]').trigger('click')

    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(mockStop).toHaveBeenCalled()
  })

  it('calls start again when "Try again" is clicked', async () => {
    error.value = 'Permission denied'
    mockStart.mockResolvedValue(undefined)

    const wrapper = mountScanner(true)
    await flushPromises()
    mockStart.mockClear()

    await wrapper.get('[data-testid="barcode-scanner-retry"]').trigger('click')
    await flushPromises()

    expect(mockStart).toHaveBeenCalled()
  })

  it('stops the scanner on unmount', async () => {
    const wrapper = mountScanner(true)
    await flushPromises()

    wrapper.unmount()

    expect(mockStop).toHaveBeenCalled()
  })
})